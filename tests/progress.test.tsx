import { afterEach, expect, test } from '@rstest/core';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import Player from '../src/components/Player';
import PlaybackPlayerBar from '../src/components/PlayerSkin/PlaybackPlayerBar';

afterEach(cleanup);

function renderBar() {
  const { container } = render(
    <Player kernel="native" src="" config={{}} autoPlay={false}>
      <PlaybackPlayerBar />
    </Player>,
  );
  const video = container.querySelector('video');
  if (!video) throw new Error('缺少视频元素');
  Object.defineProperty(video, 'duration', { value: 100 });
  fireEvent.durationChange(video);
  const bar = screen.getByRole('slider', { name: '播放进度' });
  bar.getBoundingClientRect = () => new DOMRect(10, 0, 200, 44);
  return { video, bar };
}

test('鼠标悬停只显示提示，拖出轨道后松手才跳转', () => {
  const { video, bar } = renderBar();
  const mouse = { pointerId: 1, pointerType: 'mouse' };
  fireEvent.pointerMove(bar, { ...mouse, clientX: 110 });
  expect(screen.getByText('0:50')).toBeInTheDocument();
  expect(screen.getByText('0:00 / 1:40')).toBeInTheDocument();

  fireEvent.pointerDown(bar, { ...mouse, clientX: 110 });
  expect(bar.hasPointerCapture(1)).toBe(true);
  fireEvent.pointerLeave(bar, mouse);
  fireEvent.pointerMove(bar, { ...mouse, clientX: 240 });
  expect(bar).toHaveAttribute('aria-valuenow', '100');
  expect(screen.getByText('1:40 / 1:40')).toBeInTheDocument();
  expect(video.currentTime).toBe(0);

  fireEvent.pointerUp(bar, { ...mouse, clientX: 170, clientY: -30 });
  expect(video.currentTime).toBe(80);
  expect(video.paused).toBe(true);
  expect(screen.getByText('1:20 / 1:40')).toBeInTheDocument();
});

test('焦点在进度条时方向键只跳转一次，Home 和 End 可定位到首尾', () => {
  const { video, bar } = renderBar();
  fireEvent.keyDown(bar, { code: 'ArrowRight', key: 'ArrowRight' });
  expect(video.currentTime).toBe(5);
  fireEvent.keyDown(bar, { code: 'End', key: 'End' });
  expect(video.currentTime).toBe(100);
  fireEvent.keyDown(bar, { code: 'Home', key: 'Home' });
  expect(video.currentTime).toBe(0);
});

test('触摸拖动同步预览，忽略其他手指，取消后回到播放位置', () => {
  const { video, bar } = renderBar();
  fireEvent.pointerDown(bar, {
    pointerId: 2,
    pointerType: 'touch',
    clientX: 10,
  });
  fireEvent.pointerMove(bar, {
    pointerId: 2,
    pointerType: 'touch',
    clientX: 160,
  });
  video.currentTime = 8;
  fireEvent.timeUpdate(video);
  fireEvent.pointerUp(bar, { pointerId: 3, clientX: 20 });
  expect(screen.getByText('1:15')).toBeInTheDocument();
  expect(screen.getByText('1:15 / 1:40')).toBeInTheDocument();
  fireEvent.pointerCancel(bar, { pointerId: 2 });
  expect(video.currentTime).toBe(8);
  expect(screen.getByText('0:08 / 1:40')).toBeInTheDocument();
  expect(screen.queryByText('1:15')).not.toBeInTheDocument();
});

test('播放过程中连续定位，等待上次跳转期间保留最新目标', async () => {
  const { video, bar } = renderBar();
  await video.play();
  Object.defineProperty(video, 'seeking', { value: true });
  for (const clientX of [50, 150]) {
    fireEvent.pointerDown(bar, { pointerId: 1, clientX });
    fireEvent.pointerUp(bar, { pointerId: 1, clientX });
  }
  expect(video.currentTime).toBe(70);
  expect(video.paused).toBe(false);
  video.currentTime = 20;
  fireEvent.timeUpdate(video);
  fireEvent.seeked(video);
  expect(screen.getByText('1:10 / 1:40')).toBeInTheDocument();
});

test('播完后拖回，停在目标位置并允许从该处播放', () => {
  const { video, bar } = renderBar();
  video.currentTime = 100;
  fireEvent.ended(video);
  expect(screen.getByRole('button', { name: '重播' })).toBeInTheDocument();
  fireEvent.pointerDown(bar, { pointerId: 1, clientX: 120 });
  fireEvent.pointerUp(bar, { pointerId: 1, clientX: 120 });
  expect(video.paused).toBe(true);
  fireEvent.click(screen.getByRole('button', { name: '播放' }));
  expect(video.paused).toBe(false);
  expect(video.currentTime).toBeCloseTo(55);
});

test('倍速菜单支持 0.25x', async () => {
  const { video } = renderBar();
  fireEvent.click(screen.getByRole('button', { name: '倍速 1x' }));
  fireEvent.click(await screen.findByText('0.25x'));
  expect(video.playbackRate).toBe(0.25);
  fireEvent.rateChange(video);
  expect(
    screen.getByRole('button', { name: '倍速 0.25x' }),
  ).toBeInTheDocument();
});

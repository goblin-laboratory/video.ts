import { afterEach, expect, rs, test } from '@rstest/core';
import { act, cleanup, fireEvent, renderHook } from '@testing-library/react';
import { useContext } from 'react';
import Player from '../src/components/Player';

afterEach(cleanup);

function renderPlayer(autoPlay?: boolean) {
  let src = 'first.mp4';
  const { result, rerender } = renderHook(() => useContext(Player.Context), {
    wrapper: ({ children }) => (
      <Player src={src} kernel="native" config={{}} autoPlay={autoPlay}>
        {children}
      </Player>
    ),
  });
  return {
    get video() {
      const video = result.current.videoRef.current;
      if (!video) throw new Error('Player did not mount a video');
      return video;
    },
    get state() {
      return result.current.state;
    },
    get commands() {
      return result.current.commands;
    },
    changeSource() {
      src = 'second.mp4';
      rerender();
    },
  };
}

const denied = new DOMException('Autoplay denied', 'NotAllowedError');

function load(video: HTMLVideoElement) {
  return act(async () => {
    fireEvent.loadStart(video);
  });
}

test('muted autoplay after a policy denial prompts only until sound is restored', async () => {
  const player = renderPlayer();
  const { video } = player;
  rs.spyOn(video, 'play').mockRejectedValueOnce(denied);
  await load(video);
  fireEvent.volumeChange(video);
  expect(video.paused).toBe(false);
  expect(video.muted).toBe(true);
  expect(player.state.muted).toBe(true);
  expect(player.state.autoplay).toBe('muted');

  act(() => player.commands.toggleMute());
  fireEvent.volumeChange(video);
  expect(video.muted).toBe(false);
  expect(player.state.muted).toBe(false);
  expect(player.state.autoplay).toBeNull();

  act(() => player.commands.toggleMute());
  fireEvent.volumeChange(video);
  expect(video.muted).toBe(true);
  expect(player.state.autoplay).toBeNull();
});

test('when both autoplay attempts are denied the user can start playback', async () => {
  const player = renderPlayer();
  const { video } = player;
  rs.spyOn(video, 'play')
    .mockRejectedValueOnce(denied)
    .mockRejectedValueOnce(denied);
  await load(video);
  expect(player.state.autoplay).toBe('blocked');
  expect(player.state.error).toBeNull();
  expect(video.paused).toBe(true);

  await act(() => player.commands.togglePlay());
  expect(video.paused).toBe(false);
  expect(video.muted).toBe(false);
  expect(player.state.autoplay).toBeNull();
});

test('an unsupported video reports a playback error without a muted retry', async () => {
  const player = renderPlayer();
  const error = new DOMException('Unsupported format', 'NotSupportedError');
  rs.spyOn(player.video, 'play').mockRejectedValueOnce(error);
  await load(player.video);
  expect(player.video.paused).toBe(true);
  expect(player.state.error?.name).toBe('NotSupportedError');
  expect(player.state.autoplay).toBeNull();
});

test('a late autoplay denial cannot restart an old source or mute the new one', async () => {
  const player = renderPlayer();
  const previous = player.video;
  let reject: (error: DOMException) => void;
  const pending = new Promise<void>((_, fail) => {
    reject = fail;
  });
  rs.spyOn(previous, 'play').mockReturnValueOnce(pending);
  await load(previous);
  player.changeSource();
  await load(player.video);
  await act(async () => reject(denied));

  expect(previous.paused).toBe(true);
  expect(player.video.paused).toBe(false);
  expect(player.video.muted).toBe(false);
  expect(player.state.autoplay).toBeNull();
});

test.each([1, 0.35])('unmuting at zero restores volume %s', (volume) => {
  const player = renderPlayer(false);
  const { video, commands } = player;
  if (volume !== 1) {
    act(() => commands.setVolume(volume));
    fireEvent.volumeChange(video);
  }
  act(() => commands.setVolume(0));
  fireEvent.volumeChange(video);
  expect(video.volume).toBe(0);
  act(() => commands.toggleMute());
  fireEvent.volumeChange(video);
  expect(video.muted).toBe(false);
  expect(video.volume).toBe(volume);
  expect(player.state.volume).toBe(volume);
});

test('disabled autoplay waits for the user to start playback', async () => {
  const player = renderPlayer(false);
  await load(player.video);
  expect(player.video.paused).toBe(true);
  await act(() => player.commands.togglePlay());
  expect(player.video.paused).toBe(false);
});

test('键盘和按钮共享音量历史，输入框保留按键', () => {
  const { video, commands } = renderPlayer(false);
  act(() => commands.setVolume(0.4));
  act(() => commands.setVolume(0));
  fireEvent.keyDown(window, { code: 'KeyM' });
  expect(video.muted).toBe(false);
  expect(video.volume).toBe(0.4);

  const input = document.createElement('input');
  document.body.append(input);
  fireEvent.keyDown(input, { code: 'KeyM' });
  input.remove();
  expect(video.muted).toBe(false);
});

test('全屏快捷键请求播放器容器，切源时保留全屏状态', () => {
  const player = renderPlayer(false);
  const container = player.video.parentElement;
  if (!container) throw new Error('播放器未挂载');
  const requestFullscreen = rs.fn().mockResolvedValue(undefined);
  Object.defineProperty(container, 'requestFullscreen', {
    value: requestFullscreen,
  });
  fireEvent.keyDown(window, { code: 'KeyF' });
  expect(requestFullscreen).toHaveBeenCalledOnce();

  Object.defineProperty(document, 'fullscreenElement', {
    configurable: true,
    value: container,
  });
  try {
    fireEvent(document, new Event('fullscreenchange'));
    player.changeSource();
    expect(player.state.fullscreen).toBe(true);
  } finally {
    Reflect.deleteProperty(document, 'fullscreenElement');
  }
});

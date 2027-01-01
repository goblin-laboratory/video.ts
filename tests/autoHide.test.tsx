import { afterEach, beforeEach, expect, rs, test } from '@rstest/core';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { type ContextType, useRef } from 'react';
import Player from '../src/components/Player';
import { useControls } from '../src/components/PlayerSkin/AutoHide';
import PlayerSkin from '../src/components/PlayerSkin/PlayerSkin';

function Menu() {
  const { setMenuOpen } = useControls();
  return (
    <>
      <button type="button" onClick={() => setMenuOpen(true)}>
        打开
      </button>
      <button type="button" onClick={() => setMenuOpen(false)}>
        关闭
      </button>
    </>
  );
}

type PlayerContext = ContextType<typeof Player.Context>;

function Fixture({ state = {} }: { state?: Partial<PlayerContext['state']> }) {
  const containerRef = useRef<HTMLDivElement>(null);
  return (
    <div data-testid="player" ref={containerRef}>
      <Player.Context.Provider value={{ state, containerRef } as PlayerContext}>
        <PlayerSkin persistent={<span>常驻</span>}>
          <Menu />
        </PlayerSkin>
      </Player.Context.Provider>
    </div>
  );
}

function advance(ms: number) {
  act(() => {
    rs.advanceTimersByTime(ms);
  });
}

beforeEach(() => {
  rs.useFakeTimers();
});
afterEach(() => {
  cleanup();
  rs.useRealTimers();
});

test('播放时静置三秒隐藏联动内容并禁用操作，保留常驻内容', () => {
  render(<Fixture />);
  const control = screen.getByText('打开');
  advance(2500);
  fireEvent.pointerMove(screen.getByTestId('player'), { pointerType: 'mouse' });
  advance(2999);
  expect(control).toBeVisible();
  advance(1);
  expect(control).not.toBeVisible();
  expect(control.closest('[inert]')).not.toBeNull();
  expect(screen.getByText('常驻')).toBeVisible();
  fireEvent.keyDown(window, { key: 'Tab' });
  expect(control).toBeVisible();
});

test('操作扩展时保持显示，移出后松开指针才重新计时', () => {
  render(<Fixture />);
  const control = screen.getByText('打开');
  const layer = control.parentElement as HTMLElement;
  fireEvent.pointerEnter(layer, { pointerType: 'mouse' });
  advance(4000);
  expect(control).toBeVisible();
  fireEvent.pointerDown(control);
  fireEvent.pointerLeave(layer);
  advance(4000);
  expect(control).toBeVisible();
  fireEvent.pointerUp(window);
  advance(2999);
  expect(control).toBeVisible();
  advance(1);
  expect(control).not.toBeVisible();
});

test('菜单打开期间不隐藏，关闭后重新计时', () => {
  render(<Fixture />);
  fireEvent.click(screen.getByText('打开'));
  advance(4000);
  const close = screen.getByText('关闭');
  expect(close).toBeVisible();
  fireEvent.click(close);
  advance(3000);
  expect(close).not.toBeVisible();
});

test('触控中断或窗口失焦后解除按压状态', () => {
  render(<Fixture />);
  const control = screen.getByText('打开');
  fireEvent.pointerDown(control, { pointerType: 'touch', pointerId: 1 });
  fireEvent.pointerUp(window, { pointerId: 2 });
  advance(4000);
  expect(control).toBeVisible();
  fireEvent.pointerCancel(window, { pointerId: 1 });
  advance(3000);
  expect(control).not.toBeVisible();
  fireEvent.pointerMove(screen.getByTestId('player'), { pointerType: 'mouse' });
  fireEvent.pointerDown(control);
  fireEvent.blur(window);
  advance(3000);
  expect(control).not.toBeVisible();
});

test('触摸轻点画面切换显隐，暂停时始终可见', () => {
  const { rerender } = render(<Fixture />);
  const player = screen.getByTestId('player');
  const control = screen.getByText('打开');
  const tap = () => {
    fireEvent.pointerDown(player, { pointerType: 'touch' });
    fireEvent.pointerUp(player, { pointerType: 'touch' });
    fireEvent.click(player);
  };
  tap();
  expect(control).not.toBeVisible();
  tap();
  expect(control).toBeVisible();
  rerender(<Fixture state={{ paused: true }} />);
  tap();
  advance(4000);
  expect(control).toBeVisible();
});

test('等待、错误和自动播放提示使隐藏的控件恢复，正常播放后才重新计时', () => {
  const { rerender } = render(<Fixture />);
  const control = screen.getByText('打开');
  for (const state of [
    { loading: true },
    { waiting: true },
    { ended: true },
    { seeking: true },
    { error: new Error() },
    { autoplay: 'blocked' },
    { autoplay: 'muted' },
  ] as const) {
    advance(3000);
    expect(control).not.toBeVisible();
    rerender(<Fixture state={state} />);
    advance(4000);
    expect(control).toBeVisible();
    rerender(<Fixture />);
  }
});

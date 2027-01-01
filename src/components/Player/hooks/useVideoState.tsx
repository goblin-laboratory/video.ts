import { useReactive } from 'ahooks';

export default function useVideoState(src: string) {
  return useReactive<Player.State>({
    autoplay: null,
    loading: Boolean(src),
    paused: true,
    ended: false,
    seeking: false,
    waiting: false,
    duration: 0,
    currentTime: 0,
    buffered: null,
    muted: false,
    volume: 1,
    playbackRate: 1,
    pip: false,
    fullscreen: false,
    error: null,
  });
}

import { useMemoizedFn } from 'ahooks';
import { type RefObject, useRef } from 'react';

export default function useVideoCommands(
  videoRef: RefObject<HTMLVideoElement | null>,
  containerRef: RefObject<HTMLDivElement | null>,
  state: Player.State,
) {
  const attempt = useRef(0);
  const lastVolume = useRef(1);

  const fail = useMemoizedFn((error: unknown) => {
    attempt.current++;
    state.error = error instanceof Error ? error : new Error(String(error));
    state.loading = state.waiting = state.seeking = false;
    state.autoplay = null;
  });

  const play = useMemoizedFn(async (automatic = false) => {
    const video = videoRef.current;
    if (!video || state.error) return;
    const id = ++attempt.current;
    const current = () => video === videoRef.current && id === attempt.current;
    if (state.autoplay === 'blocked') state.autoplay = null;
    let retryMuted = false;
    while (current()) {
      try {
        await video.play();
        if (current() && retryMuted && video.muted) state.autoplay = 'muted';
        return;
      } catch (error) {
        if (!current()) return;
        if (retryMuted) video.muted = false;
        if (error instanceof Error && error.name === 'AbortError') return;
        if (!(error instanceof Error && error.name === 'NotAllowedError')) {
          fail(error);
          return;
        }
        if (!automatic || retryMuted || video.muted) {
          state.autoplay = 'blocked';
          state.paused = true;
          state.loading = state.waiting = false;
          return;
        }
        retryMuted = true;
        video.muted = true;
      }
    }
  });

  const seek = useMemoizedFn((seconds: number) => {
    const video = videoRef.current;
    if (
      !video ||
      !Number.isFinite(seconds) ||
      !Number.isFinite(video.duration) ||
      video.duration <= 0
    )
      return;
    if (video.ended || state.ended) video.pause();
    video.currentTime = Math.min(video.duration, Math.max(0, seconds));
    state.currentTime = video.currentTime;
    state.ended = video.ended;
    state.seeking = video.seeking;
  });

  const togglePlay = useMemoizedFn(() => {
    const video = videoRef.current;
    if (!video || state.error) return;
    if (video.ended || state.ended) seek(0);
    if (video.paused) void play();
    else {
      attempt.current++;
      video.pause();
    }
  });

  const setVolume = useMemoizedFn((volume: number) => {
    const video = videoRef.current;
    if (!video) return;
    attempt.current++;
    if (state.autoplay === 'muted') state.autoplay = null;
    if (video.volume > 0) lastVolume.current = video.volume;
    video.volume = Math.min(1, Math.max(0, volume));
    video.muted = volume <= 0;
  });

  const toggleMute = useMemoizedFn(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.muted || video.volume === 0) {
      setVolume(video.volume || lastVolume.current);
    } else {
      attempt.current++;
      video.muted = true;
    }
  });

  const setPlaybackRate = useMemoizedFn((rate: number) => {
    if (videoRef.current) videoRef.current.playbackRate = rate;
  });

  const toggleFullscreen = useMemoizedFn(async () => {
    const container = containerRef.current;
    const video = videoRef.current as
      | (HTMLVideoElement & { webkitEnterFullscreen?: () => void })
      | null;
    if (!container || !video) return;
    try {
      if (
        document.fullscreenElement === container ||
        document.fullscreenElement === video
      ) {
        await document.exitFullscreen();
      } else {
        const nativeFullscreen = () =>
          video.webkitEnterFullscreen
            ? video.webkitEnterFullscreen()
            : video.requestFullscreen?.();
        if (
          container.requestFullscreen &&
          document.fullscreenEnabled !== false
        ) {
          await container.requestFullscreen().catch(nativeFullscreen);
        } else {
          await nativeFullscreen();
        }
      }
    } catch (error) {
      console.warn('无法切换全屏', error);
    }
  });

  return {
    play,
    togglePlay,
    seek,
    setVolume,
    toggleMute,
    setPlaybackRate,
    toggleFullscreen,
    fail,
  };
}

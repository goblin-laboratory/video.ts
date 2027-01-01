import { type RefObject, useEffect, type VideoHTMLAttributes } from 'react';
import type useVideoCommands from './useVideoCommands';

export default function useVideoEvent(
  state: Player.State,
  commands: ReturnType<typeof useVideoCommands>,
  containerRef: RefObject<HTMLDivElement | null>,
  autoPlay: boolean,
): VideoHTMLAttributes<HTMLVideoElement> {
  useEffect(() => {
    const syncFullscreen = () => {
      state.fullscreen = document.fullscreenElement === containerRef.current;
    };
    syncFullscreen();
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () =>
      document.removeEventListener('fullscreenchange', syncFullscreen);
  }, [containerRef, state]);

  return {
    onLoadStart() {
      if (autoPlay) void commands.play(true);
    },
    onDurationChange({ currentTarget: video }) {
      state.duration = Number.isFinite(video.duration) ? video.duration : 0;
    },
    onLoadedMetadata() {
      if (!autoPlay) state.loading = false;
    },
    onProgress({ currentTarget: video }) {
      state.buffered = video.buffered;
    },
    onCanPlay() {
      state.loading = state.waiting = false;
    },
    onPlaying() {
      state.loading = state.waiting = false;
      state.paused = state.ended = false;
      if (state.autoplay === 'blocked') state.autoplay = null;
    },
    onWaiting() {
      state.waiting = true;
    },
    onPause() {
      state.paused = true;
      state.waiting = false;
    },
    onEnded() {
      state.ended = state.paused = true;
      state.waiting = false;
    },
    onError({ currentTarget: video }) {
      commands.fail(new Error(video.error?.message || '视频加载失败'));
    },
    onTimeUpdate({ currentTarget: video }) {
      if (!video.seeking) state.currentTime = video.currentTime;
    },
    onSeeking() {
      state.seeking = true;
    },
    onSeeked({ currentTarget: video }) {
      if (video.seeking) return;
      state.seeking = false;
      state.currentTime = video.currentTime;
      state.ended = video.ended;
      state.buffered = video.buffered;
    },
    onVolumeChange({ currentTarget: video }) {
      state.volume = video.volume;
      state.muted = video.muted;
      if (!video.muted && state.autoplay === 'muted') state.autoplay = null;
    },
    onRateChange({ currentTarget: video }) {
      state.playbackRate = video.playbackRate;
    },
  };
}

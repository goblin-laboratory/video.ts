import { useEventListener } from 'ahooks';
import type { RefObject } from 'react';
import type useVideoCommands from './useVideoCommands';

export default function useKeyboardShortcuts(
  videoRef: RefObject<HTMLVideoElement | null>,
  commands: ReturnType<typeof useVideoCommands>,
) {
  useEventListener('keydown', (event) => {
    const video = videoRef.current;
    if (
      !video ||
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    )
      return;
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      (target.isContentEditable ||
        target.closest('input, textarea, select, [role="menu"]'))
    )
      return;

    switch (event.code) {
      case 'Space':
        commands.togglePlay();
        break;
      case 'ArrowLeft':
        commands.seek(video.currentTime - 5);
        break;
      case 'ArrowRight':
        commands.seek(video.currentTime + 5);
        break;
      case 'ArrowUp':
        commands.setVolume(video.volume + 0.1);
        break;
      case 'ArrowDown':
        commands.setVolume(video.volume - 0.1);
        break;
      case 'KeyM':
        commands.toggleMute();
        break;
      case 'KeyF':
        void commands.toggleFullscreen();
        break;
      default:
        return;
    }
    event.preventDefault();
  });
}

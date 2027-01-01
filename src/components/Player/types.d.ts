declare namespace Player {
  type State = {
    autoplay: 'muted' | 'blocked' | null;
    loading: boolean;
    paused: boolean;
    ended: boolean;
    seeking: boolean;
    waiting: boolean;
    duration: number;
    currentTime: number;
    buffered: TimeRanges | null;
    muted: boolean;
    volume: number;
    playbackRate: number;
    pip: boolean;
    fullscreen: boolean;
    error: Error | null;
  };

  type SRSConfig = {
    api?: string;
    protocol?: string;
    host?: string;
    pathname?: string;
  };
}

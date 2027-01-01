import type { HlsConfig } from 'hls.js';
import Hls from 'hls.js';
import Kernel from './Kernel';

class HlsjsKernel extends Kernel {
  static name = 'hlsjs';

  load(props: Record<string, unknown>): Promise<Hls | null> {
    this.clean();
    this.props = props;
    const { src, config, video, onError } = this.props as {
      src: string;
      config: HlsConfig;
      video: HTMLVideoElement;
      onError: (error: Error) => void;
    };
    if (!src || !video) {
      this.props = null;
      return Promise.resolve(null);
    }
    if (!Hls.isSupported()) {
      if (!video.canPlayType('application/vnd.apple.mpegurl')) {
        onError(new Error('当前浏览器不支持 HLS'));
      } else {
        video.src = src;
        video.load();
      }
      return Promise.resolve(null);
    }
    const player = new Hls(Object.assign({}, config, { debug: false }));
    this.player = player;
    player.on(Hls.Events.ERROR, (_, info) => {
      if (info.fatal) onError(info.error ?? new Error(info.details));
    });
    player.loadSource(src);
    player.attachMedia(video);
    return Promise.resolve(player);
  }

  clean() {
    const player = this.player as Hls;
    const video = this.props?.video as HTMLVideoElement | undefined;
    this.player = null;
    this.props = null;
    if (player) {
      try {
        player.destroy();
      } catch (_errMsg) {}
    } else if (video?.hasAttribute('src')) {
      video.removeAttribute('src');
      video.load();
    }
    return Promise.resolve();
  }
}

export default HlsjsKernel;

import Kernel from './Kernel';

class NativeKernel extends Kernel {
  static name = 'native';

  load(props: Record<string, unknown>): Promise<HTMLVideoElement | null> {
    this.clean();
    this.props = props;
    const { src, video } = this.props as {
      src: string;
      video: HTMLVideoElement;
    };
    if (!src || !video) {
      this.props = null;
      return Promise.resolve(null);
    }
    video.pause();
    window.addEventListener('pagehide', this.clean);
    video.src = src;
    video.load();
    return Promise.resolve(video);
  }

  clean = () => {
    window.removeEventListener('pagehide', this.clean);
    const video = this.props?.video as HTMLVideoElement;
    if (video) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    this.player = null;
    this.props = null;
    return Promise.resolve();
  };
}

export default NativeKernel;

import { useCreation, useDebounceEffect } from 'ahooks';
import Registry from './Registry';

function KernelFactory({
  kernel: name,
  src,
  config,
  videoRef,
  onError,
}: {
  kernel: string;
  src: string;
  config: unknown;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  onError: (error: unknown) => void;
}) {
  const kernel = useCreation(
    () => Registry.getInstance().genKernel(name),
    [name],
  );

  useDebounceEffect(
    () => {
      const video = videoRef.current;
      if (!video || !src) return;
      if (!kernel) {
        onError(new Error('不支持该播放内核'));
        return;
      }
      try {
        kernel.load({ src, config, video, onError }).catch(onError);
      } catch (error) {
        onError(error);
      }
      return () => {
        kernel.clean();
      };
    },
    [src, kernel],
    { wait: 200 },
  );

  return null;
}

export default KernelFactory;

import { ConfigProvider } from 'antd';
import { createContext, type RefObject, useRef } from 'react';
import useKeyboardShortcuts from './hooks/useKeyboardShortcuts';
import useVideoCommands from './hooks/useVideoCommands';
import useVideoEvent from './hooks/useVideoEvent';
import useVideoState from './hooks/useVideoState';
import { Factory } from './kernels';

type PlayerProps = {
  kernel: string;
  src: string;
  config: unknown;
  autoPlay?: boolean;
  children?: React.ReactNode;
};

type ContainerRef = RefObject<HTMLDivElement | null>;

const PlayerContext = createContext(
  {} as {
    videoRef: RefObject<HTMLVideoElement | null>;
    containerRef: ContainerRef;
    state: ReturnType<typeof useVideoState>;
    commands: ReturnType<typeof useVideoCommands>;
  },
);

function Player(props: PlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={containerRef}
      style={{
        position: 'absolute',
        inset: 0,
        background: '#000',
        containerType: 'inline-size',
      }}
    >
      <ConfigProvider
        getPopupContainer={() => containerRef.current ?? document.body}
      >
        <MediaSession
          key={`${props.kernel}:${props.src}`}
          {...props}
          containerRef={containerRef}
        />
      </ConfigProvider>
    </div>
  );
}

function MediaSession({
  kernel,
  src,
  config,
  autoPlay = true,
  children,
  containerRef,
}: PlayerProps & { containerRef: ContainerRef }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const state = useVideoState(src);
  const commands = useVideoCommands(videoRef, containerRef, state);
  const events = useVideoEvent(state, commands, containerRef, autoPlay);
  useKeyboardShortcuts(videoRef, commands);

  return (
    <>
      <video
        ref={videoRef}
        {...events}
        playsInline
        preload="metadata"
        style={{
          display: 'block',
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          pointerEvents: 'none',
        }}
      />
      <Factory
        kernel={kernel}
        videoRef={videoRef}
        src={src}
        config={config}
        onError={commands.fail}
      />
      <PlayerContext.Provider
        value={{ videoRef, containerRef, state, commands }}
      >
        {children}
      </PlayerContext.Provider>
    </>
  );
}

Player.Context = PlayerContext;

export default Player;

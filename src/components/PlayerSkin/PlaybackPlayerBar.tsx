import {
  CaretRightOutlined,
  FullscreenExitOutlined,
  FullscreenOutlined,
  PauseOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { Button, Dropdown } from 'antd';
import { createStyles } from 'antd-style';
import { useContext, useState } from 'react';
import Player from '../Player';
import { useControls } from './AutoHide';
import PlaybackProgress, {
  type Drag,
  formatDuration,
} from './PlaybackProgress';
import TooltipButton from './TooltipButton';
import VolumeControl from './VolumeControl';

type PlayerBarProps = {
  actions?: React.ReactNode;
  extra?: React.ReactNode;
};

const rateItems = [0.25, 0.5, 1, 1.25, 1.5, 2].map((rate) => ({
  key: String(rate),
  label: `${rate}x`,
}));

export default function PlaybackPlayerBar({ actions, extra }: PlayerBarProps) {
  const { state, commands } = useContext(Player.Context);
  const { setMenuOpen } = useControls();
  const [drag, setDrag] = useState<Drag | null>(null);
  const { styles } = useStyles();
  const { duration } = state;
  const time = drag?.time ?? state.currentTime;

  return (
    <div className={styles.playerBar}>
      <PlaybackProgress
        duration={duration}
        buffered={state.buffered}
        value={time}
        pointerId={drag?.pointerId}
        onDrag={setDrag}
        onSeek={commands.seek}
      />

      <div className={styles.controls}>
        <TooltipButton
          title={state.ended ? '重播' : state.paused ? '播放' : '暂停'}
          icon={
            state.ended ? (
              <ReloadOutlined />
            ) : state.paused ? (
              <CaretRightOutlined />
            ) : (
              <PauseOutlined />
            )
          }
          onClick={commands.togglePlay}
        />
        <VolumeControl />
        <span className={styles.time}>
          {formatDuration(time)} /{' '}
          {duration ? formatDuration(duration) : '--:--'}
        </span>
        {actions}
        <Dropdown
          menu={{
            items: rateItems,
            selectable: true,
            selectedKeys: [String(state.playbackRate)],
            onClick: ({ key }) => commands.setPlaybackRate(Number(key)),
            style: { maxHeight: 'min(40cqw, 70dvh)', overflowY: 'auto' },
          }}
          placement="topRight"
          trigger={['click']}
          onOpenChange={setMenuOpen}
        >
          <Button
            type="text"
            style={{ color: 'white', marginLeft: 'auto' }}
            className={styles.speed}
            aria-label={`倍速 ${state.playbackRate}x`}
          >
            {state.playbackRate}x
          </Button>
        </Dropdown>
        <TooltipButton
          title={state.fullscreen ? '退出全屏' : '全屏'}
          icon={
            state.fullscreen ? (
              <FullscreenExitOutlined />
            ) : (
              <FullscreenOutlined />
            )
          }
          onClick={commands.toggleFullscreen}
        />
        {extra}
      </div>
    </div>
  );
}

const useStyles = createStyles(({ token, css }) => ({
  playerBar: css`
    position: absolute;
    inset: auto 0 0;
    padding: ${token.paddingXS}px ${token.paddingSM}px;
    background: linear-gradient(transparent, rgba(0,0,0,.75));
    color: white;
    user-select: none;
    font-variant-numeric: tabular-nums;
    @container (max-width: 480px) {
      padding: 0 8px 4px;
    }
  `,
  controls: css`
    display: flex;
    align-items: center;
    gap: ${token.sizeXXS}px;
    @container (max-width: 480px) {
      gap: 0;
    }
  `,
  time: css`
    font-size: ${token.fontSize}px;
    white-space: nowrap;
    @container (max-width: 480px) {
      font-size: 12px;
    }
  `,
  speed: css`
    && {
      font-size: ${token.fontSizeLG}px;
      @container (max-width: 480px) {
        padding-inline: 6px;
        font-size: 14px;
      }
    }
  `,
}));

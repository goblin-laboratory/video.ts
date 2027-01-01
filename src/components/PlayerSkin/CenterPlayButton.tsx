import {
  CaretRightOutlined,
  ReloadOutlined,
  SoundOutlined,
} from '@ant-design/icons';
import { Spin } from 'antd';
import { createStyles } from 'antd-style';
import { useContext } from 'react';
import Player from '../Player';
import SkinCenter from './SkinCenter';

const useStyles = createStyles(({ css }) => ({
  button: css`
    pointer-events: auto;
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 12px;
    color: white;
    background: rgba(0, 0, 0, 0.6);
    border: none;
    border-radius: 16px;
    font-size: 14px;
    cursor: pointer;
    &:hover { background: rgba(0, 0, 0, 0.8); }
  `,
  play: css`
    background: transparent;
    font-size: clamp(32px, 10cqw, 72px);
    padding: 0;
    transition: transform 150ms ease;
    &:hover { background: transparent; transform: scale(1.1); }
  `,
}));

export default function CenterPlayButton() {
  const { state, commands } = useContext(Player.Context);
  const { styles, cx } = useStyles();

  if (state.error) {
    return (
      <SkinCenter>
        <span role="alert" title={state.error.message} style={{ fontSize: 16 }}>
          视频播放失败
        </span>
      </SkinCenter>
    );
  }

  if (
    state.autoplay !== 'blocked' &&
    (state.loading || state.waiting || state.seeking)
  ) {
    return (
      <SkinCenter>
        <Spin delay={300} size="large" />
      </SkinCenter>
    );
  }

  const blocked = state.autoplay === 'blocked';
  return (
    <>
      {state.autoplay === 'muted' && (
        <button
          type="button"
          className={styles.button}
          style={{
            position: 'absolute',
            top: 8,
            left: '50%',
            transform: 'translateX(-50%)',
            whiteSpace: 'nowrap',
          }}
          onClick={commands.toggleMute}
        >
          <SoundOutlined />
          点击恢复声音
        </button>
      )}
      {(state.paused || state.ended || blocked) && (
        <SkinCenter>
          <button
            type="button"
            aria-label={state.ended ? '重播' : blocked ? '点击播放' : '播放'}
            className={cx(styles.button, !blocked && styles.play)}
            onClick={commands.togglePlay}
          >
            {state.ended ? <ReloadOutlined /> : <CaretRightOutlined />}
            {blocked && '点击播放'}
          </button>
        </SkinCenter>
      )}
    </>
  );
}

import { createStyles } from 'antd-style';
import { type PointerEvent, useState } from 'react';

export type Drag = { pointerId: number; time: number };

type ProgressProps = {
  duration: number;
  buffered: TimeRanges | null;
  value: number;
  pointerId?: number;
  onDrag: (drag: Drag | null) => void;
  onSeek: (time: number) => void;
};

export function formatDuration(time: number) {
  const seconds = Math.floor(time);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const ss = String(seconds % 60).padStart(2, '0');
  const mm = String(minutes % 60).padStart(2, '0');
  return hours ? `${hours}:${mm}:${ss}` : `${minutes}:${ss}`;
}

export default function PlaybackProgress({
  duration,
  buffered,
  value,
  pointerId,
  onDrag,
  onSeek,
}: ProgressProps) {
  const { styles } = useStyles();
  const [hover, setHover] = useState<number | null>(null);
  const tip = pointerId == null ? hover : value;
  const percent = (time: number) =>
    `${duration ? Math.min(100, Math.max(0, (time * 100) / duration)) : 0}%`;

  function timeAt(event: PointerEvent<HTMLDivElement>) {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    if (!width) return value;
    const seconds = ((event.clientX - left) * duration) / width;
    return Math.max(0, Math.min(duration, seconds));
  }

  function cancel(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerId === pointerId) onDrag(null);
  }

  return (
    <div
      className={styles.progress}
      role="slider"
      aria-label="播放进度"
      aria-valuemin={0}
      aria-valuemax={duration}
      aria-valuenow={value}
      aria-valuetext={formatDuration(value)}
      aria-disabled={!duration}
      tabIndex={duration ? 0 : -1}
      onPointerDown={(event) => {
        if (!duration || pointerId != null || event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        setHover(null);
        onDrag({ pointerId: event.pointerId, time: timeAt(event) });
      }}
      onPointerMove={(event) => {
        if (event.pointerId === pointerId) {
          onDrag({ pointerId, time: timeAt(event) });
        } else if (pointerId == null && event.pointerType === 'mouse') {
          setHover(timeAt(event));
        }
      }}
      onPointerLeave={() => setHover(null)}
      onPointerCancel={cancel}
      onLostPointerCapture={cancel}
      onPointerUp={(event) => {
        if (event.pointerId !== pointerId) return;
        const time = timeAt(event);
        if (duration) onSeek(time);
        if (event.pointerType === 'mouse') setHover(time);
        onDrag(null);
      }}
      onKeyDown={(event) => {
        if (!duration || pointerId != null) return;
        if (event.key !== 'Home' && event.key !== 'End') return;
        event.preventDefault();
        onSeek(event.key === 'Home' ? 0 : duration);
      }}
    >
      <span className={styles.rail}>
        {buffered &&
          Array.from({ length: buffered.length }, (_, i) => {
            const start = buffered.start(i);
            return (
              <span
                key={start}
                className={styles.buffered}
                style={{
                  left: percent(start),
                  right: percent(duration - buffered.end(i)),
                }}
              />
            );
          })}
        <span className={styles.played} style={{ width: percent(value) }} />
      </span>
      {!!duration && tip != null && (
        <span
          className={styles.tip}
          style={{ left: `clamp(36px, ${percent(tip)}, 100% - 36px)` }}
        >
          {formatDuration(tip)}
        </span>
      )}
    </div>
  );
}

const useStyles = createStyles(({ css }) => ({
  progress: css`
    position: relative;
    display: flex;
    align-items: center;
    height: 28px;
    touch-action: none;
    cursor: pointer;
    &[aria-disabled="true"] { cursor: default; }
    @media (any-pointer: coarse) { height: 44px; }
    @container (max-width: 480px) { height: 44px; }
  `,
  rail: css`
    position: relative;
    width: 100%;
    height: 4px;
    border-radius: 2px;
    background: rgba(255,255,255,.25);
    pointer-events: none;
  `,
  buffered: css`
    position: absolute;
    inset-block: 0;
    background: rgba(255,255,255,.55);
  `,
  played: css`
    position: absolute;
    inset: 0 auto 0 0;
    background: red;
    border-radius: inherit;
    &::after {
      content: '';
      position: absolute;
      top: 50%;
      left: 100%;
      transform: translate(-50%, -50%);
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: red;
    }
  `,
  tip: css`
    position: absolute;
    bottom: calc(100% + 8px);
    transform: translateX(-50%);
    padding: 4px 8px;
    border-radius: 4px;
    background: rgba(0,0,0,.8);
    color: white;
    font-size: 13px;
    pointer-events: none;
  `,
}));

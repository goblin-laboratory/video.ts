import { MutedOutlined, SoundOutlined } from '@ant-design/icons';
import { Slider } from 'antd';
import { createStyles } from 'antd-style';
import { useContext } from 'react';
import Player from '../Player';
import TooltipButton from './TooltipButton';

export function VolumeControl({ sliderWidth = 100 }: { sliderWidth?: number }) {
  const { commands, state } = useContext(Player.Context);
  const silent = state.muted || state.volume === 0;
  const { styles } = useStyles();

  return (
    <div className={styles.volume}>
      <TooltipButton
        title={silent ? '取消静音' : '静音'}
        icon={silent ? <MutedOutlined /> : <SoundOutlined />}
        onClick={commands.toggleMute}
      />
      <div className={styles.sliderContainer} style={{ width: sliderWidth }}>
        <Slider
          ariaLabelForHandle="音量"
          value={silent ? 0 : Math.round(state.volume * 100)}
          onChange={(value) => commands.setVolume(value / 100)}
          styles={{
            track: { backgroundColor: '#fff' },
            rail: { backgroundColor: 'rgba(255,255,255,0.3)' },
          }}
        />
      </div>
    </div>
  );
}

const useStyles = createStyles(({ css }) => ({
  volume: { display: 'flex', alignItems: 'center', gap: 2 },
  sliderContainer: css`
    @container (max-width: 480px) {
      display: none;
    }
    .ant-slider-handle::after {
      box-shadow: 0 0 0 2px #fff !important;
      background-color: #fff !important;
    }
  `,
}));

export default VolumeControl;

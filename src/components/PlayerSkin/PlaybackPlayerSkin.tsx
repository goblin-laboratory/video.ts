import CenterPlayButton from './CenterPlayButton';
import PlaybackPlayerBar from './PlaybackPlayerBar';
import PlayerSkin, { type MediaSkinProps } from './PlayerSkin';

export function PlaybackPlayerSkin({
  children,
  persistent,
  actions,
  extra,
}: MediaSkinProps) {
  return (
    <PlayerSkin persistent={persistent}>
      {children}
      <CenterPlayButton />
      <PlaybackPlayerBar actions={actions} extra={extra} />
    </PlayerSkin>
  );
}

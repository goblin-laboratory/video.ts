import CenterPlayButton from './CenterPlayButton';
import LivePlayerBar from './LivePlayerBar';
import PlayerSkin, { type MediaSkinProps } from './PlayerSkin';

export function LivePlayerSkin({
  children,
  persistent,
  actions,
  extra,
}: MediaSkinProps) {
  return (
    <PlayerSkin persistent={persistent}>
      {children}
      <CenterPlayButton />
      <LivePlayerBar actions={actions} extra={extra} />
    </PlayerSkin>
  );
}

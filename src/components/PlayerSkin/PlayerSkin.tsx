import { AutoHide } from './AutoHide';

type PlayerSkinProps = {
  children?: React.ReactNode;
  persistent?: React.ReactNode;
};

export type MediaSkinProps = PlayerSkinProps & {
  actions?: React.ReactNode;
  extra?: React.ReactNode;
};

export default function PlayerSkin({ children, persistent }: PlayerSkinProps) {
  return (
    <>
      <AutoHide>{children}</AutoHide>
      {persistent}
    </>
  );
}

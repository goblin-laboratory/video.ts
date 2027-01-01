import { useDebounceFn, useEventListener } from 'ahooks';
import { createStyles } from 'antd-style';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import Player from '../Player';

const MenuContext = createContext<(open: boolean) => void>(() => {});
const releaseEvents = ['pointerup', 'pointercancel', 'lostpointercapture'];

export function useControls() {
  return { setMenuOpen: useContext(MenuContext) };
}

export function AutoHide({ children }: { children: React.ReactNode }) {
  const { state, containerRef } = useContext(Player.Context);
  const { styles } = useStyles();
  const layer = useRef<HTMLDivElement>(null);
  const touch = useRef(false);
  const [hidden, setHidden] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState<number | null>(null);
  const [focused, setFocused] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const locked =
    state.loading ||
    state.paused ||
    state.ended ||
    state.waiting ||
    state.seeking ||
    !!state.error ||
    !!state.autoplay ||
    hovered ||
    pressed !== null ||
    focused ||
    menuOpen;

  const { run: hide, cancel } = useDebounceFn(() => setHidden(true), {
    wait: 3000,
  });

  useEffect(() => {
    if (locked) {
      cancel();
      setHidden(false);
    } else {
      hide();
    }
  }, [locked, hide, cancel]);

  const show = () => {
    setHidden(false);
    if (!locked) hide();
  };

  const container = { target: containerRef, capture: true };
  useEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType === 'touch') return;
      if (event.target === containerRef.current) setHovered(false);
      show();
    },
    container,
  );
  useEventListener(
    'pointerdown',
    (event) => {
      touch.current =
        event.pointerType === 'touch' && event.target === containerRef.current;
      setFocused(false);
      if (layer.current?.contains(event.target as Node)) {
        setPressed((id) => id ?? event.pointerId);
      }
    },
    container,
  );
  useEventListener(
    'click',
    (event) => {
      if (event.target !== containerRef.current || locked) return;
      if (touch.current && !hidden) {
        cancel();
        setHidden(true);
      } else {
        show();
      }
    },
    container,
  );

  useEventListener(
    'pointerenter',
    (event) => {
      if (event.pointerType !== 'touch') setHovered(true);
    },
    { target: layer },
  );
  useEventListener('pointerleave', () => setHovered(false), { target: layer });
  useEventListener(
    releaseEvents,
    (event: PointerEvent) => {
      if (event.pointerId === pressed) setPressed(null);
    },
    { capture: true, enable: pressed !== null },
  );
  useEventListener('blur', () => {
    setPressed(null);
    setHovered(false);
    setFocused(false);
  });
  useEventListener('keydown', show, { capture: true });

  return (
    <MenuContext.Provider value={setMenuOpen}>
      <div
        ref={layer}
        className={styles.layer}
        inert={hidden && !locked}
        onFocusCapture={(event) =>
          setFocused(event.target.matches(':focus-visible'))
        }
        onBlurCapture={() => setFocused(false)}
      >
        {children}
      </div>
    </MenuContext.Provider>
  );
}

const useStyles = createStyles(({ css }) => ({
  layer: css`
    position: absolute;
    inset: 0;
    overflow: hidden;
    color: #fff;
    text-shadow: 0 0 1px rgba(0, 0, 0, 0.5);
    transition: opacity 300ms ease-in-out;
    pointer-events: none;
    &:not([inert]) > * {
      pointer-events: auto;
    }
    &[inert] {
      opacity: 0;
    }
  `,
}));

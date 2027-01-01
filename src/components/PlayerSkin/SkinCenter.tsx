export default function SkinCenter({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      style={{
        position: 'absolute',
        pointerEvents: 'none',
        paddingBottom: 'clamp(0px, 200px - 50cqw, 44px)',
        boxSizing: 'border-box',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 64,
        color: '#fff',
      }}
    >
      {children}
    </div>
  );
}

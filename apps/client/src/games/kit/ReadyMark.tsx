import { Suspense, useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';

/** Drawn only once everything beside it has loaded: a few frames later the bay is ready to show. */
function Mark({ onReady }: { readonly onReady: () => void }): null {
  const frames = useRef(0);
  const told = useRef(false);
  const tell = useRef(onReady);
  useEffect(() => {
    tell.current = onReady;
  }, [onReady]);
  useFrame(() => {
    frames.current += 1;
    if (frames.current < 3 || told.current) return;
    told.current = true;
    tell.current();
  });
  return null;
}

/** Holds a scene back until its models and textures are in, then says so once. */
export function ReadyMark({
  children,
  onReady,
}: {
  readonly children: React.ReactNode;
  readonly onReady: () => void;
}): React.JSX.Element {
  return (
    <Suspense fallback={null}>
      {children}
      <Mark onReady={onReady} />
    </Suspense>
  );
}

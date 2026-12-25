import { createContext, useContext } from 'react';
import type { Stop } from '../maket/plan';

export type WalkTools = {
  stops: Stop[];
  /** no live 3D here (no WebGL, or reduced motion): every stop shows its photograph */
  still: boolean;
  go: (id: string, smooth?: boolean) => void;
  poke: (id: string) => void;
};
export const WalkContext = createContext<WalkTools | null>(null);
export const useWalk = () => useContext(WalkContext)!;
export const sectionId = (id: string) => 'durak-' + id;

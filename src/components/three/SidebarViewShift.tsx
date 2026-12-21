import { useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';
import type { PerspectiveCamera } from 'three';

/**
 * The details sidebar is laid over the left of the full-width canvas. Shift the
 * camera's projection so the scene is centred in the area to the right of it —
 * always, not only while the sidebar is open, so opening or closing a card
 * moves nothing and the card under the pointer stays where it was clicked.
 * The camera itself does not move.
 */

// Same width as DetailsSidebar: min(45vw, max(480px, 35vw)), clamped to 400–600px.
export function sidebarWidthPx(viewportWidth: number): number {
  const w = Math.min(0.45 * viewportWidth, Math.max(480, 0.35 * viewportWidth));
  return Math.min(600, Math.max(400, w));
}


export const SidebarViewShift: React.FC = () => {
  const camera = useThree(state => state.camera) as PerspectiveCamera;
  const size = useThree(state => state.size);
  const shift = useRef(0);

  useFrame(() => {
    // Centre of the area right of the sidebar: half its width to the right.
    const next = sidebarWidthPx(window.innerWidth) / 2;
    const view = camera.view;
    const stale = !view || view.fullWidth !== size.width || view.fullHeight !== size.height;
    if (next === shift.current && !stale) return;
    shift.current = next;
    // A negative x offset moves the rendered window left, i.e. the scene right.
    camera.setViewOffset(size.width, size.height, -next, 0, size.width, size.height);
  });

  return null;
};

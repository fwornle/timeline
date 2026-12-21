import { useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';
import type { PerspectiveCamera } from 'three';
import { useAppSelector } from '../../store';

/**
 * The details sidebar is laid over the left of the full-width canvas. While it
 * is open, shift the camera's projection so the scene is centred in the area
 * to the right of it instead of under it. The camera itself does not move, so
 * nothing jumps away from the pointer when a card is opened.
 */

// Same width as DetailsSidebar: min(45vw, max(480px, 35vw)), clamped to 400–600px.
export function sidebarWidthPx(viewportWidth: number): number {
  const w = Math.min(0.45 * viewportWidth, Math.max(480, 0.35 * viewportWidth));
  return Math.min(600, Math.max(400, w));
}

const EASE = 0.12;

export const SidebarViewShift: React.FC = () => {
  const sidebarOpen = useAppSelector(state => state.ui.sidebarOpen);
  const camera = useThree(state => state.camera) as PerspectiveCamera;
  const size = useThree(state => state.size);
  const shift = useRef(0);

  useFrame(() => {
    // Centre of the free area: half the sidebar width to the right.
    const target = sidebarOpen ? sidebarWidthPx(window.innerWidth) / 2 : 0;
    const next = Math.abs(target - shift.current) < 0.5 ? target : shift.current + (target - shift.current) * EASE;
    const view = camera.view;
    const stale = !view || view.fullWidth !== size.width || view.fullHeight !== size.height;
    if (next === shift.current && !stale && (next !== 0 || !view?.enabled)) return;
    shift.current = next;
    if (next === 0) {
      camera.clearViewOffset();
    } else {
      // A negative x offset moves the rendered window left, i.e. the scene right.
      camera.setViewOffset(size.width, size.height, -next, 0, size.width, size.height);
    }
  });

  return null;
};

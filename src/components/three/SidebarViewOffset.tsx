import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { PerspectiveCamera } from 'three';

/**
 * Keeps the scene centred in the part of the canvas the details sidebar leaves
 * visible. The sidebar is a fixed overlay on the left, so without this the
 * camera centres the selected card on the whole window and the panel covers it.
 *
 * The projection centre moves right by half the covered width
 * (camera.setViewOffset), rather than the canvas shrinking: the scene keeps its
 * size, raycasting stays exact because it uses the same projection matrix, and
 * reading the panel's live edge every frame follows its slide-in transition.
 */
export const SidebarViewOffset: React.FC = () => {
  const { camera, gl } = useThree();
  const panel = useRef<HTMLElement | null>(null);
  const applied = useRef(0);

  useFrame(() => {
    if (!(camera instanceof PerspectiveCamera)) return;
    if (!panel.current?.isConnected) {
      panel.current = document.querySelector<HTMLElement>('[data-sidebar-content]');
    }

    const canvas = gl.domElement.getBoundingClientRect();
    const edge = panel.current ? panel.current.getBoundingClientRect().right : canvas.left;
    const covered = Math.min(Math.max(0, edge - canvas.left), canvas.width);
    const shift = Math.round(covered / 2);

    const view = camera.view;
    const sized = view && view.fullWidth === canvas.width && view.fullHeight === canvas.height;
    if (shift === applied.current && (shift === 0 || sized)) return;

    if (shift === 0) {
      camera.clearViewOffset();
    } else {
      camera.setViewOffset(canvas.width, canvas.height, -shift, 0, canvas.width, canvas.height);
    }
    applied.current = shift;
  });

  return null;
};

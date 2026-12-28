import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MathUtils, Vector3 } from 'three';
import { useAppStore } from '@/store/app-store';
import { TEE_X, BASKET_X, toWorldPosition } from './coordinates';
import { constrainCamera, fly, movementKeys } from './cameraMotion';
import { cabin } from './environment/terrainShape';

const up = new Vector3(0, 1, 0);
const pitchLimit = Math.PI / 2 - 0.001;

export function CameraController() {
  const { camera, gl, invalidate } = useThree();
  const portrait = useThree((s) => s.size.height > s.size.width);
  const mode = useAppStore((s) => s.cameraMode);
  const heading = (useAppStore((s) => s.aimDeg) * Math.PI) / 180;
  const landed = useAppStore((s) => s.isLanded);
  const keys = useRef(new Set<string>());
  const moving = useRef(false);

  useEffect(() => {
    const canvas = gl.domElement;
    const held = keys.current;
    const fingers = new Map<number, { x: number; y: number }>();
    const forward = new Vector3();
    let dragged = false;
    const origin = { x: 0, y: 0 };
    canvas.setAttribute('tabindex', '0');
    canvas.setAttribute(
      'aria-label',
      'Fjällvik course. Drag to look, click to aim. WASD to move, Space up, Shift down.',
    );

    function takeControl() {
      const state = useAppStore.getState();
      if (state.cameraMode !== 'free') state.setCameraMode('free');
      invalidate();
    }
    function clear() {
      held.clear();
      fingers.clear();
      moving.current = false;
    }
    function press(e: KeyboardEvent) {
      if (
        (!movementKeys.has(e.code) && e.code !== 'KeyF') ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.defaultPrevented ||
        document.querySelector('dialog[open]')
      )
        return;
      const el = e.target as HTMLElement;
      if (
        el.isContentEditable ||
        el.closest('input,textarea,select') ||
        (e.code === 'Space' && el.closest('button,a'))
      )
        return;
      e.preventDefault();
      if (e.repeat) return;
      canvas.focus({ preventScroll: true });
      if (e.code === 'KeyF') {
        if (document.pointerLockElement === canvas) document.exitPointerLock();
        else
          canvas.requestPointerLock?.()?.catch(() => {
            /* Drag look remains available. */
          });
        return;
      }
      held.add(e.code);
      takeControl();
    }
    function release(e: KeyboardEvent) {
      held.delete(e.code);
      if (!held.size) moving.current = false;
    }
    function dolly(metres: number) {
      takeControl();
      camera.position.addScaledVector(camera.getWorldDirection(forward), metres);
      constrainCamera(camera.position);
    }
    function wheel(e: WheelEvent) {
      if (e.ctrlKey) return;
      e.preventDefault();
      const delta = e.deltaY * (e.deltaMode ? 30 : 1);
      dolly(-MathUtils.clamp(delta, -300, 300) * (0.015 + camera.position.y * 0.0009));
    }
    function start(e: PointerEvent) {
      canvas.focus({ preventScroll: true });
      dragged = fingers.size > 0;
      origin.x = e.clientX;
      origin.y = e.clientY;
      canvas.setPointerCapture(e.pointerId);
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    function look(dx: number, dy: number) {
      takeControl();
      camera.rotation.set(
        MathUtils.clamp(camera.rotation.x - dy * 0.004, -pitchLimit, pitchLimit),
        camera.rotation.y - dx * 0.004,
        0,
        'YXZ',
      );
    }
    function drag(e: PointerEvent) {
      if (document.pointerLockElement === canvas) return;
      const prev = fingers.get(e.pointerId);
      if (!prev) return;
      if (!dragged && Math.hypot(e.clientX - origin.x, e.clientY - origin.y) <= 4) return;
      dragged = true;
      const dx = e.clientX - prev.x,
        dy = e.clientY - prev.y;
      if (fingers.size === 2) {
        const other = [...fingers.values()].find((p) => p !== prev)!;
        const dist = (x: number, y: number) => Math.hypot(x - other.x, y - other.y);
        dolly(
          (dist(e.clientX, e.clientY) - dist(prev.x, prev.y)) * (0.04 + camera.position.y * 0.003),
        );
      } else if (dx || dy) {
        look(dx, dy);
      }
      prev.x = e.clientX;
      prev.y = e.clientY;
    }
    function stop(e: PointerEvent) {
      fingers.delete(e.pointerId);
    }
    const controller = new AbortController();
    const opt = { signal: controller.signal };
    document.addEventListener(
      'mousemove',
      (e) => {
        if (document.pointerLockElement === canvas) look(e.movementX, e.movementY);
      },
      opt,
    );
    document.addEventListener('pointerlockchange', clear, opt);
    window.addEventListener('keydown', press, opt);
    window.addEventListener('keyup', release, opt);
    window.addEventListener('blur', clear, opt);
    document.addEventListener('visibilitychange', clear, opt);
    canvas.addEventListener('blur', clear, opt);
    canvas.addEventListener('pointerdown', start, opt);
    canvas.addEventListener('pointermove', drag, opt);
    canvas.addEventListener('lostpointercapture', stop, opt);
    canvas.addEventListener('pointerup', stop, opt);
    canvas.addEventListener('pointercancel', stop, opt);
    canvas.addEventListener('wheel', wheel, { ...opt, passive: false });
    // Also suppress the synthetic click when a drag ends back at its origin.
    canvas.addEventListener(
      'click',
      (e) => {
        if (dragged || document.pointerLockElement === canvas) e.stopPropagation();
      },
      { ...opt, capture: true },
    );
    canvas.addEventListener('contextmenu', (e) => e.preventDefault(), opt);
    return () => {
      controller.abort();
      clear();
    };
  }, [gl, camera, invalidate]);

  // Presets are explicit jumps. Nothing pulls the camera back on the next frame.
  useEffect(() => {
    if (mode === 'free') return;
    const target = new Vector3(TEE_X, 1.38, 0);
    // Leave room for the bottom camera controls on portrait screens.
    const offset = new Vector3(portrait ? -6.9 : -5.65, 0.88, 1.18).applyAxisAngle(up, -heading);
    if ((mode === 'goToDisc' || mode === 'follow') && landed) {
      target.copy(toWorldPosition(useAppStore.getState().trajectories[0]!.landingPoint));
      offset.set(target.x - BASKET_X, 0, target.z);
      if (offset.lengthSq() < 0.01) offset.set(-1, 0, 0);
      offset.normalize().multiplyScalar(5);
      offset.y = 2.2;
    } else if (mode === 'sideLeft' || mode === 'sideRight') {
      target.set(TEE_X + 2, 1.3, 0);
      offset.set(-5, 2.1, mode === 'sideLeft' ? -7 : 7);
    } else if (mode === 'overhead') {
      target.set(0, 0, 0);
      offset.set(-0.2, 193, 0);
    } else if (mode === 'cottage') {
      target.set(cabin.x, cabin.y + 1.6, cabin.z);
      offset.set(-11, 2, 11);
    } else if (mode === 'goToThrower') {
      target.set(TEE_X - 0.85, 1.03, 0);
      offset.set(2.6, 0.38, -1.42);
    }
    if (mode === 'orbit' || (mode === 'follow' && !landed)) {
      // Frame the player to one side of the aim line, keeping the pin visible.
      const along = new Vector3(3, -0.46, 0).applyAxisAngle(up, -heading);
      target.add(along);
      offset.sub(along);
    }
    constrainCamera(camera.position.copy(target).add(offset));
    camera.lookAt(target);
    camera.rotation.reorder('YXZ');
    invalidate();
  }, [camera, mode, heading, landed, portrait, invalidate]);

  useFrame((_, dt) => {
    const state = useAppStore.getState();
    if (keys.current.size) {
      fly(camera.position, camera.rotation.y, keys.current, moving.current ? dt : 1 / 60);
      moving.current = true;
      invalidate();
    } else if (state.cameraMode === 'follow' && state.currentAnimPosition && state.isAnimating) {
      const target = toWorldPosition(state.currentAnimPosition);
      const offset = new Vector3(-3.3, 0.95, 0.42).applyAxisAngle(up, -heading);
      constrainCamera(camera.position.copy(target).add(offset));
      camera.lookAt(target);
    }
  });
  return null;
}

import * as THREE from 'three';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/**
 * Rato e toque sobre a casa: passar por cima, escolher, arrastar um móvel
 * ou tocar num cómodo para voar até lá.
 */
export function createInteraction(canvas, camera, scene, on) {
  const ray = new THREE.Raycaster();
  const point = new THREE.Vector2();
  const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const wall = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const hit = new THREE.Vector3();
  let drag = null;
  let press = null;

  const aim = (e) => {
    const box = canvas.getBoundingClientRect();
    point.set(((e.clientX - box.left) / box.width) * 2 - 1, -((e.clientY - box.top) / box.height) * 2 + 1);
    ray.setFromCamera(point, camera);
  };
  const find = () => {
    for (const found of ray.intersectObjects(scene().targets, true)) {
      let node = found.object;
      let visible = true;
      let data = null;
      for (let o = node; o; o = o.parent) {
        visible = visible && o.visible;
        if (!data && (o.userData.piece || o.userData.order !== undefined)) data = o.userData;
      }
      if (visible && data && !node.isSprite) return data;
    }
    return null;
  };

  const down = (e) => {
    // um segundo dedo é para o zoom, não para escolher
    if (!e.isPrimary) { press = null; return; }
    aim(e);
    const data = find();
    press = { x: e.clientX, y: e.clientY, data };
    const piece = data?.piece;
    if (!piece || e.button > 0) return;
    // agarrar um móvel não roda a câmara
    e.stopImmediatePropagation();
    const plane = piece.kind === 'art' ? wall : floor;
    plane.constant = piece.kind === 'art' ? -piece.home.z : -piece.home.y;
    if (!ray.ray.intersectPlane(plane, hit)) return;
    drag = { piece, plane, offset: piece.home.clone().sub(hit), moved: false };
    canvas.setPointerCapture?.(e.pointerId);
  };

  const move = (e) => {
    aim(e);
    if (drag) {
      if (!drag.moved && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 6) return;
      drag.moved = true;
      if (!ray.ray.intersectPlane(drag.plane, hit)) return;
      const { piece } = drag;
      hit.add(drag.offset);
      piece.home.x = clamp(hit.x, piece.centre.x - 3.1, piece.centre.x + 3.1);
      if (piece.kind !== 'art') piece.home.z = clamp(hit.z, -2.45, 2.45);
      canvas.style.cursor = 'grabbing';
      on.hover(null);
      return;
    }
    if (e.pointerType !== 'mouse' || e.buttons) return;
    const data = find();
    canvas.style.cursor = data ? 'pointer' : '';
    on.hover(data?.piece ? { name: data.piece.name, x: e.clientX, y: e.clientY } : null);
  };

  const up = (e) => {
    if (drag?.moved) {
      const { piece } = drag;
      on.move(piece.id, piece.home.x - piece.centre.x, piece.home.z);
      on.select(piece.id);
    } else if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 6) {
      if (press.data?.piece) on.select(press.data.piece.id);
      else {
        on.select(null);
        if (press.data) on.room(press.data.order);
      }
    }
    drag = null;
    press = null;
    canvas.style.cursor = '';
  };

  // no telemóvel, arrastar um móvel não pode fazer scroll à página
  const touch = (e) => {
    aim(e.touches[0]);
    if (find()?.piece) e.preventDefault();
  };

  const leave = () => on.hover(null);
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointerleave', leave);
  canvas.addEventListener('touchstart', touch, { passive: false });
  return {
    dispose() {
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointerleave', leave);
      canvas.removeEventListener('touchstart', touch);
    },
  };
}

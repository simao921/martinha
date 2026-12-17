import * as THREE from 'three';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const ZOOM = [0.45, 2.2];

/**
 * Voo de cómodo em cómodo: uma curva contínua que recua entre dois e mergulha
 * no seguinte. Arrastar com o rato espreita para os lados.
 */
export function createFlight(canvas) {
  let path = null;
  let sight = null;
  let count = 0;
  const look = new THREE.Vector3();
  const offset = new THREE.Vector3();
  const orbit = new THREE.Spherical();
  // o ângulo escolhido pela pessoa: volta completa, inclinação e zoom
  const view = { yaw: 0, pitch: 0, zoom: 1 };
  const fingers = new Map();
  let pinch = 0;

  const nudge = (yaw = 0, pitch = 0, zoom = 1) => {
    view.yaw += yaw;
    view.pitch = clamp(view.pitch + pitch, -1.3, 0.9);
    view.zoom = clamp(view.zoom * zoom, ...ZOOM);
  };
  const reset = () => Object.assign(view, { yaw: 0, pitch: 0, zoom: 1 });
  const spread = () => {
    const [a, b] = [...fingers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const down = (e) => {
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size === 2) pinch = spread();
  };
  const move = (e) => {
    const last = fingers.get(e.pointerId);
    if (!last) return;
    const now = { x: e.clientX, y: e.clientY };
    fingers.set(e.pointerId, now);
    if (fingers.size === 1) nudge((last.x - now.x) * 0.008, (last.y - now.y) * 0.006);
    else if (fingers.size === 2) {
      const distance = spread();
      if (pinch) nudge(0, 0, pinch / distance);
      pinch = distance;
    }
  };
  const up = (e) => {
    fingers.delete(e.pointerId);
    pinch = 0;
  };
  // beliscar no trackpad chega como roda com ctrl
  const wheel = (e) => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    nudge(0, 0, Math.exp(e.deltaY * 0.01));
  };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('wheel', wheel, { passive: false });
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);

  let stage = 0;
  return {
    nudge,
    reset,
    isFree: () => Math.abs(view.yaw) > 0.25 || Math.abs(view.pitch) > 0.2 || view.zoom < 0.85 || view.zoom > 1.15,
    // shots: [{ eye: Vector3, target: Vector3 }]
    set(shots) {
      const eyes = [];
      const targets = [];
      shots.forEach(({ eye, target }, i) => {
        if (i) {
          const before = shots[i - 1];
          const travel = before.eye.distanceTo(eye);
          const middle = before.eye.clone().lerp(eye, 0.5);
          middle.z += 2 + travel * 0.35;
          middle.y += 0.8;
          eyes.push(middle);
          targets.push(before.target.clone().lerp(target, 0.5));
        }
        eyes.push(eye);
        targets.push(target);
      });
      count = shots.length;
      path = new THREE.CatmullRomCurve3(eyes, false, 'centripetal');
      sight = new THREE.CatmullRomCurve3(targets, false, 'centripetal');
    },
    place(camera, s) {
      if (!path) return;
      const last = count - 1;
      const i = Math.min(last - 1, Math.max(0, Math.floor(s)));
      const f = clamp(s - i);
      const flown = smoother(clamp((f - 0.08) / 0.84));
      const u = (i + flown) / last;
      path.getPoint(u, camera.position);
      sight.getPoint(u, look);
      // cada etapa começa no seu ângulo
      if (Math.round(s) !== stage) {
        stage = Math.round(s);
        reset();
      }
      offset.copy(camera.position).sub(look);
      orbit.setFromVector3(offset);
      orbit.theta += view.yaw + (f - 0.5) * 0.18 * (1 - Math.sin(flown * Math.PI));
      orbit.phi = clamp(orbit.phi + view.pitch, 0.08, 1.52);
      orbit.radius *= view.zoom;
      camera.position.setFromSpherical(orbit).add(look);
      camera.lookAt(look);
    },
    dispose() {
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('wheel', wheel);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    },
  };
}

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createPalette, createPiece } from './furniture.js';
import { createFlight } from './flight.js';
import { createInteraction } from './interact.js';

const clamp = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => v * v * (3 - 2 * v);
const settle = (t) => 1 + 2.3 * (t - 1) ** 3 + 1.3 * (t - 1) ** 2;

const W = 7;
const D = 5.6;
const GAP = 0.5;
const STOREY = 5.4;
const BACKGROUND = '#e9e1d3';

const material = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...extra });

function box(parent, w, h, d, mat, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

// Interior de um cómodo com quatro paredes; cada uma some quando tapa a vista
function buildRoom(room) {
  const group = new THREE.Group();
  box(group, W, 0.3, D, material(room.floor), 0, -0.15, 0);
  for (let x = -W / 2 + 0.7; x < W / 2; x += 0.7) box(group, 0.015, 0.012, D, material('#00000000', { transparent: true, opacity: 0.12 }), x, 0.006, 0);
  const paint = material(room.wall);
  const trim = material('#fbf7ee');
  const walls = [[0, -1, W, 0.2], [-1, 0, 0.2, D], [0, 1, W, 0.2], [1, 0, 0.2, D]].map(([nx, nz, w, d]) => {
    const wall = new THREE.Group();
    wall.position.set(nx * (W / 2 + 0.1), 0, nz * (D / 2 + 0.1));
    wall.userData.normal = [nx, nz];
    box(wall, w, 3.2, d, paint, 0, 1.6, 0);
    box(wall, nx ? 0.06 : W, 0.12, nz ? 0.06 : D, trim, -nx * 0.12, 0.06, -nz * 0.12);
    group.add(wall);
    return wall;
  });
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.4), new THREE.MeshBasicMaterial({ color: '#d6e9f2' }));
  pane.position.set(2.1, 2, 0.12);
  walls[0].add(pane);
  for (const [w, h, x, y] of [[1.66, 0.08, 0, 0.7], [1.66, 0.08, 0, -0.7], [0.08, 1.4, -0.79, 0], [0.08, 1.4, 0.79, 0], [0.05, 1.4, 0, 0]]) box(walls[0], w, h, 0.07, trim, 2.1 + x, 2 + y, 0.14);
  group.userData.walls = walls;
  return group;
}

const dispose = (object) => object.traverse((o) => {
  o.geometry?.dispose();
  [].concat(o.material ?? []).forEach((m) => { if (o.isSprite) m.map?.dispose(); if (!m.userData.shared) m.dispose(); });
});

export default function createHouse(canvas, getStory, events) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  // telemóveis desenham com um pouco menos de resolução para não aquecer
  const small = window.matchMedia('(pointer: coarse)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.25 : 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BACKGROUND);
  scene.fog = new THREE.Fog(BACKGROUND, 55, 130);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 300);

  const sun = new THREE.DirectionalLight('#fff0d8', 1.9);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, far: 60 });
  sun.shadow.bias = -0.0004;
  const sky = new THREE.HemisphereLight('#ffffff', '#b8a68c', 1.7);
  scene.add(sky, sun, sun.target);
  // à noite, a luz vem dos candeeiros do cómodo que está à frente
  const bulbs = [0, 1, 2].map(() => {
    const bulb = new THREE.PointLight('#ffb35c', 0, 9, 1.6);
    scene.add(bulb);
    return bulb;
  });
  const day = new THREE.Color(BACKGROUND);
  const dusk = new THREE.Color('#1d2030');
  let night = 0;
  let wantNight = 0;
  let selected = null;
  let clear = false;
  const selection = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 8, 48), new THREE.MeshBasicMaterial({ color: '#2a2823' }));
  selection.rotation.x = Math.PI / 2;
  selection.visible = false;
  scene.add(selection);

  const house = new THREE.Group();
  scene.add(house);
  let targets = [];
  // registada antes do voo, para que agarrar um móvel não rode a câmara
  const interaction = createInteraction(canvas, camera, () => ({ targets }), events);
  const flight = createFlight(canvas);
  const loader = new GLTFLoader();
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ringMaterial = new THREE.MeshBasicMaterial({ color: '#d4623f' });
  ringMaterial.userData.shared = true;
  const cream = new THREE.Color('#f3ede2');

  let rooms = [];
  let pieces = [];
  let shells = [];
  let slabs = [];
  let centres = [];
  let structure = '';
  let chosen = {};
  let narrow = false;
  let shown = getStory();
  let previous = performance.now();
  let width = 0;
  let height = 0;
  let floors = 1;

  // etapas: 0 casa inteira, 1 andares e cómodos, 2.. um por cómodo, última casa inteira
  function frame() {
    if (!centres.length) return;
    const columns = Math.max(...centres.map((c) => c.column)) + 1;
    const spanX = columns * (W + GAP);
    const spanY = (floors - 1) * STOREY + 4;
    const far = Math.max(spanX * 1.35, spanY * 2.2, 18) * (narrow ? 1.9 : 1);
    const middle = new THREE.Vector3(0, spanY / 2 - 0.5, 0);
    const overview = (x, lift) => ({ eye: new THREE.Vector3(x * far, middle.y + far * lift, far), target: middle });
    const close = narrow ? 24 : 13.5;
    flight.set([
      overview(0.5, 0.32),
      overview(-0.35, 0.22),
      ...centres.map((c, i) => ({
        eye: new THREE.Vector3(c.x + (i % 2 ? -3 : 3.4), c.y + 5.2, close),
        target: new THREE.Vector3(c.x, c.y + 1.2, -0.4),
      })),
      overview(0.18, 0.12),
    ]);
  }

  function makePiece(item, order, index) {
    const holder = new THREE.Group();
    const palette = createPalette();
    holder.add(createPiece(item.kind, palette));
    holder.rotation.y = item.angle;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(item.kind.startsWith('rug') ? 1.9 : 0.8, 0.05, 8, 48), ringMaterial);
    ring.rotation.x = Math.PI / 2;
    ring.visible = false;
    house.add(holder, ring);
    return { ...item, base: item.kind, holder, palette, ring, order, index, hop: -9, model: '', tint: null, photo: '', sprite: null, home: new THREE.Vector3() };
  }

  // reconstrói quando mudam os cómodos ou os andares
  function rebuild(list, levels) {
    const next = JSON.stringify([levels, list.map((room) => [room.id, room.type, room.level, room.items.map((item) => item.id)])]);
    if (next === structure) return;
    structure = next;
    floors = levels;
    pieces.forEach((p) => Object.values(p.palette).forEach((m) => m.dispose()));
    dispose(house);
    house.clear();
    const perLevel = Array.from({ length: levels }, (_, level) => list.filter((room) => room.level === level));
    const columns = Math.max(1, ...perLevel.map((r) => r.length));
    const left = -((columns - 1) * (W + GAP)) / 2;
    // cada andar tem a sua laje, mesmo que ainda não tenha cómodos
    slabs = Array.from({ length: levels }, (_, level) => box(house, columns * (W + GAP), 0.18, D + 0.4, material('#c9bba3'), 0, level * STOREY - 0.42, 0));
    shells = [];
    pieces = [];
    targets = [];
    centres = list.map((room, order) => {
      const column = perLevel[room.level].indexOf(room);
      const centre = { x: left + column * (W + GAP), y: room.level * STOREY, column };
      const shell = buildRoom(room);
      shell.position.set(centre.x, centre.y, 0);
      shell.userData.order = order;
      house.add(shell);
      shells.push(shell);
      targets.push(shell);
      room.items.forEach((item, index) => {
        const piece = makePiece(item, order, index);
        piece.accent = new THREE.Color(room.accent);
        piece.centre = centre;
        piece.home.set(centre.x + item.x, centre.y + item.y, item.z);
        piece.holder.userData.piece = piece;
        targets.push(piece.holder);
        pieces.push(piece);
      });
      return centre;
    });
    rooms = list;
    frame();
  }

  function reshape(piece, kind, model) {
    if (piece.kind === kind && piece.model === model) return;
    piece.kind = kind;
    piece.model = model;
    dispose(piece.holder);
    piece.holder.clear();
    piece.holder.add(createPiece(kind, piece.palette));
    piece.hop = performance.now() / 1000;
    if (!model) return;
    loader.load(model, (gltf) => {
      if (piece.model !== model) return;
      const object = gltf.scene;
      const size = new THREE.Box3().setFromObject(object).getSize(new THREE.Vector3());
      const target = new THREE.Box3().setFromObject(piece.holder).getSize(new THREE.Vector3());
      object.scale.setScalar(Math.max(target.x, target.z) / Math.max(size.x, size.z));
      object.position.y = -new THREE.Box3().setFromObject(object).min.y;
      piece.holder.clear();
      piece.holder.add(object);
    });
  }

  function photo(piece, url) {
    if (piece.photo === url) return;
    piece.photo = url;
    if (piece.sprite) {
      dispose(piece.sprite);
      house.remove(piece.sprite);
      piece.sprite = null;
    }
    if (!url) return;
    const map = new THREE.TextureLoader().load(url, (t) => piece.sprite?.scale.set(1.5, (1.5 * t.image.height) / t.image.width, 1));
    map.colorSpace = THREE.SRGBColorSpace;
    piece.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false }));
    piece.sprite.scale.set(1.5, 1.1, 1);
    house.add(piece.sprite);
  }

  function draw(stamp) {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (w !== width || h !== height) {
      width = w;
      height = h;
      narrow = w < 820 && h > w;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      frame();
    }
    const time = stamp / 1000;
    const delta = Math.min(0.05, (stamp - previous) / 1000);
    previous = stamp;
    shown += (getStory() - shown) * (still ? 1 : 1 - Math.exp(-delta * 2.8));
    const s = shown;
    const ease = 1 - Math.exp(-delta * 5);

    pieces.forEach((p) => {
      // ao chegar a um cómodo, as peças arrumam-se uma a uma
      const near = clamp(1 - (Math.abs(s - (p.order + 2)) - 0.1) * 2);
      const arrive = clamp((s - (p.order + 1.35) - p.index * 0.07) * 3);
      const redo = s > p.order + 1.2 && s < p.order + 2.8 ? arrive : 1;
      const k = still ? 1 : settle(redo);
      const hop = Math.max(0, 1 - (time - p.hop) / 0.7);
      const lift = p.home.y + (1 - k) * 2.6 + Math.sin(hop * Math.PI) * 0.8;
      p.holder.position.set(p.home.x, lift, p.home.z);
      p.holder.scale.setScalar(Math.max(0.01, 0.4 + k * 0.6));
      p.holder.visible = redo > 0 && shells[p.order].visible;
      if (p.kind === 'art' && p.holder.visible) p.holder.visible = shells[p.order].userData.walls[0].visible;
      p.ring.visible = Boolean(chosen[p.id]) && redo > 0.6 && shells[p.order].visible;
      p.ring.position.set(p.home.x, centres[p.order].y + 0.04, p.home.z);
      p.palette.accent.color.lerp(p.tint ?? p.accent, ease);
      p.palette.soft.color.copy(p.palette.accent.color).lerp(cream, 0.55);
      if (p.sprite) {
        p.sprite.visible = near > 0.5;
        p.sprite.position.set(p.home.x, lift + 2.6, p.home.z);
      }
    });

    flight.place(camera, s);

    // dentro de um cómodo, nada por cima o tapa; ao rodar, ficam só ele
    const room = Math.round(s) - 2;
    const inside = room >= 0 && room < centres.length;
    const free = flight.isFree();
    shells.forEach((shell, order) => {
      shell.visible = !inside || (free ? order === room : centres[order].y <= centres[room].y);
      shell.userData.walls.forEach((wall) => {
        const [nx, nz] = wall.userData.normal;
        const beyond = (camera.position.x - shell.position.x - wall.position.x) * nx + (camera.position.z - wall.position.z) * nz;
        wall.visible = beyond < -0.6;
      });
    });
    slabs.forEach((slab, level) => { slab.visible = !inside || (!free && level * STOREY <= centres[room].y); });

    night += (wantNight - night) * ease;
    scene.background.copy(day).lerp(dusk, night);
    scene.fog.color.copy(scene.background);
    sky.intensity = 1.7 - night * 1.35;
    sun.intensity = 1.9 - night * 1.65;
    const at = Math.min(centres.length - 1, Math.max(0, Math.round(s) - 2));
    const lamps = pieces.filter((p) => p.order === at && (p.kind.startsWith('lamp') || p.kind === 'nightstand'));
    bulbs.forEach((bulb, n) => {
      const lamp = lamps[n];
      const fallback = n === 0 && !lamps.length && centres[at];
      bulb.intensity = lamp || fallback ? night * 14 : 0;
      if (lamp) bulb.position.set(lamp.holder.position.x, lamp.holder.position.y + (lamp.kind === 'nightstand' ? 1.3 : 2.2), lamp.holder.position.z + 0.3);
      else if (fallback) bulb.position.set(fallback.x, fallback.y + 2.6, 0);
    });
    pieces.forEach((p) => {
      if (p.palette.glow) p.palette.glow.emissiveIntensity = 0.35 + night * 1.6;
    });

    const picked = pieces.find((p) => p.id === selected);
    selection.visible = Boolean(picked);
    if (picked) {
      selection.position.set(picked.home.x, centres[picked.order].y + 0.06, picked.home.z);
      selection.scale.setScalar((picked.kind.startsWith('rug') ? 2 : 1.15) + Math.sin(time * 3) * 0.03);
      const top = picked.holder.position.clone();
      top.y += picked.kind.startsWith('rug') ? 0.4 : 2.2;
      top.project(camera);
      events.anchor((top.x * 0.5 + 0.5) * w, (-top.y * 0.5 + 0.5) * h, Math.abs(s - (picked.order + 2)) < 0.7);
    }
    // a sombra acompanha o cómodo que está à frente
    const i = Math.min(centres.length - 1, Math.max(0, Math.round(s) - 2));
    const focus = centres[i] ?? { x: 0, y: 0 };
    sun.target.position.set(focus.x, focus.y, 0);
    sun.position.set(focus.x + 6, focus.y + 9, 9);
    if (clear) camera.setViewOffset(w, h, 0, 0, w, h);
    else camera.setViewOffset(w, h, narrow ? 0 : -w * 0.17, narrow ? h * 0.2 : 0, w, h);
    renderer.render(scene, camera);
  }

  renderer.setAnimationLoop(draw);
  return {
    nudge: flight.nudge,
    resetView: flight.reset,
    // modo rodar: a casa passa para o centro do ecrã
    setClear(value) { clear = value; },
    apply({ cart, custom, rooms: list, floors: levels, pos, night: dark, selected: chosenId }) {
      wantNight = dark ? 1 : 0;
      selected = chosenId;
      rebuild(list, levels);
      pieces.forEach((p) => {
        const own = custom[p.id] || {};
        const spot = pos[p.id] || {};
        const item = rooms[p.order].items.find((entry) => entry.id === p.id);
        p.home.x = p.centre.x + (spot.x ?? item.x);
        p.home.z = spot.z ?? item.z;
        p.holder.rotation.y = item.angle + (spot.turn || 0) * (Math.PI / 4);
        if ((cart[p.id] || 0) > (chosen[p.id] || 0)) p.hop = performance.now() / 1000;
        p.tint = own.colour ? new THREE.Color(own.colour) : null;
        reshape(p, own.style || p.base, own.model || '');
        photo(p, own.photo || '');
      });
      chosen = cart;
    },
    dispose() {
      renderer.setAnimationLoop(null);
      flight.dispose();
      interaction.dispose();
      dispose(house);
      renderer.dispose();
    },
  };
}

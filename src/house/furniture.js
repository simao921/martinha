import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Materiais partilhados; "accent" e "soft" mudam com a energia escolhida
export function createPalette() {
  const make = (color, roughness = 0.8) => new THREE.MeshStandardMaterial({ color, roughness });
  return {
    accent: make('#a86f53'), soft: make('#d9b9a4'), wood: make('#b98a5e', 0.6), dark: make('#3b3a34', 0.5),
    cream: make('#f1ece1'), wall: make('#e9e4d8', 0.95), floor: make('#c9a97f', 0.7), leaf: make('#5f7350'),
    white: make('#f4f4f2', 0.35), black: make('#141417', 0.3), steel: make('#b9bcc0', 0.35),
    screen: new THREE.MeshStandardMaterial({ color: '#10141c', roughness: 0.15, emissive: '#1d3a66', emissiveIntensity: 0.45 }),
    led: new THREE.MeshStandardMaterial({ color: '#4aa3ff', emissive: '#2f86ff', emissiveIntensity: 1.2 }),
    glow: new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffcf8a', emissiveIntensity: 0.9 }),
  };
}

const shade = (mesh) => {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
};

function parts(palette) {
  const group = new THREE.Group();
  const add = (geometry, material, x, y, z) => {
    const mesh = shade(new THREE.Mesh(geometry, material));
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };
  return {
    group,
    box: (w, h, d, mat, x, y, z, r = 0.06) => add(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, h / 2.2, w / 2.2, d / 2.2)), palette[mat], x, y, z),
    cylinder: (top, bottom, h, mat, x, y, z) => add(new THREE.CylinderGeometry(top, bottom, h, 28), palette[mat], x, y, z),
    ball: (r, mat, x, y, z) => add(new THREE.SphereGeometry(r, 20, 14), palette[mat], x, y, z),
  };
}

const legs = (p, w, d, h, mat = 'dark') => {
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) p.cylinder(0.045, 0.035, h, mat, x, h / 2, z);
};

// Cada peça nasce com os pés no chão, na origem
export const pieces = {
  rug(p) {
    p.cylinder(1.7, 1.7, 0.04, 'soft', 0, 0.02, 0);
    p.cylinder(1.15, 1.15, 0.05, 'cream', 0, 0.025, 0);
  },
  sofa(p) {
    legs(p, 2.5, 0.8, 0.2);
    p.box(2.8, 0.4, 1.1, 'accent', 0, 0.42, 0, 0.14);
    p.box(2.8, 0.85, 0.3, 'accent', 0, 0.95, -0.42, 0.14);
    for (const x of [-1.42, 1.42]) p.box(0.28, 0.65, 1.1, 'accent', x, 0.68, 0, 0.13);
    for (const x of [-0.66, 0.66]) p.box(1.24, 0.22, 0.82, 'soft', x, 0.72, 0.1, 0.1);
    p.box(0.55, 0.5, 0.18, 'cream', -0.85, 1.07, -0.18, 0.09).rotation.z = 0.18;
    p.box(0.5, 0.46, 0.18, 'wood', 0.9, 1.05, -0.18, 0.09).rotation.z = -0.2;
  },
  table(p) {
    p.cylinder(0.7, 0.7, 0.09, 'wood', 0, 0.55, 0);
    p.cylinder(0.08, 0.2, 0.5, 'dark', 0, 0.26, 0);
    p.box(0.45, 0.08, 0.32, 'cream', 0.15, 0.64, 0.05);
    p.cylinder(0.12, 0.09, 0.22, 'accent', -0.25, 0.71, -0.1);
  },
  lamp(p) {
    p.cylinder(0.3, 0.34, 0.08, 'dark', 0, 0.04, 0);
    p.cylinder(0.035, 0.035, 2.1, 'dark', 0, 1.1, 0);
    p.cylinder(0.26, 0.45, 0.45, 'glow', 0, 2.3, 0);
  },
  plant(p) {
    p.cylinder(0.32, 0.22, 0.5, 'cream', 0, 0.25, 0);
    [[0, 1.05, 0, 0.42], [-0.3, 0.85, 0.1, 0.27], [0.28, 0.92, -0.05, 0.3], [0.05, 1.45, 0.05, 0.26]].forEach(
      ([x, y, z, r]) => p.ball(r, 'leaf', x, y, z),
    );
  },
  bed(p) {
    legs(p, 2.2, 2.4, 0.18);
    p.box(2.45, 0.34, 2.7, 'wood', 0, 0.35, 0);
    p.box(2.3, 0.34, 2.5, 'cream', 0, 0.66, 0.05, 0.14);
    p.box(2.36, 0.16, 1.6, 'accent', 0, 0.86, 0.52, 0.08);
    p.box(2.45, 1.25, 0.2, 'accent', 0, 0.95, -1.36, 0.1);
    for (const x of [-0.56, 0.56]) p.box(0.9, 0.22, 0.55, 'soft', x, 0.93, -0.85, 0.11);
  },
  nightstand(p) {
    legs(p, 0.5, 0.4, 0.2);
    p.box(0.7, 0.5, 0.6, 'wood', 0, 0.45, 0);
    p.cylinder(0.05, 0.1, 0.3, 'dark', 0, 0.85, 0);
    p.cylinder(0.14, 0.24, 0.26, 'glow', 0, 1.1, 0);
  },
  desk(p) {
    legs(p, 2.1, 0.8, 0.95, 'wood');
    p.box(2.4, 0.1, 1, 'wood', 0, 1, 0);
    p.box(0.95, 0.6, 0.06, 'dark', 0, 1.5, -0.2);
    p.cylinder(0.04, 0.16, 0.18, 'dark', 0, 1.14, -0.2);
    p.box(0.7, 0.04, 0.24, 'cream', 0, 1.08, 0.2);
    p.cylinder(0.1, 0.08, 0.2, 'accent', 0.85, 1.15, 0.1);
  },
  chair(p) {
    legs(p, 0.6, 0.6, 0.55);
    p.box(0.8, 0.14, 0.8, 'accent', 0, 0.6, 0);
    p.box(0.8, 0.8, 0.12, 'accent', 0, 1.1, 0.36, 0.06);
  },
  shelf(p) {
    for (const x of [-0.8, 0.8]) p.box(0.07, 2.2, 0.45, 'wood', x, 1.1, 0);
    [0.1, 0.8, 1.5, 2.2].forEach((y) => p.box(1.65, 0.07, 0.45, 'wood', 0, y, 0));
    const books = ['accent', 'cream', 'dark', 'soft', 'leaf'];
    [0.15, 0.85, 1.55].forEach((y, row) => {
      for (let i = 0; i < 5; i += 1) {
        const h = 0.34 + ((i * 7 + row) % 3) * 0.08;
        p.box(0.13, h, 0.3, books[(i + row) % 5], -0.65 + i * 0.16 + row * 0.2, y + h / 2, 0, 0.02);
      }
    });
  },
  counter(p) {
    p.box(3, 0.9, 0.9, 'cream', 0, 0.45, 0);
    p.box(3.1, 0.1, 1, 'wood', 0, 0.95, 0);
    for (const x of [-0.75, 0, 0.75]) p.box(0.04, 0.5, 0.04, 'dark', x, 0.5, 0.47);
    p.box(0.8, 0.04, 0.55, 'dark', -0.7, 1.02, 0);
    p.cylinder(0.14, 0.12, 0.28, 'accent', 0.9, 1.14, 0);
  },
  fridge(p) {
    p.box(0.95, 2.1, 0.85, 'cream', 0, 1.05, 0, 0.12);
    p.box(0.96, 0.03, 0.86, 'dark', 0, 1.35, 0);
    p.box(0.05, 0.45, 0.05, 'dark', 0.32, 1.65, 0.46);
  },
  diningTable(p) {
    legs(p, 1.6, 0.8, 0.8, 'wood');
    p.box(2, 0.1, 1.1, 'wood', 0, 0.85, 0);
    p.cylinder(0.22, 0.14, 0.14, 'accent', 0, 0.97, 0);
  },
  bathtub(p) {
    p.box(2, 0.65, 1, 'cream', 0, 0.38, 0, 0.3);
    p.box(1.75, 0.06, 0.75, 'soft', 0, 0.72, 0, 0.03);
    p.cylinder(0.03, 0.03, 0.4, 'dark', 0.8, 0.92, -0.35);
  },
  vanity(p) {
    p.box(1.2, 0.7, 0.6, 'wood', 0, 0.55, 0);
    p.cylinder(0.3, 0.22, 0.16, 'cream', 0, 0.98, 0);
    p.cylinder(0.5, 0.5, 0.06, 'glow', 0, 1.9, -0.25).rotation.x = Math.PI / 2;
  },
  toilet(p) {
    p.cylinder(0.28, 0.2, 0.45, 'cream', 0, 0.23, 0.1);
    p.box(0.6, 0.6, 0.25, 'cream', 0, 0.7, -0.22);
  },
  sofaL(p) {
    legs(p, 2.8, 0.8, 0.1);
    p.box(3.1, 0.34, 1.1, 'accent', 0, 0.3, 0, 0.1);
    p.box(1.1, 0.34, 1.2, 'accent', 0.99, 0.3, 1.1, 0.1);
    p.box(3.1, 0.55, 0.26, 'accent', 0, 0.72, -0.44, 0.1);
    for (const x of [-1, 0, 1]) p.box(0.98, 0.2, 0.78, 'soft', x, 0.56, 0.08, 0.09);
    p.box(1, 0.2, 1.15, 'soft', 0.99, 0.56, 1.05, 0.09);
    p.box(0.24, 0.5, 1.1, 'accent', -1.56, 0.6, 0, 0.1);
  },
  sofaRound(p) {
    legs(p, 2.2, 0.6, 0.16, 'wood');
    p.box(2.7, 0.55, 1.15, 'accent', 0, 0.45, 0, 0.27);
    p.box(2.5, 0.8, 0.46, 'accent', 0, 0.9, -0.38, 0.23);
    for (const x of [-1.25, 1.25]) p.cylinder(0.3, 0.3, 1.1, 'accent', x, 0.72, 0).rotation.x = Math.PI / 2;
    for (const x of [-0.55, 0.55]) p.ball(0.27, 'soft', x, 0.95, -0.02);
  },
  bedWood(p) {
    legs(p, 2.2, 2.4, 0.3, 'wood');
    p.box(2.45, 0.22, 2.7, 'wood', 0, 0.38, 0);
    p.box(2.3, 0.3, 2.5, 'cream', 0, 0.62, 0.05, 0.12);
    p.box(2.34, 0.14, 1.4, 'accent', 0, 0.8, 0.6, 0.06);
    for (let i = 0; i < 9; i += 1) p.box(0.16, 1.2, 0.1, 'wood', -1.1 + i * 0.275, 0.95, -1.36);
    for (const x of [-0.56, 0.56]) p.box(0.9, 0.22, 0.55, 'soft', x, 0.86, -0.85, 0.11);
  },
  bedCanopy(p) {
    p.box(2.45, 0.4, 2.7, 'dark', 0, 0.25, 0);
    p.box(2.3, 0.36, 2.5, 'cream', 0, 0.6, 0.05, 0.15);
    p.box(2.36, 0.16, 1.5, 'accent', 0, 0.82, 0.55, 0.07);
    for (const x of [-1.2, 1.2]) for (const z of [-1.32, 1.32]) p.box(0.09, 2.6, 0.09, 'wood', x, 1.3, z);
    for (const z of [-1.32, 1.32]) p.box(2.5, 0.09, 0.09, 'wood', 0, 2.6, z);
    for (const x of [-1.2, 1.2]) p.box(0.09, 0.09, 2.7, 'wood', x, 2.6, 0);
    for (const x of [-0.56, 0.56]) p.box(0.9, 0.22, 0.55, 'soft', x, 0.88, -0.85, 0.11);
  },
  tableSquare(p) {
    legs(p, 1.2, 0.7, 0.5, 'dark');
    p.box(1.5, 0.1, 0.95, 'accent', 0, 0.55, 0);
    p.box(1.3, 0.05, 0.75, 'wood', 0, 0.22, 0);
  },
  lampArc(p) {
    p.box(0.5, 0.14, 0.5, 'dark', 0, 0.07, 0);
    p.cylinder(0.035, 0.035, 2, 'dark', 0, 1.05, 0);
    p.box(1.1, 0.06, 0.06, 'dark', -0.52, 2.05, 0);
    p.cylinder(0.12, 0.34, 0.3, 'glow', -1.05, 1.9, 0);
  },
  rugSquare(p) {
    p.box(3.3, 0.04, 2.4, 'soft', 0, 0.02, 0, 0.01);
    p.box(2.6, 0.05, 1.7, 'cream', 0, 0.025, 0, 0.01);
  },
  chairRound(p) {
    p.cylinder(0.05, 0.25, 0.5, 'dark', 0, 0.25, 0);
    p.cylinder(0.45, 0.4, 0.18, 'accent', 0, 0.6, 0);
    p.box(0.75, 0.6, 0.16, 'accent', 0, 1, 0.32, 0.08);
  },
  tv(p) {
    p.box(2.5, 0.42, 0.55, 'wood', 0, 0.3, 0);
    for (const x of [-1.1, 1.1]) p.box(0.08, 0.1, 0.4, 'dark', x, 0.05, 0);
    p.box(0.5, 0.06, 0.24, 'black', 0, 0.54, 0);
    p.box(2.1, 1.2, 0.08, 'black', 0, 1.2, 0, 0.02);
    p.box(2, 1.1, 0.02, 'screen', 0, 1.2, 0.05, 0.01);
  },
  tvBig(p) {
    p.box(3.3, 0.36, 0.55, 'dark', 0, 0.26, 0);
    p.box(2.9, 1.65, 0.08, 'black', 0, 1.42, 0, 0.02);
    p.box(2.8, 1.55, 0.02, 'screen', 0, 1.42, 0.05, 0.01);
  },
  ps5(p) {
    p.box(0.85, 0.45, 0.55, 'wood', 0, 0.23, 0);
    p.box(0.16, 0.72, 0.4, 'black', -0.05, 0.83, 0, 0.05);
    for (const x of [-0.18, 0.08]) p.box(0.05, 0.82, 0.46, 'white', x, 0.86, 0, 0.02).rotation.z = x < -0.05 ? 0.05 : -0.05;
    for (const x of [-0.135, 0.035]) p.box(0.02, 0.68, 0.02, 'led', x, 0.86, 0.22, 0.005);
    p.box(0.3, 0.07, 0.18, 'white', 0.25, 0.5, 0.12, 0.035);
    for (const x of [0.14, 0.36]) p.box(0.08, 0.08, 0.2, 'white', x, 0.5, 0.17, 0.035);
    p.box(0.1, 0.02, 0.08, 'black', 0.25, 0.545, 0.1, 0.005);
  },
  computer(p) {
    legs(p, 1.8, 0.7, 0.95, 'black');
    p.box(2.1, 0.08, 0.9, 'dark', 0, 0.99, 0);
    for (const x of [-0.5, 0.5]) {
      p.box(0.92, 0.55, 0.05, 'black', x, 1.45, -0.2).rotation.y = -x * 0.3;
      p.box(0.86, 0.49, 0.02, 'screen', x, 1.45, -0.165).rotation.y = -x * 0.3;
      p.box(0.06, 0.2, 0.06, 'black', x, 1.13, -0.22);
    }
    p.box(0.75, 0.04, 0.24, 'black', 0, 1.05, 0.2);
    p.box(0.3, 0.7, 0.65, 'black', 0.8, 0.35, 0);
    p.box(0.02, 0.6, 0.02, 'led', 0.66, 0.35, 0.33, 0.005);
  },
  gamingChair(p) {
    p.cylinder(0.42, 0.45, 0.06, 'black', 0, 0.06, 0);
    p.cylinder(0.06, 0.06, 0.45, 'steel', 0, 0.3, 0);
    p.box(0.8, 0.16, 0.75, 'black', 0, 0.6, 0, 0.07);
    p.box(0.7, 1.2, 0.18, 'black', 0, 1.28, 0.34, 0.09);
    p.box(0.16, 1.05, 0.05, 'accent', 0, 1.28, 0.23, 0.02);
    for (const x of [-0.45, 0.45]) p.box(0.1, 0.08, 0.5, 'black', x, 0.86, 0.02, 0.03);
  },
  speaker(p) {
    p.box(0.42, 1.1, 0.38, 'black', 0, 0.55, 0, 0.06);
    for (const [y, r] of [[0.35, 0.14], [0.72, 0.11], [0.95, 0.05]]) p.cylinder(r, r, 0.03, 'steel', 0, y, 0.2).rotation.x = Math.PI / 2;
  },
  wardrobe(p) {
    p.box(2, 2.5, 0.65, 'wood', 0, 1.25, 0);
    p.box(0.03, 2.3, 0.02, 'dark', 0, 1.25, 0.335, 0.005);
    for (const x of [-0.12, 0.12]) p.box(0.04, 0.4, 0.05, 'steel', x, 1.25, 0.36);
  },
  washer(p) {
    p.box(0.85, 1.05, 0.75, 'white', 0, 0.53, 0, 0.08);
    p.cylinder(0.3, 0.3, 0.05, 'steel', 0, 0.48, 0.39).rotation.x = Math.PI / 2;
    p.cylinder(0.22, 0.22, 0.06, 'screen', 0, 0.48, 0.4).rotation.x = Math.PI / 2;
    p.box(0.7, 0.12, 0.02, 'black', 0, 0.92, 0.385, 0.005);
  },
  microwave(p) {
    p.box(0.9, 0.85, 0.55, 'wood', 0, 0.43, 0);
    p.box(0.8, 0.46, 0.5, 'steel', 0, 1.09, 0);
    p.box(0.55, 0.34, 0.02, 'screen', -0.08, 1.09, 0.26, 0.005);
  },
  coffee(p) {
    p.box(0.7, 0.85, 0.5, 'wood', 0, 0.43, 0);
    p.box(0.34, 0.52, 0.36, 'black', 0, 1.12, 0, 0.06);
    p.box(0.2, 0.05, 0.16, 'steel', 0, 0.98, 0.22, 0.01);
    p.cylinder(0.05, 0.04, 0.09, 'white', 0, 1.05, 0.22);
  },
  mirror(p) {
    p.box(0.85, 1.9, 0.07, 'wood', 0, 0.98, 0, 0.03);
    p.box(0.72, 1.76, 0.02, 'steel', 0, 0.98, 0.04, 0.01);
  },
  puff(p) {
    p.cylinder(0.45, 0.5, 0.42, 'accent', 0, 0.24, 0);
    p.cylinder(0.4, 0.45, 0.08, 'soft', 0, 0.49, 0);
  },
  art(p) {
    p.box(1.1, 1.35, 0.07, 'dark', 0, 0, 0, 0.02);
    p.box(0.95, 1.2, 0.09, 'cream', 0, 0, 0, 0.02);
    p.cylinder(0.27, 0.27, 0.11, 'accent', -0.1, 0.15, 0).rotation.x = Math.PI / 2;
    p.box(0.7, 0.35, 0.11, 'soft', 0.05, -0.3, 0, 0.02);
  },
};

export function createPiece(name, palette) {
  const p = parts(palette);
  pieces[name](p);
  return p.group;
}

// The set: one small-town street through a day — dawn, noon bustle, and the
// lamp-lit evening. Houses across the sidewalk, the road along x, trees and
// street lamps on the pavement, a clock tower behind the roofs, and a car
// passing at noon. Everything is a function of t. Built on the same cartoon
// engine/light as video #3.
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { V3, T, palette, sunDir, shotNo, todOf, prog, cutOf, lerp, rnd, LAMP_XS } from './cues';
import { Actor } from './cast';
import { skyMaterial } from './nature';
import { House } from './lighthouse';
import { ct } from './tex2';
import { tm } from './tex3';

// ---------------------------------------------------------------- sky
const Sky: React.FC<{ t: number; cam: V3 }> = ({ t, cam }) => {
  const pal = palette(t), sd = sunDir(t);
  const key = pal.zen + pal.hor + sd.map((v) => v.toFixed(2)).join();
  const mat = useMemo(() => skyMaterial({ zen: pal.zen, hor: pal.hor, sun: sd, sunCol: pal.sun, cover: pal.cover, belly: pal.belly, base: 1.1, thick: 1.0, scale: 0.9, off: [3.1, 1.7] }), [key]);
  (mat.uniforms.uOff.value as THREE.Vector2).set(3.1 + t * 0.004, 1.7);
  return <mesh position={cam} material={mat} renderOrder={-10} frustumCulled={false}><sphereGeometry args={[2500, 32, 16]} /></mesh>;
};

// ---------------------------------------------------------------- ground: grass, pavement, road
const Ground: React.FC = () => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(320, 180, 160, 90);
    g.rotateX(-Math.PI / 2); g.translate(0, 0, -12);
    const p = g.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      if (z > 0.5 && z < 7) c.set('#5A5A60').offsetHSL(0, 0, (rnd(i * 3.7) - 0.5) * 0.03);            // road
      else if (z > -3.4 && z <= 0.5) c.set('#C9BFA8').offsetHSL(0, 0, (rnd(i * 3.7) - 0.5) * 0.04);  // pavement
      else if (z > -11 && z <= -3.4 && x > -10 && x < 10) c.set('#CBB590').offsetHSL(0, 0, (rnd(i * 3.7) - 0.5) * 0.04); // square
      else c.set('#7FAE63').offsetHSL(0.01 * rnd(i), 0, (rnd(i * 1.3) - 0.5) * 0.07);                  // grass
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }, []);
  const dashes = useMemo(() => Array.from({ length: 33 }, (_, i) => -64 + i * 4), []);
  const dashM = useMemo(() => new THREE.MeshStandardMaterial({ color: '#F2E8C8', roughness: 0.9 }), []);
  return (
    <group>
      <mesh geometry={geo} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.95} />
      </mesh>
      {dashes.map((x) => (
        <mesh key={x} material={dashM} position={[x, 0.02, 3.8]} receiveShadow>
          <boxGeometry args={[1.8, 0.04, 0.22]} />
        </mesh>
      ))}
    </group>
  );
};

// ---------------------------------------------------------------- bakery sign + clock face textures
const signTex = () => ct('bakerySign', 1024, 256, (g) => {
  g.fillStyle = '#8A5A34'; g.fillRect(0, 0, 1024, 256);
  g.strokeStyle = '#F7E8C8'; g.lineWidth = 10; g.strokeRect(18, 18, 988, 220);
  g.fillStyle = '#F7E8C8'; g.font = '900 130px "Open Sans"'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('BAKERY', 512, 138);
});
const clockTex = () => ct('townClock', 512, 512, (g) => {
  g.fillStyle = '#F6F0DC'; g.beginPath(); g.arc(256, 256, 240, 0, 7); g.fill();
  g.strokeStyle = '#33302A'; g.lineWidth = 14; g.beginPath(); g.arc(256, 256, 232, 0, 7); g.stroke();
  g.fillStyle = '#33302A';
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.save(); g.translate(256 + Math.sin(a) * 192, 256 - Math.cos(a) * 192); g.rotate(a); g.fillRect(-7, -22, 14, 44); g.restore(); }
  g.strokeStyle = '#33302A'; g.lineCap = 'round';
  g.lineWidth = 20; g.beginPath(); g.moveTo(256, 256); g.lineTo(256 + 105, 256 - 62); g.stroke();   // ~2 o'clock hand
  g.lineWidth = 13; g.beginPath(); g.moveTo(256, 256); g.lineTo(256 - 88, 256 + 52); g.stroke();
});

// ---------------------------------------------------------------- street furniture
const Tree: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <mesh position={[0, 1.5, 0]} castShadow receiveShadow><cylinderGeometry args={[0.14, 0.22, 3, 8]} /></mesh>
    <mesh position={[0, 3.6, 0]} castShadow><sphereGeometry args={[1.5, 12, 10]} /></mesh>
    <mesh position={[-1.0, 2.9, 0.3]} castShadow><sphereGeometry args={[1.0, 12, 10]} /></mesh>
    <mesh position={[1.0, 3.0, -0.3]} castShadow><sphereGeometry args={[1.1, 12, 10]} /></mesh>
  </group>
);

const Lamp: React.FC<{ x: number; lit: boolean }> = ({ x, lit }) => {
  const head = useMemo(() => new THREE.MeshStandardMaterial({ color: '#FFF2C8', emissive: '#FFC46B', emissiveIntensity: lit ? 2.4 : 0.02, roughness: 0.4 }), [lit]);
  const pole = useMemo(() => new THREE.MeshStandardMaterial({ color: '#23232A', roughness: 0.6, metalness: 0.5 }), []);
  return (
    <group position={[x, 0, -2.6]}>
      <mesh material={pole} position={[0, 2, 0]} castShadow><cylinderGeometry args={[0.06, 0.09, 4, 8]} /></mesh>
      <mesh position={[0, 4.15, 0]} material={head}><sphereGeometry args={[0.22, 12, 10]} /></mesh>
      <mesh material={pole} position={[0, 0.15, 0]} castShadow><cylinderGeometry args={[0.22, 0.28, 0.3, 8]} /></mesh>
    </group>
  );
};

const ClockTower: React.FC = () => {
  const face = useMemo(() => new THREE.MeshStandardMaterial({ map: clockTex(), roughness: 0.6 }), []);
  const stone = useMemo(() => tm('clockStone', null, { color: '#D8C9A8', rough: 0.9 }), []);
  const roofM = useMemo(() => tm('clockRoof', null, { color: '#4A5A6E', rough: 0.8 }), []);
  return (
    <group position={[17, 0, -34]}>
      <mesh material={stone} position={[0, 8, 0]} castShadow receiveShadow><boxGeometry args={[4.4, 16, 4.4]} /></mesh>
      <mesh material={roofM} position={[0, 18.2, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[3.9, 4.4, 4]} /></mesh>
      <mesh material={face} position={[0, 13.4, 2.24]}><circleGeometry args={[1.55, 32]} /></mesh>
      <mesh position={[0, 20.8, 0]} castShadow><sphereGeometry args={[0.35, 10, 8]} /></mesh>
    </group>
  );
};

const flashAt = (t: number): V3 | null => {
  const n = shotNo(t);
  const on = (a: number, b: number) => t >= a && t <= b && (t * 2.2) % 1 < 0.35;
  if (n === 5 && on(T.fires - 0.2, T.fires + 1.8)) return [-1.05, 1.42, -4.45];
  if (n === 7 && on(T.again - 0.3, T.again + 1.4)) return [-3.35, 1.42, -1.15];
  return null;
};
const Flash: React.FC<{ t: number }> = ({ t }) => {
  const f = flashAt(t);
  if (!f) return null;
  const m = new THREE.MeshBasicMaterial({ color: '#FFD27A', toneMapped: false });
  return (
    <group position={f}>
      <mesh material={m}><sphereGeometry args={[0.16, 10, 8]} /></mesh>
      <mesh material={m} rotation={[0, 0, 0.6]}><boxGeometry args={[0.85, 0.13, 0.02]} /></mesh>
      <mesh material={m} rotation={[0, 0, -0.5]}><boxGeometry args={[0.13, 0.7, 0.02]} /></mesh>
    </group>
  );
};
const Car: React.FC<{ t: number }> = () => {
  const body = useMemo(() => new THREE.MeshStandardMaterial({ color: '#232830', roughness: 0.3, metalness: 0.35 }), []);
  const glass = useMemo(() => new THREE.MeshStandardMaterial({ color: '#101820', roughness: 0.15, metalness: 0.4 }), []);
  const tyre = useMemo(() => new THREE.MeshStandardMaterial({ color: '#141416', roughness: 0.9 }), []);
  return (
    <group position={[-6.9, 0, 0.6]} rotation={[0, 0.1, 0]}>
      <mesh material={body} position={[0, 0.85, 0]} castShadow><boxGeometry args={[4.6, 1.0, 1.9]} /></mesh>
      <mesh material={glass} position={[-0.35, 1.62, 0]} castShadow><boxGeometry args={[2.7, 0.75, 1.75]} /></mesh>
      {[[-1.55, 0.88], [1.55, 0.88], [-1.55, -0.88], [1.55, -0.88]].map(([wx, wz], i) => (
        <mesh key={i} material={tyre} position={[wx, 0.4, wz]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.4, 0.4, 0.26, 14]} /></mesh>
      ))}
    </group>
  );
};

// lit windows glow in the evening shots (plain emissive panes in front of the house fronts)
const LitWindows: React.FC<{ t: number }> = ({ t }) => {
  if (todOf(shotNo(t)) !== 'night') return null;
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: '#FFD98A', emissive: '#FFB84D', emissiveIntensity: 0.85, roughness: 0.5 }), []);
  const panes: [number, number][] = [];
  for (const hx of [-22, -13, -4, 5, 14, 23]) for (const dx of [-1.9, 0, 1.9]) for (const y of [1.9, 4.1]) panes.push([hx + dx, y]);
  return (
    <group>
      {panes.map(([x, y], i) => (
        <mesh key={i} material={m} position={[x, y, -12.44]}><planeGeometry args={[0.62, 0.95]} /></mesh>
      ))}
    </group>
  );
};

const HOUSES: { p: V3; w: number; d: number; h: number }[] = [
  { p: [-22, 0, -15], w: 7.5, d: 5, h: 5.2 },
  { p: [-13, 0, -15], w: 7, d: 5, h: 6.2 },
  { p: [-4, 0, -15], w: 8, d: 5, h: 5.6 },   // the bakery
  { p: [5, 0, -15], w: 7, d: 5, h: 6.6 },
  { p: [14, 0, -15], w: 7.5, d: 5, h: 5.4 },
  { p: [23, 0, -15], w: 7, d: 5, h: 6.0 },
];

export const fxLights = (t: number): { pos: V3; col: string; i: number }[] => {
  const lamps = LAMP_XS.map((x) => ({ pos: [x, 4.15, -2.6] as V3, col: '#FFCF8A', i: 7 }));
  const f = flashAt(t);
  return f ? [{ pos: f, col: '#FFB84D', i: 60 }, ...lamps] : lamps;
};

export const World: React.FC<{ t: number; cam: V3; actors: Actor[] }> = ({ t, cam }) => {
  const sign = useMemo(() => new THREE.MeshStandardMaterial({ map: signTex(), roughness: 0.8 }), []);
  const dusk = todOf(shotNo(t)) === 'night';
  const dawn = todOf(shotNo(t)) === 'dawn';
  return (
    <group>
      <Sky t={t} cam={cam} />
      <Ground />
      {HOUSES.map((h, i) => <House key={i} p={h.p} yaw={0} w={h.w} d={h.d} h={h.h} porch />)}
      <ClockTower />
      <Tree p={[-18, 0, -8]} s={1.15} />
      <Tree p={[-9.5, 0, -7.4]} />
      <Tree p={[9.5, 0, -7.6]} s={1.1} />
      <Tree p={[18.5, 0, -8.2]} s={0.9} />
      {LAMP_XS.map((x) => <Lamp key={x} x={x} lit={dusk || dawn} />)}
      <LitWindows t={t} />
      <Car t={t} />
      <Flash t={t} />
    </group>
  );
};

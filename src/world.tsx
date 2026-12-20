// The set: one place (a barrier-island cape at late morning), dressed in five layers: at the lens (the dory, the buoy), the
// subject (the sailor, the towers), the middle (dunes, sea oats, the keepers' houses, the fence), the far (the maritime
// forest, the sea to the horizon) and the sky (clouds and the sun). Everything is a function of t.
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { V3, T, palette, sunDir, shotNo, swell, groundY, TOWER_A, TOWER_B, PLAIN_Y, LENS, rnd, prog, smooth, ballAt, Ball, Flight } from './cues';
import { Actor } from './cast';
import { skyMaterial, makeGrass, rng, fbm2 } from './nature';
import { Tower, House, Fence } from './lighthouse';
import { ct, glowTex } from './tex2';
import { tm, canvasTex } from './tex3';

// ---------------------------------------------------------------- textures
const sandTex = () => ct('sand', 1024, 1024, (g, r) => {
  g.fillStyle = '#D8C49A'; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 60; i++) { const x = r() * 1024, y = r() * 1024, rr = 60 + r() * 200; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, r() < 0.5 ? 'rgba(150,120,80,0.18)' : 'rgba(255,245,220,0.2)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  for (let y = 0; y < 1024; y += 9) { g.strokeStyle = 'rgba(120,96,60,0.12)'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= 1024; x += 16) g.lineTo(x, y + Math.sin(x * 0.03 + y) * 3); g.stroke(); }   // wind ripples
  for (let i = 0; i < 40000; i++) { g.fillStyle = ['rgba(90,70,50,0.35)', 'rgba(255,250,235,0.45)', 'rgba(160,130,90,0.3)', 'rgba(60,60,70,0.25)'][i % 4]; g.fillRect(r() * 1024, r() * 1024, 1 + r() * 2, 1 + r() * 2); }
  for (let i = 0; i < 160; i++) { g.fillStyle = r() < 0.5 ? 'rgba(250,245,235,0.8)' : 'rgba(120,100,80,0.6)'; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 3 + r() * 5, 2 + r() * 3, r() * 3, 0, 7); g.fill(); }   // shell bits
}, { repeat: [1, 1] });
// ripples on the water: a tiling normal map, drawn from summed sines so it tiles
const rippleNormal = () => ct('rippleN', 512, 512, (g) => {
  const im = g.createImageData(512, 512), H = (x: number, y: number) => {
    const u = (x / 512) * Math.PI * 2, v = (y / 512) * Math.PI * 2;
    return Math.sin(u * 3 + v * 2) * 0.5 + Math.sin(u * 7 - v * 5 + 1) * 0.3 + Math.sin(u * 13 + v * 11 + 2) * 0.18 + Math.sin(-u * 17 + v * 19 + 4) * 0.1 + Math.sin(u * 29 + v * 23) * 0.06;
  };
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * 6, dy = (H(x, y + 1) - H(x, y - 1)) * 6, l = Math.hypot(dx, dy, 1), i = (y * 512 + x) * 4;
    im.data[i] = (-dx / l * 0.5 + 0.5) * 255; im.data[i + 1] = (-dy / l * 0.5 + 0.5) * 255; im.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
}, { srgb: false, repeat: [1, 1] });
const foamTex = () => ct('foam', 1024, 128, (g, r) => {
  g.clearRect(0, 0, 1024, 128);
  for (let i = 0; i < 2600; i++) { const x = r() * 1024, y = 64 + (r() - 0.5) * 70 * r(); g.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.5})`; g.beginPath(); g.ellipse(x, y, 2 + r() * 9, 1 + r() * 3, 0, 0, 7); g.fill(); }
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.globalCompositeOperation = 'destination-in'; g.fillStyle = gr; g.fillRect(0, 0, 1024, 128); g.globalCompositeOperation = 'source-over';
}, { repeat: [1, 1] });
const gullTex = (f: number) => ct('gull' + f, 128, 64, (g) => {
  g.strokeStyle = '#3A3236'; g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
  if (f === 0) { g.moveTo(8, 20); g.quadraticCurveTo(36, 8, 64, 34); g.quadraticCurveTo(92, 8, 120, 20); } else { g.moveTo(10, 44); g.quadraticCurveTo(36, 30, 64, 34); g.quadraticCurveTo(92, 30, 118, 44); }
  g.stroke(); g.fillStyle = '#F4F2EE'; g.beginPath(); g.ellipse(64, 34, 9, 5, 0, 0, 7); g.fill();
});
const buoyTex = () => ct('buoy', 512, 256, (g) => {
  g.fillStyle = '#C8302A'; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 70; i++) { g.fillStyle = 'rgba(120,60,40,0.25)'; g.fillRect(Math.sin(i * 7.1) * 256 + 256, 160 + Math.cos(i) * 60, 2, 30 + (i % 5) * 10); }
  g.fillStyle = '#FFFFFF'; g.font = '900 120px "Open Sans"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('2', 128, 120); g.fillText('2', 384, 120);
  const gr = g.createLinearGradient(0, 200, 0, 256); gr.addColorStop(0, 'rgba(40,60,30,0)'); gr.addColorStop(1, 'rgba(40,60,30,0.7)'); g.fillStyle = gr; g.fillRect(0, 200, 512, 56);
});

// ---------------------------------------------------------------- sky
const Sky: React.FC<{ t: number; cam: V3 }> = ({ t, cam }) => {
  const pal = palette(t), sd = sunDir(t);
  const key = pal.zen + pal.hor + sd.map((v) => v.toFixed(2)).join();
  const mat = useMemo(() => skyMaterial({ zen: pal.zen, hor: pal.hor, sun: sd, sunCol: pal.sun, cover: pal.cover, belly: pal.belly, base: 1.1, thick: 1.0, scale: 0.9, off: [3.1, 1.7] }), [key]);
  (mat.uniforms.uOff.value as THREE.Vector2).set(3.1 + t * 0.004, 1.7);
  return <mesh position={cam} material={mat} renderOrder={-10} frustumCulled={false}><sphereGeometry args={[2500, 32, 16]} /></mesh>;
};
const SunGlow: React.FC<{ t: number; cam: V3 }> = ({ t, cam }) => {
  const pal = palette(t), d = new THREE.Vector3(...sunDir(t)).multiplyScalar(1800);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ map: glowTex(), color: '#FFF4DC', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }), []);
  mat.opacity = shotNo(t) === 4 ? 0.75 : 0.6;
  const p: V3 = [cam[0] + d.x, cam[1] + d.y, cam[2] + d.z];
  return <mesh position={p} material={mat} renderOrder={-6} onUpdate={(m) => m.lookAt(...cam)}><planeGeometry args={[pal.elev < 0.4 ? 240 : 300, pal.elev < 0.4 ? 240 : 300]} /></mesh>;
};

// ---------------------------------------------------------------- the sea: a swell patch that follows the camera, ripples on top
const SEA_VS = `#include <common>
uniform float uT; uniform vec2 uC; varying float vFar;
float sw(vec2 p, float t){ return 0.06 * sin(0.35 * p.x + 0.9 * t) + 0.05 * sin(0.27 * p.y - 0.7 * t + 1.0) + 0.03 * sin(0.5 * (p.x + p.y) + 1.3 * t); }`;
const Sea: React.FC<{ t: number; cam: V3 }> = ({ t, cam }) => {
  const pal = palette(t);
  const M = useMemo(() => {
    const n = rippleNormal().clone(); n.wrapS = n.wrapT = THREE.RepeatWrapping; n.repeat.set(46, 46); n.needsUpdate = true;
    const n2 = rippleNormal().clone(); n2.wrapS = n2.wrapT = THREE.RepeatWrapping; n2.repeat.set(23, 23); n2.needsUpdate = true;
    const m = new THREE.MeshStandardMaterial({ color: pal.sea, roughness: 0.22, metalness: 0.0, normalMap: n, normalScale: new THREE.Vector2(0.3, 0.3) });
    m.name = 'sea';
    const U = { uT: { value: 0 }, uC: { value: new THREE.Vector2() }, uSky: { value: new THREE.Color(pal.hor) }, uFar: { value: new THREE.Color(pal.seaFar) }, uN2: { value: n2 }, uO2: { value: new THREE.Vector2() } };
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', SEA_VS)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec2 wp = position.xz + uC; float fade = 1.0 - smoothstep(90.0, 160.0, length(position.xz));
          transformed.y += sw(wp, uT) * fade; vFar = smoothstep(40.0, 260.0, length(position.xz));`)
        .replace('#include <beginnormal_vertex>', `vec2 wq = position.xz + uC; float e = 0.5;
          float hx = sw(wq + vec2(e, 0.0), uT) - sw(wq - vec2(e, 0.0), uT), hz = sw(wq + vec2(0.0, e), uT) - sw(wq - vec2(0.0, e), uT);
          vec3 objectNormal = normalize(vec3(-hx / (2.0 * e), 1.0, -hz / (2.0 * e)));`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSky, uFar; uniform sampler2D uN2; uniform vec2 uO2; varying float vFar;')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec2 q = mat2(0.799, -0.602, 0.602, 0.799) * vNormalMapUv * 0.41 + uO2; vec3 n2 = texture2D(uN2, q).xyz * 2.0 - 1.0; vec2 q3 = mat2(0.34, 0.94, -0.94, 0.34) * vNormalMapUv * 2.3 - uO2 * 3.0; vec3 n3 = texture2D(uN2, q3).xyz * 2.0 - 1.0; normal = normalize(normal + vec3(n2.xy * 0.22 + n3.xy * 0.12, 0.0)); }`)
        .replace('#include <opaque_fragment>', `
          float fr = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 5.0);
          outgoingLight = mix(outgoingLight, uSky * 0.9, clamp(0.04 + fr * 0.7, 0.0, 0.6));
          outgoingLight = mix(outgoingLight, uFar, vFar * 0.55);
          #include <opaque_fragment>`);
    };
    return { m, U, n };
  }, [pal.sea]);
  // the patch is centred under the camera, snapped to the ripple tile so the texture never swims
  const cx = Math.round(cam[0] / 8) * 8, cz = Math.round(cam[2] / 8) * 8;
  M.U.uT.value = t; M.U.uC.value.set(cx, cz); (M.U.uSky.value as THREE.Color).set(pal.hor); (M.U.uFar.value as THREE.Color).set(pal.seaFar);
  M.n.offset.set(t * 0.004 + ((cx / 400) * 46) % 1, t * 0.006 + ((-cz / 400) * 46) % 1); M.U.uO2.value.set(-t * 0.01, t * 0.007);
  const geo = useMemo(() => { const g = new THREE.PlaneGeometry(400, 400, 260, 260); g.rotateX(-Math.PI / 2); return g; }, []);
  return (
    <group>
      <mesh geometry={geo} material={M.m} position={[cx, 0, cz]} receiveShadow />
      <mesh material={M.m} position={[cx, -0.02, cz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><ringGeometry args={[195, 6000, 64, 1]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- the cape: beach, dunes, the plain, the forest behind
const Land: React.FC = () => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(700, 300, 350, 150); g.rotateX(-Math.PI / 2); g.translate(0, 0, -195);
    const p = g.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = groundY(x, z); p.setY(i, y);
      const wet = 1 - Math.min(1, Math.max(0, (y + 0.1) / 0.6));              // the dark wet band at the waterline
      const green = Math.min(1, Math.max(0, (-z - 64) / 10)) * (0.35 + 0.35 * fbm2(x * 0.05, z * 0.05));   // turf behind the dunes
      const forest = Math.min(1, Math.max(0, (-z - 145) / 25));
      c.setRGB(1, 1, 1).lerp(new THREE.Color('#8A7A60'), wet * 0.55).lerp(new THREE.Color('#9AA46A'), green * 0.6).lerp(new THREE.Color('#3E5232'), forest * 0.85);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
  }, []);
  const mat = useMemo(() => { const tx = sandTex().clone(); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(110, 47); tx.needsUpdate = true; const m = new THREE.MeshStandardMaterial({ map: tx, bumpMap: tx, bumpScale: 2.2, vertexColors: true, roughness: 0.95 }); m.name = 'sand'; return m; }, []);
  return <mesh geometry={geo} material={mat} receiveShadow />;
};
// sea oats and beach grass on the dunes, thinner turf on the plain (keeps clear of the tower pads, the houses and paths)
const DuneGrass: React.FC = () => {
  const im = useMemo(() => {
    const keep = (x: number, z: number) => Math.hypot(x - TOWER_A[0], z - TOWER_A[2]) > 9 && Math.hypot(x - TOWER_B[0], z - TOWER_B[2]) > 9 && !(x > 24 && x < 46 && z < -88 && z > -112);
    const m = makeGrass({ n: 26000, seed: 7, tuft: [6, 0.35], yAt: groundY, h: [0.35, 1.0], w: [0.02, 0.045], hue: [0.13, 0.2], sat: [0.35, 0.6], lig: [0.42, 0.62], dry: 0.35, bend: 0.5, shadow: true,
      place: (r) => { const x = (r() - 0.5) * 180, z = -60 - r() * 70; const onDune = Math.exp(-(((z + 68) / 5) ** 2)); if (r() > 0.25 + onDune * 0.75) return null; return keep(x, z) ? [x, z] : null; },
      hScale: (x, z) => 0.6 + 0.6 * Math.exp(-(((z + 68) / 5) ** 2)) });
    m.name = 'seaOats'; return m;
  }, []);
  return <primitive object={im} />;
};
// shrubs (wax myrtle, yaupon) behind the dunes and the forest on the ridge: lumpy instanced masses
const Shrubs: React.FC = () => {
  const im = useMemo(() => {
    const geo = new THREE.IcosahedronGeometry(1, 3); const p = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)); const k = 0.8 + 0.35 * fbm2(v.x * 2.2 + v.z, v.y * 2.2 - v.z); p.setXYZ(i, v.x * k, Math.max(-0.3, v.y) * k * 0.75, v.z * k); }
    geo.computeVertexNormals();
    const leaf = canvasTex('shrubleaf', '#4E6A38');
    const m = new THREE.MeshStandardMaterial({ map: leaf, bumpMap: leaf, bumpScale: 4, roughness: 0.9, vertexColors: false }); m.name = 'shrub';
    const r = rng(11), list: [number, number, number][] = [];
    for (let i = 0; i < 900; i++) {
      const forest = i > 260; const x = (r() - 0.5) * (forest ? 600 : 160), z = forest ? -150 - r() * 120 : -78 - r() * 60;
      if (!forest && (Math.hypot(x - TOWER_A[0], z - TOWER_A[2]) < 12 || Math.hypot(x - TOWER_B[0], z - TOWER_B[2]) < 12 || (x > 22 && x < 48 && z < -86 && z > -114) || (x > -36 && x < -18 && z < -80 && z > -98))) continue;
      list.push([x, z, forest ? 3 + r() * 4 : 0.7 + r() * 1.3]);
    }
    const mesh = new THREE.InstancedMesh(geo, m, list.length), o = new THREE.Object3D(), c = new THREE.Color();
    list.forEach(([x, z, s], i) => { o.position.set(x, groundY(x, z) - 0.2 * s, z); o.rotation.set(0, rnd(i) * 6, 0); o.scale.set(s * (1 + rnd(i + 3) * 0.6), s, s * (1 + rnd(i + 5) * 0.4)); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); c.setHSL(0.24 + rnd(i * 7) * 0.06, 0.35 + rnd(i) * 0.2, 0.3 + rnd(i * 3) * 0.12); mesh.setColorAt(i, c); });
    mesh.castShadow = true; mesh.receiveShadow = true; return mesh;
  }, []);
  return <primitive object={im} />;
};
// the surf line: two bands of foam sliding up and back on the beach
const Surf: React.FC<{ t: number }> = ({ t }) => {
  const mats = useMemo(() => [0, 1].map(() => { const tx = foamTex().clone(); tx.wrapS = THREE.RepeatWrapping; tx.repeat.set(30, 1); tx.needsUpdate = true; return new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, color: '#FFFFFF', opacity: 0.85 }); }), []);
  return (
    <group>
      {[0, 1].map((k) => {
        const ph = t * 0.45 + k * 0.5, u = ph % 1, z = -52.5 - 2.6 * Math.sin(u * Math.PI);
        mats[k].opacity = 0.75 * Math.sin(u * Math.PI) + 0.1; mats[k].map!.offset.x = k * 0.37 + t * 0.003;
        return <mesh key={k} material={mats[k]} position={[0, Math.max(0.03, groundY(0, z) + 0.03), z]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}><planeGeometry args={[600, 3.2]} /></mesh>;
      })}
    </group>
  );
};
// a red nun buoy, number 2, riding the swell, with its weed line
const Buoy: React.FC<{ t: number; p: [number, number] }> = ({ t, p }) => {
  const y = swell(p[0], p[1], t), m = tm('buoy', buoyTex(), { rough: 0.55 });
  const tilt = 0.05 * Math.sin(t * 1.1 + 2);
  return (
    <group position={[p[0], y, p[1]]} rotation={[tilt, 0, tilt * 0.6]}>
      <mesh material={m} position={[0, 0.55, 0]} castShadow><cylinderGeometry args={[0.42, 0.48, 1.3, 24]} /></mesh>
      <mesh material={m} position={[0, 1.55, 0]} castShadow><coneGeometry args={[0.42, 0.75, 24]} /></mesh>
      <mesh material={tm('buoyRing', null, { color: '#2A2A2E', rough: 0.5, metal: 0.5 })} position={[0, 1.98, 0]}><torusGeometry args={[0.08, 0.02, 6, 12]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- impacts that actually happen
const rockBox = (w: number, h: number, d: number, seed: number) => {
  const g = new THREE.BoxGeometry(w, h, d, 3, 6, 2), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) < -h / 2 + 0.05) continue; // planted base row stays put
    p.setX(i, p.getX(i) + (rnd(i * 3.7 + seed) - 0.5) * 0.3);
    p.setZ(i, p.getZ(i) + (rnd(i * 5.1 + seed) - 0.5) * 0.28);
    p.setY(i, p.getY(i) + (rnd(i * 7.9 + seed) - 0.5) * 0.2);
  }
  g.computeVertexNormals(); return g;
};
// the cliff behind-left of the ring: two slabs hinged at their outer bases. On "splits." they topple
// outward and slide apart, opening a glowing fissure; debris falls from the seam. Before that, a dark seam line.
const CLIFF_X = -3.5, CLIFF_Z = -81;
const Cliff: React.FC<{ t: number }> = ({ t }) => {
  const u = smooth(prog(t, T.split, T.split + 0.85));
  const baseY = groundY(CLIFF_X, CLIFF_Z);
  const geo = useMemo(() => rockBox(2.7, 6.2, 2.3, 1), []);
  const topGeo = useMemo(() => rockBox(1.5, 1.1, 1.9, 7), []);
  const rockMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#8A7660', roughness: 0.95, flatShading: true, emissive: '#2A1D12', emissiveIntensity: 0.35 }), []);
  const seamMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#120D09', transparent: true }), []);
  const glowMat = useMemo(() => { const m = new THREE.MeshBasicMaterial({ map: glowTex(), color: '#FF8A3A', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); m.color.multiplyScalar(1.8); return m; }, []);
  const coreMat = useMemo(() => { const m = new THREE.MeshBasicMaterial({ color: '#FFB066', transparent: true, opacity: 0, toneMapped: false }); m.color.multiplyScalar(1.7); return m; }, []);
  const wide = [1, 5, 6, 11, 12].includes(shotNo(t)); // soft fissure glow only in wide shots; close-ups keep just the light spill
  seamMat.opacity = (1 - u) * 0.95; glowMat.opacity = (wide ? 0.8 : 0) * u; coreMat.opacity = (wide ? 0.85 : 0) * u;
  return (
    <group>
      <group position={[-6.2 - 0.55 * u, baseY - 0.15 * u, CLIFF_Z]} rotation={[0, 0, 0.22 * u]}>
        <mesh geometry={geo} material={rockMat} position={[1.35, 3.1, 0]} castShadow receiveShadow />
        <mesh geometry={topGeo} material={rockMat} position={[1.1, 6.55, 0.15]} rotation={[0.1, 0.4, 0.06]} castShadow />
      </group>
      <group position={[-0.8 + 0.55 * u, baseY - 0.15 * u, CLIFF_Z]} rotation={[0, 0, -0.22 * u]}>
        <mesh geometry={geo} material={rockMat} position={[-1.35, 3.1, 0]} castShadow receiveShadow />
        <mesh geometry={topGeo} material={rockMat} position={[-1.05, 6.5, -0.1]} rotation={[-0.08, -0.3, -0.05]} castShadow />
      </group>
      {u < 0.98 && <mesh material={seamMat} position={[CLIFF_X, baseY + 3.05, CLIFF_Z + 1.17]}><planeGeometry args={[0.14, 6.1]} /></mesh>}
      {wide && u > 0.02 && <mesh material={glowMat} position={[CLIFF_X, baseY + 2.7, CLIFF_Z + 0.45]} scale={[0.4 + 3.1 * u, 5.4, 1]} renderOrder={2}><planeGeometry args={[1, 1]} /></mesh>}
      {wide && u > 0.02 && <mesh material={coreMat} position={[CLIFF_X, baseY + 2.8, CLIFF_Z + 0.58]} scale={[0.3 + 1.7 * u, 1, 1]}><planeGeometry args={[1, 5.6]} /></mesh>}
    </group>
  );
};
// a jagged crack star that grows across the ground from an impact point and stays
const CrackStar: React.FC<{ t: number; x: number; z: number; t0: number; maxR: number; arms?: number; stretch?: number; rot?: number }> = ({ t, x, z, t0, maxR, arms = 7, stretch = 1, rot = 0 }) => {
  const g = smooth(prog(t, t0, t0 + 0.55));
  const segs = useMemo(() => {
    const out: { dx: number; dz: number; len: number; yaw: number }[] = [];
    for (let i = 0; i < arms; i++) {
      const a = (i / arms) * Math.PI * 2 + (rnd(i * 3.1 + maxR) - 0.5) * 0.8;
      const l1 = maxR * (0.5 + rnd(i * 5.3 + maxR) * 0.55), dx = Math.cos(a), dz = Math.sin(a);
      out.push({ dx: dx * l1 * 0.5, dz: dz * l1 * 0.5, len: l1, yaw: -a });
      const a2 = a + (rnd(i * 7.7 + maxR) - 0.5) * 1.1, l2 = maxR * (0.3 + rnd(i * 9.2 + maxR) * 0.4);
      out.push({ dx: dx * l1 + Math.cos(a2) * l2 * 0.5, dz: dz * l1 + Math.sin(a2) * l2 * 0.5, len: l2, yaw: -a2 });
    }
    return out;
  }, [arms, maxR]);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#17100B' }), []);
  if (g <= 0.02) return null;
  return (
    <group position={[x, groundY(x, z) + 0.07, z]} rotation={[0, rot, 0]} scale={[g, 1, g * stretch]}>
      {segs.map((s, i) => <mesh key={i} material={mat} position={[s.dx, 0, s.dz]} rotation={[0, s.yaw, 0]}><boxGeometry args={[s.len, 0.03, 0.11]} /></mesh>)}
    </group>
  );
};
// dust puffs kicked up by an impact: drift out and up, swell, fade
const DustBurst: React.FC<{ t: number; x: number; z: number; t0: number; n?: number; spread?: number; up?: number; life?: number; size?: number }> = ({ t, x, z, t0, n = 12, spread = 3, up = 2, life = 1.4, size = 2.2 }) => {
  const sprites = useMemo(() => Array.from({ length: n }, () => {
    const m = new THREE.SpriteMaterial({ map: glowTex(), color: '#C8A678', transparent: true, opacity: 0, depthWrite: false });
    return new THREE.Sprite(m);
  }), [n]);
  const y0 = groundY(x, z) + 0.35;
  sprites.forEach((s, i) => {
    const age = t - t0 - rnd(i * 7.3 + x) * 0.15, m = s.material as THREE.SpriteMaterial;
    if (age < 0 || age > life) { m.opacity = 0; s.position.set(x, y0, z); s.scale.set(0.01, 0.01, 1); return; }
    const u = age / life, a = rnd(i * 3.3 + z) * Math.PI * 2, dist = spread * (0.25 + 0.75 * rnd(i * 5.1 + x)) * (1 - Math.exp(-3 * u));
    s.position.set(x + Math.cos(a) * dist, y0 + up * (1 - Math.exp(-2.2 * u)) + 0.35 * Math.sin(u * Math.PI), z + Math.sin(a) * dist * 0.8);
    const sc = size * (0.5 + 1.9 * u); s.scale.set(sc, sc, 1);
    m.opacity = 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.12)) * (1 - u * 0.35);
  });
  return <group>{sprites.map((s, i) => <primitive key={i} object={s} />)}</group>;
};
// an expanding shock ring on the ground after an impact
const ShockRing: React.FC<{ t: number; x: number; z: number; t0: number; maxR: number; dur: number }> = ({ t, x, z, t0, maxR, dur }) => {
  const u = prog(t, t0, t0 + dur);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#FFC978', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), []);
  if (u <= 0 || u >= 1) return null;
  mat.opacity = (1 - u) * 0.7;
  return <mesh material={mat} position={[x, groundY(x, z) + 0.1, z]} rotation={[-Math.PI / 2, 0, 0]} scale={[maxR * u, maxR * u, 1]} renderOrder={3}><ringGeometry args={[0.88, 1, 48]} /></mesh>;
};
// loose rocks with ballistic lives: cliff debris shaken out of the seam at the split, chips blown off the
// stone under Milo's boots at the crack
const Debris: React.FC<{ t: number }> = ({ t }) => {
  const rockM = useMemo(() => new THREE.MeshStandardMaterial({ color: '#8A7A66', roughness: 0.95 }), []);
  const cliffRocks = useMemo<Ball[]>(() => Array.from({ length: 10 }, (_, i) => ({
    x: CLIFF_X + (rnd(i * 3.3) - 0.5) * 1.1, z: CLIFF_Z + (rnd(i * 4.7) - 0.5) * 1.5,
    y0: groundY(CLIFF_X, CLIFF_Z) + 1 + rnd(i * 6.1) * 4.4, s: 0.25 + rnd(i * 8.3) * 0.45, ry: rnd(i * 9.9) * 3,
    spin: 3 + rnd(i * 11.1) * 4,
    flights: [{ t0: T.split + 0.08 + i * 0.045, vx: (i % 2 ? 1 : -1) * (0.8 + rnd(i * 5.7) * 1.6), vy: 0.4 + rnd(i * 7.3) * 1.8, vz: 1.1 + rnd(i * 9.1) * 2.0 }],
  })), []);
  const chips = useMemo<Ball[]>(() => Array.from({ length: 8 }, (_, i) => {
    const a = rnd(i * 4.3) * Math.PI * 2, sp = 0.5 + rnd(i * 6.7) * 1.3;
    return { x: Math.cos(a) * 0.4, z: -68 + Math.sin(a) * 0.35, s: 0.12 + rnd(i * 8.9) * 0.18, ry: rnd(i * 3.9) * 3, spin: 6 + rnd(i * 7.1) * 6,
      flights: [{ t0: T.one + 0.9, vx: Math.cos(a) * sp, vy: 1.8 + rnd(i * 5.5) * 2.0, vz: Math.sin(a) * sp }] };
  }), []);
  return (
    <group>
      {t > T.split && cliffRocks.map((b, i) => { const { p, ang } = ballAt(b, t); return <mesh key={'c' + i} material={rockM} position={p} rotation={[ang, b.ry, ang * 0.6]} castShadow receiveShadow><boxGeometry args={[b.s, b.s * 0.75, b.s * 0.85]} /></mesh>; })}
      {t > T.one && chips.map((b, i) => { const { p, ang } = ballAt(b, t); return <mesh key={'b' + i} material={rockM} position={p} rotation={[ang, b.ry, ang * 0.6]} castShadow><boxGeometry args={[b.s, b.s * 0.7, b.s * 0.85]} /></mesh>; })}
    </group>
  );
};

// --- the glowing circle and its cracked rocks ---
const CircleMark: React.FC<{ t: number }> = ({ t }) => {
  const n = shotNo(t);
  const y = groundY(0, -68);
  const pulse = 1 + 0.03 * Math.sin(t * 3.1);
  const ringM = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false }), []);
  ringM.color.set(n >= 9 ? '#FFF4C8' : '#FFE8A0').multiplyScalar(3.4);
  const poolM = useMemo(() => new THREE.MeshBasicMaterial({ map: glowTex(), color: '#FFA63A', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), []);
  const craterU = n >= 10 ? smooth(prog(t, T.one + 0.55, T.one + 1.15)) : 0; // the scorched stone spreads as it cracks, no pop-in
  // ring rocks with real ballistic lives: a hop at the stamp shock, a full leap at "Rocks leap."
  // (landing scattered), and another burst when the crater booms. They stay where they land.
  const rocks = useMemo<Ball[]>(() => Array.from({ length: 18 }, (_, i) => {
    const a = rnd(i * 7.3) * Math.PI * 2, r = 2.6 + rnd(i * 3.1) * 4.5;
    const ox = Math.cos(a), oz = Math.sin(a) * 0.8;
    const flights: Flight[] = [];
    if (i % 3 === 0) flights.push({ t0: T.stamp + 0.03, vx: ox * 0.7, vy: 2.0 + rnd(i * 4.9) * 1.6, vz: oz * 0.7 });
    const spL = 0.8 + rnd(i * 2.9) * 2.2;
    flights.push({ t0: T.rocks + (i % 9) * 0.05, vx: ox * spL, vy: 4.2 + rnd(i * 3.7) * 3.8, vz: oz * spL });
    if (i % 2 === 0) { const spB = 1.5 + rnd(i * 6.3) * 2.5; flights.push({ t0: T.booms + 0.05, vx: ox * spB, vy: 5 + rnd(i * 6.1) * 3.5, vz: oz * spB }); }
    return { x: ox * r, z: -68 + oz * r, s: 0.35 + rnd(i * 5.7) * 0.8, ry: rnd(i * 9.3) * 3, spin: (2.5 + rnd(i * 13.7) * 4) * (i % 2 ? 1 : -1), flights };
  }), []);
  const rockM = useMemo(() => new THREE.MeshStandardMaterial({ color: '#8A7A66', roughness: 0.95 }), []);
  const craterM = useMemo(() => new THREE.MeshStandardMaterial({ color: '#241B14', roughness: 1 }), []);
  return (
    <group>
      {craterU > 0.02 && (
        <mesh material={craterM} position={[0, y + 0.03, -68]} rotation={[-Math.PI / 2, 0, 0]} scale={[craterU, craterU, 1]} receiveShadow>
          <circleGeometry args={[2.5, 28]} />
        </mesh>
      )}
      <mesh position={[0, y + 0.05, -68]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
        <planeGeometry args={[10, 10]} />
        <primitive object={poolM} attach="material" />
      </mesh>
      <mesh position={[0, y + 0.09, -68]} rotation={[Math.PI / 2, 0, 0]} scale={pulse}>
        <torusGeometry args={[1.55, 0.055, 8, 48]} />
        <primitive object={ringM} attach="material" />
      </mesh>
      {n >= 5 && rocks.map((b, i) => {
        const { p, ang } = ballAt(b, t);
        return (
          <mesh key={i} material={rockM} position={p} rotation={[ang, b.ry, ang * 0.6]} castShadow receiveShadow>
            <boxGeometry args={[b.s, b.s * 0.7, b.s * 0.85]} />
          </mesh>
        );
      })}
    </group>
  );
};

const Gulls: React.FC<{ t: number; cam: V3; list: [number, number, number, number][] }> = ({ t, cam, list }) => (
  <group>
    {list.map(([x, y, z, ph], i) => {
      const px = x + t * (2.4 + rnd(i) * 0.8) * (i % 2 ? -1 : 1), py = y + 0.6 * Math.sin(t * 0.8 + ph), f = Math.floor(t * 6 + ph * 3) % 2;
      return <mesh key={i} position={[px, py, z]} rotation={[0, Math.atan2(cam[0] - px, cam[2] - z), 0.15 * Math.sin(t + ph)]}><planeGeometry args={[1.0, 0.5]} /><meshBasicMaterial map={gullTex(f)} transparent alphaTest={0.1} side={THREE.DoubleSide} /></mesh>;
    })}
  </group>
);

// dusk stars: small points on the upper sky dome, following the camera
const Stars: React.FC<{ cam: V3 }> = ({ cam }) => {
  const geo = useMemo(() => {
    const r = rng(41), n = 260, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const az = r() * Math.PI * 2, el = 0.06 + r() * 0.95, rr = 1800;
      pos[i * 3] = Math.cos(az) * Math.cos(el) * rr; pos[i * 3 + 1] = Math.sin(el) * rr; pos[i * 3 + 2] = Math.sin(az) * Math.cos(el) * rr;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); return g;
  }, []);
  const mat = useMemo(() => new THREE.PointsMaterial({ color: '#FFF1D0', size: 2.4, sizeAttenuation: false, transparent: true, opacity: 0.9, depthWrite: false, fog: false, toneMapped: false }), []);
  return <points geometry={geo} material={mat} position={[cam[0], 0, cam[2]]} renderOrder={-8} frustumCulled={false} />;
};

// the practical lights (pos, colour, intensity): the glowing circle on the ground in every shot, plus the lantern in S3
export const fxLights = (t: number): { pos: V3; col: string; i: number }[] => {
  const y = groundY(0, -68);
  const pulse = 0.86 + 0.14 * Math.sin(t * 3.1);
  const ls: { pos: V3; col: string; i: number }[] = [{ pos: [0, y + 0.35, -66.7], col: '#FFB04E', i: 15 * pulse }];
  if (shotNo(t) === 3) ls.push({ pos: LENS, col: '#FFCF8A', i: 6 });
  const su = smooth(prog(t, T.split, T.split + 0.85)); // ember glow spilling from the split cliff
  if (su > 0.01) ls.push({ pos: [CLIFF_X, groundY(CLIFF_X, CLIFF_Z) + 3.2, CLIFF_Z + 1.4], col: '#FF8A3A', i: 30 * su });
  const bf = t > T.booms ? Math.exp(-(t - T.booms) * 5) : 0; // crater flash on the boom
  if (bf > 0.02) ls.push({ pos: [0, y + 1.2, -68], col: '#FFD9A0', i: 34 * bf });
  return ls;
};

export const World: React.FC<{ t: number; cam: V3; actors: Actor[] }> = ({ t, cam, actors }) => {
  const n = shotNo(t);
  return (
    <group>
      <Sky t={t} cam={cam} />
      <Stars cam={cam} />
      <SunGlow t={t} cam={cam} />
      <Sea t={t} cam={cam} />
      <Land />
      <DuneGrass />
      <Shrubs />
      <Surf t={t} />
      <Tower p={[TOWER_A[0], PLAIN_Y, TOWER_A[2]]} painted={false} t={t} lampOn={0} />
      <Tower p={[TOWER_B[0], PLAIN_Y, TOWER_B[2]]} painted={n !== 7} t={t} lampOn={n === 5 || n === 12 ? (((t + 1) % 4) < 1.4 ? 0.95 : 0.12) : 0} />
      <House p={[34, groundY(34, -97), -97]} yaw={-0.35} w={12} d={7} h={6.5} />
      <House p={[-30, groundY(-30, -88), -88]} yaw={0.3} w={8} d={6} h={5.5} />
      <Fence a={[24, -88]} b={[44, -95]} y={groundY} />
      <Fence a={[-38, -82]} b={[-22, -78]} y={groundY} />
      <CircleMark t={t} />
      <Cliff t={t} />
      <Debris t={t} />
      <CrackStar t={t} x={2.3} z={-87.6} t0={T.stamp} maxR={3.4} />
      <CrackStar t={t} x={0} z={-68} t0={T.one + 0.9} maxR={1.7} arms={6} />
      <CrackStar t={t} x={CLIFF_X} z={CLIFF_Z + 0.8} t0={T.split} maxR={2.6} stretch={2.3} rot={0.3} arms={5} />
      <DustBurst t={t} x={2.3} z={-87.6} t0={T.stamp} n={14} spread={3.4} up={2.4} life={1.5} size={2.4} />
      <DustBurst t={t} x={CLIFF_X} z={CLIFF_Z + 1} t0={T.split} n={16} spread={3.6} up={2.8} life={1.8} size={2.6} />
      <DustBurst t={t} x={0} z={-68} t0={T.rocks} n={12} spread={3.4} up={1.6} life={1.2} size={2.0} />
      <DustBurst t={t} x={0} z={-68} t0={T.one + 0.9} n={10} spread={1.4} up={1.0} life={1.0} size={1.2} />
      <DustBurst t={t} x={0} z={-68} t0={T.booms} n={18} spread={6.5} up={3.2} life={2.0} size={3.2} />
      <ShockRing t={t} x={2.3} z={-87.6} t0={T.stamp} maxR={5} dur={0.55} />
      <ShockRing t={t} x={0} z={-68} t0={T.one + 0.9} maxR={2.4} dur={0.45} />
      <ShockRing t={t} x={0} z={-68} t0={T.booms} maxR={13} dur={0.9} />
      <Gulls t={t} cam={cam} list={[[-8, 22, -40, 0.3], [6, 26, -55, 1.7], [18, 19, -30, 2.9], [-20, 30, -70, 4.1], [12, 58, -90, 0.9], [22, 55, -96, 2.2]]} />
    </group>
  );
};

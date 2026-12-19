import React, { useEffect, useState } from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, delayRender, continueRender, getInputProps } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { loadFont as loadPlayfair } from '@remotion/google-fonts/PlayfairDisplay';
import { Scene } from './Scene';
import { FPS, cutOf, lerp, shotNo, T } from './cues';

const playfair = loadPlayfair('normal', { weights: ['700', '900'], subsets: ['latin'] });

// White outlined serif captions in the reference-reel style: fragments build across
// shots, key words in CAPS, big title card with a ruled ornament. No boxes, no gold.
const INK = '#0B0A10';
const FACE = '#FFF7E8';
const SHADOW = '0 6px 16px rgba(0,0,0,0.7)';
const font = `${playfair.fontFamily}, Georgia, 'Times New Roman', serif`;
const outline = (px: number, size: number, weight: 700 | 900 = 900): React.CSSProperties => ({
  fontFamily: font, fontWeight: weight, fontSize: size, lineHeight: 1.04,
  color: FACE, WebkitTextStroke: `${px}px ${INK}`, paintOrder: 'stroke fill', textShadow: SHADOW,
  letterSpacing: -0.3,
});

type Lines = string[];
const PHRASES: Record<number, Lines> = {
  2: ['one RULE:'],
  3: ['Stay OUT,', 'little Milo.'],
  4: ['Not one TOE', 'inside.'],
  5: ['So Milo steps IN.'],
  6: ['The cliff SPLITS.', 'Rocks LEAP.'],
  7: ['The Giant', 'LEANS down.'],
  8: ['STILL THERE?', 'little keeper?'],
  9: ['He COUNTS', 'aloud.'],
  10: ['ONE!'],
  11: ['Milo WALKS out.'],
  12: ['The whole crater', 'BOOMS.'],
};
const mainSize = 92, capSize = 104, strokePx = 13;

const Line: React.FC<{ text: string }> = ({ text }) => (
  <div style={{ lineHeight: 1.04, marginTop: 4, whiteSpace: 'nowrap' }}>
    {text.split(' ').map((w, i) => {
      const caps = w.replace(/[^A-Za-z]/g, '').length > 1 && w === w.toUpperCase();
      return <span key={i} style={{ ...outline(caps ? strokePx + 1 : strokePx, caps ? capSize : mainSize), marginRight: i === text.split(' ').length - 1 ? 0 : '0.22em' }}>{w}</span>;
    })}
  </div>
);

const Rule: React.FC<{ w: number }> = ({ w }) => (
  <div style={{ width: w, height: 5, background: FACE, boxShadow: `0 0 0 2.5px ${INK}, 0 4px 10px rgba(0,0,0,0.6)` }} />
);

const Title: React.FC = () => (
  <div style={{ position: 'absolute', left: 36, right: 36, top: 56, textAlign: 'center' }}>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 20 }}>
      <Rule w={84} />
      <div style={{ ...outline(4, 28, 700), letterSpacing: 9, marginRight: -9, whiteSpace: 'nowrap' }}>IN THIS TOWN</div>
      <Rule w={84} />
    </div>
    <div style={{ ...outline(13, 98), marginTop: 10, whiteSpace: 'nowrap' }}>The Storm</div>
    <div style={{ ...outline(13, 98), marginTop: -4, whiteSpace: 'nowrap' }}>Giant&rsquo;s Circle</div>
  </div>
);

const BigLines: React.FC<{ t: number }> = ({ t }) => {
  const n = shotNo(t);
  if (n === 1) return <Title />;
  const c10 = cutOf(10), c11 = cutOf(11), split10 = lerp(c10, c11, 0.62);
  const stampAt = T.stamp - 0.5, crackAt = T.one + 0.9;
  let lines: Lines | undefined = PHRASES[n];
  let since = t - cutOf(n);
  if (n === 5 && t >= stampAt) { lines = ['The Giant', 'STAMPS.']; since = t - stampAt; }
  if (n === 10) {
    if (t >= split10) { lines = ['under Milo\'s', 'boots.']; since = t - split10; }
    else if (t >= crackAt) { lines = ['The stone', 'CRACKS.']; since = t - crackAt; }
    else { lines = ['ONE!']; since = t - c10; }
  }
  if (!lines) return null;
  const u = Math.min(1, Math.max(0, since / 0.13));
  const e = 1 - (1 - u) ** 3;
  return (
    <div style={{ position: 'absolute', left: 36, right: 36, bottom: 236, textAlign: 'center', opacity: 0.25 + 0.75 * u, transform: `translateY(${(1 - e) * 22}px) scale(${0.92 + 0.08 * e})` }}>
      {lines.map((ln, i) => <Line key={i} text={ln} />)}
    </div>
  );
};

export const Video: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const [handle] = useState(() => delayRender('fonts'));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    Promise.all([playfair.waitUntilDone(), document.fonts.ready])
      .catch(() => undefined)
      .then(() => { setReady(true); continueRender(handle); });
  }, [handle]);
  const props = getInputProps() as { noCaptions?: boolean; noAudio?: boolean };
  return (
    <AbsoluteFill style={{ backgroundColor: '#10141c' }}>
      {ready && (
        <ThreeCanvas width={1080} height={1920} dpr={1} gl={{ antialias: false, preserveDrawingBuffer: true }} camera={{ fov: 40, position: [0, 2, 6] }} shadows>
          <Scene t={t} frame={frame} />
        </ThreeCanvas>
      )}
      {ready && !props.noCaptions && <BigLines t={t} />}
      {!props.noAudio && <Audio src={staticFile('mix.wav')} />}
    </AbsoluteFill>
  );
};

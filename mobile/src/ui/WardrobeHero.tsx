import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Defs, Ellipse, Image as SvgImage, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { NATIVE_DRIVER, useReducedMotion } from './motion';

/** The ROTA charm, cut out of the original render, without its studio shadow. 445 × 350. */
const CHARM = require('../../assets/rota-charm.png');
const CHARM_RATIO = 350 / 445;

/** The scene is drawn in a 360 × 320 box, then scaled to fit. */
const VW = 360;
const VH = 320;
const RAIL_Y = 62;
const BG = '#0C0A0D';

type Kind = 'tee' | 'dress' | 'coat' | 'shirt' | 'sweat';

/** Garment outlines in a 100-wide box; the hanger hook sits at (50, 0) on the rail. */
const SHAPES: Record<Kind, { body: string; detail?: string; height: number; neck: [number, number, number] }> = {
  tee: {
    body: 'M36 24 C41 31 59 31 64 24 L82 29 L100 50 L88 60 L80 52 L80 132 L20 132 L20 52 L12 60 L0 50 L18 29 Z',
    height: 134,
    neck: [36, 64, 24],
  },
  dress: {
    body: 'M38 23 C43 30 57 30 62 23 L70 26 L67 52 C74 82 84 112 92 142 L8 142 C16 112 26 82 33 52 L30 26 Z',
    detail: 'M33 52 C44 56 56 56 67 52',
    height: 144,
    neck: [38, 62, 23],
  },
  coat: {
    body: 'M35 23 C41 30 59 30 65 23 L86 30 C92 60 95 100 96 130 L84 132 L82 72 L82 152 L18 152 L18 72 L16 132 L4 130 C5 100 8 60 14 30 Z',
    detail: 'M41 26 L50 62 L59 26 M50 62 L50 152',
    height: 154,
    neck: [35, 65, 23],
  },
  sweat: {
    body: 'M36 24 C41 31 59 31 64 24 L84 30 C90 58 94 92 96 122 L84 124 L80 64 L80 128 C80 131 78 133 75 133 L25 133 C22 133 20 131 20 128 L20 64 L16 124 L4 122 C6 92 10 58 16 30 Z',
    detail: 'M21 125 L79 125 M5 116 L16 117 M84 117 L95 116 M40 25.5 C44 33 56 33 60 25.5',
    height: 135,
    neck: [36, 64, 24],
  },
  shirt: {
    body: 'M36 24 C41 30 59 30 64 24 L84 30 C90 60 94 90 95 118 L84 120 L80 62 L80 136 L20 136 L20 62 L16 120 L5 118 C6 90 10 60 16 30 Z',
    detail: 'M50 29 L50 136',
    height: 138,
    neck: [36, 64, 24],
  },
};

const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.round(Math.max(0, Math.min(255, v * k))).toString(16).padStart(2, '0');
  return '#' + ch(n >> 16) + ch((n >> 8) & 255) + ch(n & 255);
};

type GarmentSpec = {
  id: string;
  kind: Kind;
  color: string;
  /** Hook position on the rail, in scene units. */
  x: number;
  scale: number;
  /** Sway: degrees each way, and the time for one swing. */
  sway: number;
  period: number;
  delay: number;
  charm?: boolean;
};

/** Back row first, the cream tee with the charm last (in front). */
const GARMENTS: GarmentSpec[] = [
  { id: 'b1', kind: 'coat', color: '#3E3548', x: 80, scale: 0.84, sway: 1.0, period: 4300, delay: 0 },
  { id: 'b2', kind: 'dress', color: '#7A4C88', x: 104, scale: 0.86, sway: 1.6, period: 3400, delay: 600 },
  { id: 'b3', kind: 'shirt', color: '#A27B9A', x: 128, scale: 0.84, sway: 1.3, period: 3800, delay: 200 },
  { id: 'b4', kind: 'coat', color: '#56466A', x: 150, scale: 0.86, sway: 1.0, period: 4500, delay: 900 },
  { id: 'b5', kind: 'dress', color: '#8D6A9F', x: 210, scale: 0.86, sway: 1.5, period: 3500, delay: 400 },
  { id: 'b6', kind: 'shirt', color: '#4A3E58', x: 232, scale: 0.84, sway: 1.3, period: 3900, delay: 1100 },
  { id: 'b7', kind: 'dress', color: '#B07FA6', x: 256, scale: 0.86, sway: 1.7, period: 3200, delay: 300 },
  { id: 'b8', kind: 'coat', color: '#332C3D', x: 280, scale: 0.84, sway: 1.0, period: 4400, delay: 700 },
  { id: 'front', kind: 'sweat', color: '#F3EEF5', x: 180, scale: 1.45, sway: 0.8, period: 4800, delay: 150, charm: true },
];

/** The hanger: hook over the rail, then a wire triangle at the shoulders. */
const HANGER = 'M50 18 L50 11 C50 7 55 6 55.5 3 C56 0 54 -2.5 51.5 -2.5 C49 -2.5 47.5 -0.5 47.8 1.8 M50 18 L15 30 L85 30 Z';

function Garment({ spec, unit, reduced }: { spec: GarmentSpec; unit: number; reduced: boolean }) {
  const swing = useRef(new Animated.Value(0)).current;
  const shape = SHAPES[spec.kind];
  const k = spec.scale * unit;
  // The garment's own box, in its 100-wide units: 4 above the hook for its curl.
  const top = 4;
  const w = 100 * k;
  const h = (shape.height + top) * k;

  useEffect(() => {
    if (reduced) {
      swing.setValue(0);
      return;
    }
    const half = spec.period / 2;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(swing, { toValue: 1, duration: half, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE_DRIVER }),
        Animated.timing(swing, { toValue: -1, duration: spec.period, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE_DRIVER }),
        Animated.timing(swing, { toValue: 0, duration: half, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE_DRIVER }),
      ]),
    );
    const t = setTimeout(() => loop.start(), spec.delay);
    return () => {
      clearTimeout(t);
      loop.stop();
    };
  }, [reduced, swing, spec.period, spec.delay]);

  const [nx1, nx2, ny] = shape.neck;
  const backNeck = `M${nx1} ${ny} C${nx1 + 6} ${ny - 3.5} ${nx2 - 6} ${ny - 3.5} ${nx2} ${ny} L${nx2} ${ny + 9} L${nx1} ${ny + 9} Z`;
  const rotate = swing.interpolate({ inputRange: [-1, 1], outputRange: [`${-spec.sway}deg`, `${spec.sway}deg`] });
  const base = spec.color;
  const light = spec.charm;

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: (spec.x - 50 * spec.scale) * unit,
        top: (RAIL_Y - top * spec.scale) * unit,
        width: w,
        height: h,
        // Swing from the hook: move the pivot to the top edge, turn, move back.
        transform: [{ translateY: -h / 2 }, { rotate }, { translateY: h / 2 }],
      }}
    >
      <Svg width={w} height={h} viewBox={`0 ${-top} 100 ${shape.height + top}`}>
        <Defs>
          <LinearGradient id={`fill-${spec.id}`} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={shade(base, light ? 0.86 : 0.62)} />
            <Stop offset="0.45" stopColor={shade(base, light ? 1.02 : 1.08)} />
            <Stop offset="1" stopColor={shade(base, light ? 0.8 : 0.55)} />
          </LinearGradient>
          <LinearGradient id={`shadeH-${spec.id}`} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#000" stopOpacity={0.15} />
            <Stop offset="0.45" stopColor="#fff" stopOpacity={0.04} />
            <Stop offset="1" stopColor="#000" stopOpacity={0.2} />
          </LinearGradient>
          <LinearGradient id={`dark-${spec.id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#000" stopOpacity={0} />
            <Stop offset="1" stopColor="#000" stopOpacity={light ? 0.18 : 0.45} />
          </LinearGradient>
          <LinearGradient id={`wire-${spec.id}`} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#6E6876" />
            <Stop offset="0.5" stopColor="#E8E2F0" />
            <Stop offset="1" stopColor="#5A5560" />
          </LinearGradient>
        </Defs>
        {light ? <Path d={shape.body} fill="#000" opacity={0.35} transform="translate(5 6)" /> : null}
        {/* Inside back of the collar, seen through the neck opening. */}
        <Path d={backNeck} fill={shade(base, light ? 0.72 : 0.42)} />
        {/* The hanger sits inside the garment: only the hook and the bit in the collar show. */}
        <Path d={HANGER} stroke={`url(#wire-${spec.id})`} strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round" fill="none" />
        {light ? (
          <>
            <Path d={shape.body} fill={base} />
            {/* The charm is printed on the fabric: the folds and shading below run over it. */}
            <SvgImage
              href={CHARM}
              x={24}
              y={42}
              width={52}
              height={52 * CHARM_RATIO}
              opacity={0.96}
              preserveAspectRatio="xMidYMid meet"
            />
            <Path d={shape.body} fill={`url(#shadeH-${spec.id})`} />
          </>
        ) : (
          <Path d={shape.body} fill={`url(#fill-${spec.id})`} />
        )}
        <Path d={shape.body} fill={`url(#dark-${spec.id})`} />
        {/* A couple of soft folds so the fabric doesn't read as a flat cut-out. */}
        <Path
          d={`M38 ${shape.height * 0.45} C40 ${shape.height * 0.7} 37 ${shape.height * 0.85} 39 ${shape.height - 6} M63 ${shape.height * 0.5} C61 ${shape.height * 0.72} 64 ${shape.height * 0.88} 62 ${shape.height - 6}`}
          stroke={light ? '#000' : '#fff'}
          strokeOpacity={light ? 0.07 : 0.07}
          strokeWidth={2.2}
          fill="none"
        />
        {shape.detail ? <Path d={shape.detail} stroke="#000" strokeOpacity={0.22} strokeWidth={1} fill="none" /> : null}
      </Svg>
    </Animated.View>
  );
}

/**
 * Welcome hero: an open wardrobe with pieces on hangers, swaying very gently,
 * and in front a cream sweatshirt with the ROTA charm printed on it. It sizes itself to the
 * space it is given; with Reduce Motion on, nothing moves.
 */
export function WardrobeHero({ maxWidth = 420 }: { maxWidth?: number }) {
  const reduced = useReducedMotion();
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const width = box ? Math.min(maxWidth, box.w, (box.h * VW) / VH) : 0;
  const unit = width / VW;
  const height = VH * unit;

  return (
    <View
      style={{ flex: 1, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'flex-end' }}
      onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
      {width > 0 ? (
        <View accessible accessibilityRole="image" accessibilityLabel="Rota" style={{ width, height }}>
          <Svg width={width} height={height} viewBox={`0 0 ${VW} ${VH}`} style={{ position: 'absolute' }}>
            <Defs>
              <LinearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#261D2B" />
                <Stop offset="1" stopColor="#120E14" />
              </LinearGradient>
              <LinearGradient id="doorL" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor="#15111A" />
                <Stop offset="1" stopColor="#2A2230" />
              </LinearGradient>
              <LinearGradient id="doorR" x1="1" y1="0" x2="0" y2="0">
                <Stop offset="0" stopColor="#15111A" />
                <Stop offset="1" stopColor="#2A2230" />
              </LinearGradient>
              <LinearGradient id="rail" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#F2EDF6" />
                <Stop offset="0.5" stopColor="#9A94A2" />
                <Stop offset="1" stopColor="#4E4954" />
              </LinearGradient>
              <RadialGradient id="spot" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor="#E2A9F1" stopOpacity={0.26} />
                <Stop offset="1" stopColor="#E2A9F1" stopOpacity={0} />
              </RadialGradient>
              <LinearGradient id="glow" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#E2A9F1" stopOpacity={0.22} />
                <Stop offset="1" stopColor="#E2A9F1" stopOpacity={0} />
              </LinearGradient>
            </Defs>
            {/* Inside of the wardrobe, lit from the top. */}
            <Rect x={46} y={24} width={268} height={300} fill="url(#wall)" />
            <Ellipse cx={180} cy={40} rx={150} ry={120} fill="url(#glow)" />
            <Ellipse cx={180} cy={170} rx={120} ry={130} fill="url(#spot)" />
            <Rect x={46} y={24} width={268} height={10} fill="#2F2636" />
            <Rect x={46} y={34} width={268} height={1} fill="#E2A9F1" opacity={0.18} />
            {/* The rail and its two brackets. */}
            <Rect x={52} y={RAIL_Y - 6} width={6} height={9} rx={1.5} fill="#5A5560" />
            <Rect x={302} y={RAIL_Y - 6} width={6} height={9} rx={1.5} fill="#5A5560" />
            <Rect x={54} y={RAIL_Y - 1.6} width={252} height={3.2} rx={1.6} fill="url(#rail)" />
            {/* Doors swung open towards you. */}
            <Path d="M46 24 L12 8 L12 336 L46 320 Z" fill="url(#doorL)" />
            <Path d="M314 24 L348 8 L348 336 L314 320 Z" fill="url(#doorR)" />
            <Path d="M12 8 L12 336" stroke="#E2A9F1" strokeOpacity={0.28} strokeWidth={1} />
            <Path d="M348 8 L348 336" stroke="#E2A9F1" strokeOpacity={0.28} strokeWidth={1} />
            <Rect x={46} y={24} width={268} height={300} fill="none" stroke="#E2A9F1" strokeOpacity={0.16} strokeWidth={1} />
          </Svg>

          {GARMENTS.map((g) => (
            <Garment key={g.id} spec={g} unit={unit} reduced={reduced} />
          ))}

          {/* Fade the bottom of the wardrobe into the screen. */}
          <Svg width={width} height={height * 0.4} style={{ position: 'absolute', bottom: 0 }} pointerEvents="none">
            <Defs>
              <LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={BG} stopOpacity={0} />
                <Stop offset="1" stopColor={BG} stopOpacity={1} />
              </LinearGradient>
            </Defs>
            <Rect x={0} y={0} width={width} height={height * 0.4} fill="url(#fade)" />
          </Svg>
        </View>
      ) : null}
    </View>
  );
}

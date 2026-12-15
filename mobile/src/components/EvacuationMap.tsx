import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import type { Hotel, Room, Scenario } from '../data/hotelData';
import { colors, font, radius, space } from '../theme';
import { Dot, Row, Text } from './ui';

// Live evacuation map, ported from renderGuestMapDynamic() / updateAdminMap() in the web module.
// One floor drawn as two rows of rooms around a corridor, with stair exits at both ends.
// Guest mode draws a dashed route with moving arrows that grows with each instruction step.

const AnimatedPolyline = Animated.createAnimatedComponent(Polyline);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedG = Animated.createAnimatedComponent(G);

type Pt = { x: number; y: number };
type Placed = Room & { x: number; y: number; w: number; h: number; top: boolean };
type ExitSide = 'A' | 'B';

// Map geometry (viewBox units).
const W = 340;
const H = 184;
const ROOM_H = 48;
const TOP_Y = 34;
const BOTTOM_Y = 126;
const CORR_Y1 = 90;
const CORR_Y2 = 118;
const CY = (CORR_Y1 + CORR_Y2) / 2;
const GAP = 6;
const WEST = { x1: 56, x2: 166 };
const EAST = { x1: 174, x2: 284 };
const EXIT_W = 36;
const EXIT_X: Record<ExitSide, number> = { A: 10, B: W - 10 - EXIT_W };
const EXIT_CX: Record<ExitSide, number> = { A: 10 + EXIT_W / 2, B: W - 10 - EXIT_W / 2 };
const EXIT_END_Y = 140;
const DASH = 12;
const DASH_GAP = 8;

const EVAC_TYPES = new Set(['fire', 'earthquake']);

function layoutWing(rooms: Room[], area: { x1: number; x2: number }): Placed[] {
  if (!rooms.length) return [];
  const cols = Math.ceil(rooms.length / 2);
  const width = area.x2 - area.x1;
  const w = Math.min(64, (width - (cols - 1) * GAP) / cols);
  const used = cols * w + (cols - 1) * GAP;
  const x0 = area.x1 + (width - used) / 2;
  return rooms.map((r, i) => {
    const col = Math.floor(i / 2);
    const top = i % 2 === 0;
    return { ...r, x: x0 + col * (w + GAP), y: top ? TOP_Y : BOTTOM_Y, w, h: ROOM_H, top };
  });
}

const byNumber = (a: Room, b: Room) => a.roomNumber.localeCompare(b.roomNumber, undefined, { numeric: true });
const doorOf = (r: Placed): Pt => ({ x: r.x + r.w / 2, y: r.top ? r.y + r.h : r.y });
const segLen = (a: Pt, b: Pt) => Math.hypot(b.x - a.x, b.y - a.y);

function cumulative(points: Pt[]) {
  const out = [0];
  for (let i = 1; i < points.length; i++) out.push(out[i - 1] + segLen(points[i - 1], points[i]));
  return out;
}

/** The part of a polyline from its start up to `len` along it. */
function cutAt(points: Pt[], cum: number[], len: number): Pt[] {
  if (len <= 0 || points.length < 2) return points.slice(0, 1);
  const out: Pt[] = [points[0]];
  for (let i = 1; i < points.length; i++) {
    if (cum[i] <= len + 0.01) {
      out.push(points[i]);
      continue;
    }
    const t = (len - cum[i - 1]) / (cum[i] - cum[i - 1]);
    out.push({ x: points[i - 1].x + (points[i].x - points[i - 1].x) * t, y: points[i - 1].y + (points[i].y - points[i - 1].y) * t });
    break;
  }
  return out;
}

function routeTo(start: Pt, exit: ExitSide): Pt[] {
  return [start, { x: start.x, y: CY }, { x: EXIT_CX[exit], y: CY }, { x: EXIT_CX[exit], y: EXIT_END_Y }];
}

/** A looping 0→1 value, shared by everything that pulses or marches. */
function useLoop(duration: number) {
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(v, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: false }));
    loop.start();
    return () => loop.stop();
  }, [v, duration]);
  return v;
}

/** Dashed route with marching dashes and pulsing chevrons pointing the way. */
function RouteLine({ points, march, pulse, color }: { points: Pt[]; march: Animated.Value; pulse: Animated.Value; color: string }) {
  if (points.length < 2) return null;
  const str = points.map((p) => `${p.x},${p.y}`).join(' ');
  const cum = cumulative(points);
  const total = cum[cum.length - 1] || 1;
  const arrows: { x: number; y: number; angle: number; at: number }[] = [];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const len = segLen(a, b);
    if (len < 14) continue;
    const n = Math.max(1, Math.floor(len / 34));
    const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
    for (let j = 1; j <= n; j++) {
      const f = j / (n + 1);
      arrows.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, angle, at: (cum[i - 1] + len * f) / total });
    }
  }
  const offset = march.interpolate({ inputRange: [0, 1], outputRange: [0, -(DASH + DASH_GAP)] });
  return (
    <G>
      <Polyline points={str} fill="none" stroke={color} strokeOpacity={0.16} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
      <AnimatedPolyline
        points={str}
        fill="none"
        stroke={color}
        strokeWidth={5}
        strokeDasharray={`${DASH} ${DASH_GAP}`}
        strokeDashoffset={offset}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {arrows.map((ar, k) => (
        <AnimatedG
          key={k}
          opacity={Animated.modulo(Animated.add(pulse, 1 - ar.at), 1).interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.35, 1, 0.35] })}
        >
          <G transform={`translate(${ar.x} ${ar.y}) rotate(${ar.angle})`}>
            <Circle r={6.5} fill={color} />
            <Path d="M-2.2,-3.6 L1.8,0 L-2.2,3.6" fill="none" stroke={colors.white} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          </G>
        </AnimatedG>
      ))}
    </G>
  );
}

export type EvacuationMapProps = {
  hotel: Hotel;
  floor: number;
  emergency: Scenario | null;
  /** Guest mode: the guest's room. Omit for the staff/admin overview, which shows routes to both exits. */
  guestRoom?: string;
  stepIndex?: number;
  stepCount?: number;
};

export function EvacuationMap({ hotel, floor, emergency, guestRoom, stepIndex = 0, stepCount = 0 }: EvacuationMapProps) {
  const march = useLoop(700);
  const pulse = useLoop(1400);

  const rooms = useMemo(() => {
    const onFloor = hotel.rooms.filter((r) => r.floor === floor).sort(byNumber);
    return [...layoutWing(onFloor.filter((r) => r.zone === 'west'), WEST), ...layoutWing(onFloor.filter((r) => r.zone !== 'west'), EAST)];
  }, [hotel, floor]);

  const e = emergency;
  const dangerOnFloor = !!e && (e.floor === floor || e.zone === 'all' || e.roomNumber === 'All');
  const dangerRoom = dangerOnFloor ? rooms.find((r) => r.roomNumber === e!.roomNumber) : undefined;
  const dangerPt: Pt | null = !dangerOnFloor
    ? null
    : dangerRoom
      ? { x: dangerRoom.x + dangerRoom.w / 2, y: dangerRoom.y + dangerRoom.h / 2 }
      : { x: e!.zone === 'west' ? (WEST.x1 + WEST.x2) / 2 : e!.zone === 'east' ? (EAST.x1 + EAST.x2) / 2 : W / 2, y: CY };
  const evac = !!e && EVAC_TYPES.has(e.type);
  const mine = guestRoom ? rooms.find((r) => r.roomNumber === guestRoom) : undefined;
  const start = mine ? doorOf(mine) : null;

  // Head away from the danger (same rule as the web map; a tie goes to Exit A). Without danger on this floor, take the nearest exit.
  let exit: ExitSide = 'A';
  if (start) {
    if (dangerPt) exit = dangerPt.x < start.x ? 'B' : 'A';
    else exit = start.x > W / 2 ? 'B' : 'A';
  }
  const route = useMemo(() => (evac && start ? routeTo(start, exit) : []), [evac, start?.x, start?.y, exit]); // eslint-disable-line react-hooks/exhaustive-deps
  const cum = useMemo(() => cumulative(route), [route]);

  // Each step reveals one more leg: leave the room, walk the corridor, take the stairs.
  const legs = route.length ? Math.min(route.length - 1, stepCount ? stepIndex + 1 : 1) : 0;
  const target = route.length ? cum[legs] : 0;

  // Animate the route drawing forward (or back) whenever the step changes.
  const progress = useRef(new Animated.Value(0)).current;
  const [drawn, setDrawn] = useState(0);
  useEffect(() => {
    const id = progress.addListener(({ value }) => setDrawn(value));
    return () => progress.removeListener(id);
  }, [progress]);
  const lastRoute = useRef(route);
  useEffect(() => {
    // A new route (new emergency or guest) starts drawing from the room door again.
    if (lastRoute.current !== route) {
      lastRoute.current = route;
      progress.setValue(0);
    }
    const anim = Animated.timing(progress, { toValue: target, duration: 750, easing: Easing.inOut(Easing.cubic), useNativeDriver: false });
    anim.start();
    return () => anim.stop();
  }, [route, target, progress]);

  const visible = route.length ? cutAt(route, cum, Math.min(drawn, cum[cum.length - 1])) : [];
  const you = visible.length ? visible[visible.length - 1] : start;
  const arrived = route.length > 0 && legs === route.length - 1 && drawn >= cum[cum.length - 1] - 0.5;

  // Overview (no guest): show the way out from the danger point to both exits.
  const overviewRoutes = !guestRoom && dangerPt && evac ? (['A', 'B'] as ExitSide[]).map((s) => routeTo({ x: dangerPt.x, y: dangerRoom ? (dangerRoom.top ? TOP_Y + ROOM_H : BOTTOM_Y) : CY }, s)) : [];

  const ringR = pulse.interpolate({ inputRange: [0, 1], outputRange: [7, 19] });
  const ringO = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] });
  const dangerR = pulse.interpolate({ inputRange: [0, 1], outputRange: [10, 30] });
  const dangerO = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0] });
  const usedExits = new Set<ExitSide>(guestRoom ? (route.length ? [exit] : []) : overviewRoutes.length ? ['A', 'B'] : []);
  const exitName = (s: ExitSide) => hotel.mapLayout.exits.find((x) => x.toLowerCase().startsWith(`exit ${s.toLowerCase()}`)) || `Exit ${s}`;

  let caption: string;
  if (!e) caption = guestRoom ? 'You are here. No active emergency.' : 'No active emergency on this floor.';
  else if (!evac) caption = e.type === 'medical' ? 'Stay where you are. Responders are coming to you.' : 'Stay inside and keep your door locked.';
  else if (!guestRoom) caption = 'Evacuation routes from the danger zone to both stairwells.';
  else if (!start) caption = `Head to the nearest stairwell. ${exitName(exit)} is marked.`;
  else if (arrived) caption = `You've reached ${exitName(exit)}. Take the stairs down. Do not use lifts.`;
  else caption = `Follow the arrows to ${exitName(exit)}.`;

  return (
    <View style={{ gap: space.sm }}>
      <View style={styles.mapWrap}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`}>
          <Rect x={0} y={0} width={W} height={H} rx={16} fill={colors.bg} />
          <SvgText x={WEST.x1} y={24} fill={colors.textDim} fontSize={8} fontFamily={font.semibold} letterSpacing={1.5}>WEST WING</SvgText>
          <SvgText x={EAST.x1} y={24} fill={colors.textDim} fontSize={8} fontFamily={font.semibold} letterSpacing={1.5}>EAST WING</SvgText>

          {/* Corridor */}
          <Rect x={EXIT_X.A + EXIT_W - 2} y={CORR_Y1} width={EXIT_X.B - EXIT_X.A - EXIT_W + 4} height={CORR_Y2 - CORR_Y1} rx={8} fill={colors.surfaceAlt} />
          <Polyline points={`${EXIT_X.A + EXIT_W + 6},${CY} ${EXIT_X.B - 6},${CY}`} stroke={colors.borderStrong} strokeWidth={1} strokeDasharray="3 5" />

          {/* Exits */}
          {(['A', 'B'] as ExitSide[]).map((s) => {
            const on = usedExits.has(s);
            return (
              <G key={s}>
                <Rect x={EXIT_X[s]} y={CORR_Y1} width={EXIT_W} height={BOTTOM_Y + ROOM_H - CORR_Y1} rx={10} fill={on ? colors.limeSoft : colors.surface} stroke={on ? colors.limeDeep : colors.border} strokeWidth={on ? 1.5 : 1} />
                {[0, 1, 2].map((k) => (
                  <Rect key={k} x={EXIT_X[s] + 8} y={EXIT_END_Y - 12 + k * 4} width={EXIT_W - 16} height={1.5} fill={on ? colors.limeDeep : colors.borderStrong} opacity={0.5} />
                ))}
                <SvgText x={EXIT_CX[s]} y={EXIT_END_Y + 18} textAnchor="middle" fill={on ? colors.limeDeep : colors.textMuted} fontSize={8} fontFamily={font.bold}>EXIT {s}</SvgText>
                <SvgText x={EXIT_CX[s]} y={EXIT_END_Y + 28} textAnchor="middle" fill={on ? colors.limeDeep : colors.textDim} fontSize={6.5} fontFamily={font.medium}>STAIRS</SvgText>
              </G>
            );
          })}

          {/* Rooms */}
          {rooms.map((r) => {
            const isDanger = dangerRoom?.roomNumber === r.roomNumber;
            const isMine = mine?.roomNumber === r.roomNumber;
            const fill = isDanger ? colors.red : isMine ? colors.ink : colors.surface;
            return (
              <G key={r.roomNumber} opacity={r.status === 'vacant' && !isDanger && !isMine ? 0.5 : 1}>
                <Rect
                  x={r.x}
                  y={r.y}
                  width={r.w}
                  height={r.h}
                  rx={10}
                  fill={fill}
                  stroke={isDanger && isMine ? colors.ink : isDanger || isMine ? 'none' : colors.border}
                  strokeWidth={isDanger && isMine ? 2.5 : 1}
                />
                <SvgText
                  x={r.x + r.w / 2}
                  y={r.y + r.h / 2 + 4}
                  textAnchor="middle"
                  fill={isDanger || isMine ? colors.white : colors.text}
                  fontSize={Math.min(11, r.w / 3.6)}
                  fontFamily={isDanger || isMine ? font.bold : font.medium}
                >
                  {r.roomNumber}
                </SvgText>
              </G>
            );
          })}

          {/* Danger origin */}
          {dangerPt ? (
            <G>
              <AnimatedCircle cx={dangerPt.x} cy={dangerPt.y} r={dangerR} fill={colors.red} opacity={dangerO} />
              {!dangerRoom ? <Circle cx={dangerPt.x} cy={dangerPt.y} r={9} fill={colors.red} /> : null}
              <Circle cx={dangerRoom ? dangerRoom.x + dangerRoom.w - 7 : dangerPt.x} cy={dangerRoom ? dangerRoom.y + 7 : dangerPt.y} r={dangerRoom ? 5.5 : 0} fill={colors.white} />
              <SvgText
                x={dangerRoom ? dangerRoom.x + dangerRoom.w - 7 : dangerPt.x}
                y={(dangerRoom ? dangerRoom.y + 7 : dangerPt.y) + 3.2}
                textAnchor="middle"
                fill={dangerRoom ? colors.red : colors.white}
                fontSize={9}
                fontFamily={font.bold}
              >
                !
              </SvgText>
            </G>
          ) : null}

          {/* Planned route (faint) and the part revealed so far */}
          {route.length ? (
            <Polyline points={route.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={colors.borderStrong} strokeWidth={2} strokeDasharray="2 5" strokeLinecap="round" strokeLinejoin="round" />
          ) : null}
          {overviewRoutes.map((pts, i) => (
            <RouteLine key={i} points={pts} march={march} pulse={pulse} color={colors.blue} />
          ))}
          <RouteLine points={visible} march={march} pulse={pulse} color={colors.blue} />

          {/* Destination */}
          {route.length ? (
            <G>
              {arrived ? <AnimatedCircle cx={EXIT_CX[exit]} cy={EXIT_END_Y} r={ringR} fill={colors.limeDeep} opacity={ringO} /> : null}
              <Circle cx={EXIT_CX[exit]} cy={EXIT_END_Y} r={5} fill={arrived ? colors.lime : colors.surface} stroke={colors.limeDeep} strokeWidth={2} />
            </G>
          ) : null}

          {/* You */}
          {you ? (
            <G>
              <AnimatedCircle cx={you.x} cy={you.y} r={ringR} fill={colors.blue} opacity={ringO} />
              <Circle cx={you.x} cy={you.y} r={6.5} fill={colors.ink} stroke={colors.white} strokeWidth={2.5} />
            </G>
          ) : null}
        </Svg>
      </View>

      <Text variant="small" weight="medium" color={e ? colors.text : colors.textMuted}>{caption}</Text>
      <Row wrap gap={space.md}>
        <Legend color={colors.red} label="Danger" />
        {guestRoom ? <Legend color={colors.ink} label="You" /> : null}
        <Legend color={colors.blue} label="Route" />
        <Legend color={colors.limeDeep} label="Exit" />
      </Row>
      <Text variant="small" color={colors.textDim}>Assembly point: {hotel.mapLayout.assemblyPoint}</Text>
    </View>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <Row gap={6}>
      <Dot color={color} size={8} />
      <Text variant="small" color={colors.textMuted}>{label}</Text>
    </Row>
  );
}

const styles = StyleSheet.create({
  mapWrap: { width: '100%', aspectRatio: W / H, borderRadius: radius.md, overflow: 'hidden' },
});

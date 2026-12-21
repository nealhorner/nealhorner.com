import type { RoutingNetwork, RoutingNode, Walker } from "./city-types";
import { randomChoice } from "#lib/utilities.ts";

type Vec = { x: number; y: number };

/** How far (in tiles) walkers sit from the road's centre line. */
export const LANE_OFFSET = 0.17;
/** Corners are rounded over at most this many tiles before and after the node. */
const MAX_CORNER_RADIUS = 0.5;
const CURVE_SAMPLES = 24;

const unit = (dx: number, dy: number): Vec => {
  const length = Math.hypot(dx, dy);
  return length === 0 ? { x: 0, y: 0 } : { x: dx / length, y: dy / length };
};

/**
 * Lane offset for right-hand traffic given a grid-space heading. Grid x/y have the same
 * handedness as the screen (y down), so the right of heading (dx, dy) is (-dy, dx).
 */
export const laneOffset = (dx: number, dy: number): Vec => {
  const { x, y } = unit(dx, dy);
  return { x: -y * LANE_OFFSET, y: x * LANE_OFFSET };
};

type Geometry = { start: RoutingNode; target: RoutingNode; length: number; heading: Vec };

const segmentGeometry = (
  network: RoutingNetwork,
  segmentId: string,
  targetNodeId: string
): Geometry => {
  const segment = network.segments[segmentId];
  const startId = segment.startNodeId === targetNodeId ? segment.endNodeId : segment.startNodeId;
  const start = network.nodes[startId];
  const target = network.nodes[targetNodeId];
  const dx = target.x - start.x;
  const dy = target.y - start.y;
  return { start, target, length: Math.hypot(dx, dy), heading: unit(dx, dy) };
};

/** Chooses where a walker goes at the end of its current segment (none at an exit). */
export const planNextSegment = (walker: Walker, network: RoutingNetwork) => {
  const target = network.nodes[walker.targetNodeId];
  if (target.isExitOrEntrance) {
    walker.nextSegmentId = undefined;
    return;
  }
  const options = target.routingSegmentIds.filter((id) => id !== walker.currentSegmentId);
  // A dead end sends the walker back the way it came.
  walker.nextSegmentId = randomChoice(options.length > 0 ? options : [walker.currentSegmentId!]);
};

type Corner = { node: Vec; hIn: Vec; hOut: Vec; radius: number };

const cornerAhead = (walker: Walker, network: RoutingNetwork, geo: Geometry): Corner | null => {
  if (!walker.nextSegmentId || !walker.currentSegmentId) return null;
  const next = network.segments[walker.nextSegmentId];
  const nextTargetId = next.startNodeId === geo.target.id ? next.endNodeId : next.startNodeId;
  const nextGeo = segmentGeometry(network, walker.nextSegmentId, nextTargetId);
  return makeCorner(geo.target, geo.heading, nextGeo.heading, geo.length, nextGeo.length);
};

const cornerBehind = (walker: Walker, network: RoutingNetwork, geo: Geometry): Corner | null => {
  if (!walker.prevSegmentId) return null;
  const prevGeo = segmentGeometry(network, walker.prevSegmentId, geo.start.id);
  return makeCorner(geo.start, prevGeo.heading, geo.heading, prevGeo.length, geo.length);
};

const makeCorner = (
  node: Vec,
  hIn: Vec,
  hOut: Vec,
  lengthIn: number,
  lengthOut: number
): Corner | null => {
  const dot = hIn.x * hOut.x + hIn.y * hOut.y;
  // Straight on (no corner), or a full reversal (no sensible curve).
  if (dot > 0.99 || dot < -0.99) return null;
  const radius = Math.min(MAX_CORNER_RADIUS, lengthIn / 2, lengthOut / 2);
  return { node, hIn, hOut, radius };
};

/**
 * A corner is a quadratic curve from the incoming lane to the outgoing lane. Its control
 * point is where the two lane lines cross, so a right turn cuts the corner tightly and a
 * left turn swings wide, and the curve meets both lanes tangentially (no jolt).
 */
const cornerCurve = (corner: Corner) => {
  const { node, hIn, hOut, radius } = corner;
  const oIn = laneOffset(hIn.x, hIn.y);
  const oOut = laneOffset(hOut.x, hOut.y);
  const p0 = { x: node.x - hIn.x * radius + oIn.x, y: node.y - hIn.y * radius + oIn.y };
  const p1 = { x: node.x + oIn.x + oOut.x, y: node.y + oIn.y + oOut.y };
  const p2 = { x: node.x + hOut.x * radius + oOut.x, y: node.y + hOut.y * radius + oOut.y };
  const at = (t: number): Vec => {
    const a = (1 - t) * (1 - t);
    const b = 2 * (1 - t) * t;
    const c = t * t;
    return { x: a * p0.x + b * p1.x + c * p2.x, y: a * p0.y + b * p1.y + c * p2.y };
  };
  // Arc-length table so progress through the corner maps to even distance along the curve.
  const lengths = [0];
  let previous = at(0);
  for (let i = 1; i <= CURVE_SAMPLES; i += 1) {
    const point = at(i / CURVE_SAMPLES);
    lengths.push(lengths[i - 1] + Math.hypot(point.x - previous.x, point.y - previous.y));
    previous = point;
  }
  const total = lengths[CURVE_SAMPLES];
  const atFraction = (fraction: number): Vec => {
    const wanted = Math.min(1, Math.max(0, fraction)) * total;
    let i = 1;
    while (i < CURVE_SAMPLES && lengths[i] < wanted) i += 1;
    const span = lengths[i] - lengths[i - 1] || 1;
    return at((i - 1 + (wanted - lengths[i - 1]) / span) / CURVE_SAMPLES);
  };
  return { total, atFraction };
};

type Placement = {
  position: Vec;
  /** Centre-line distance covered per unit of drawn distance in the current zone. */
  speedFactor: number;
  /** Centre-line distance until the walker leaves the current zone (straight/corner). */
  zoneRemaining: number;
};

/**
 * Where a walker is actually drawn (on its lane, rounding corners) and how much its
 * centre-line progress must be scaled so it keeps a constant speed along the drawn path.
 * `x`/`y` on the walker stay on the centre line and drive the routing.
 */
export const placeWalker = (walker: Walker, network: RoutingNetwork): Placement => {
  if (!walker.currentSegmentId) {
    return { position: { x: walker.x, y: walker.y }, speedFactor: 1, zoneRemaining: Infinity };
  }
  const geo = segmentGeometry(network, walker.currentSegmentId, walker.targetNodeId);
  const toTarget = Math.hypot(geo.target.x - walker.x, geo.target.y - walker.y);
  const fromStart = Math.hypot(walker.x - geo.start.x, walker.y - geo.start.y);

  const ahead = cornerAhead(walker, network, geo);
  if (ahead && toTarget < ahead.radius) {
    const curve = cornerCurve(ahead);
    return {
      position: curve.atFraction((ahead.radius - toTarget) / (2 * ahead.radius)),
      speedFactor: (2 * ahead.radius) / curve.total,
      zoneRemaining: toTarget,
    };
  }
  const behind = cornerBehind(walker, network, geo);
  if (behind && fromStart < behind.radius) {
    const curve = cornerCurve(behind);
    return {
      position: curve.atFraction((behind.radius + fromStart) / (2 * behind.radius)),
      speedFactor: (2 * behind.radius) / curve.total,
      zoneRemaining: behind.radius - fromStart,
    };
  }
  const lane = laneOffset(geo.heading.x, geo.heading.y);
  return {
    position: { x: walker.x + lane.x, y: walker.y + lane.y },
    speedFactor: 1,
    zoneRemaining: toTarget - (ahead ? ahead.radius : 0),
  };
};

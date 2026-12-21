import type { CityCell, Walker, RoutingNetwork } from "./city-types";
import { tileCenter, createWalkers, WALKER_COLORS } from "./city-renderer";
import { WALKER_COUNT } from "./city-generator";
import { placeWalker, planNextSegment } from "./lanes";

function fadeTrail(walker: Walker, delta: number) {
  for (let i = walker.trail.length - 1; i >= 0; i -= 1) {
    const dot = walker.trail[i];
    dot.life -= delta * 0.45;
    if (dot.life <= 0) {
      walker.trail.splice(i, 1);
    }
  }
}

/**
 * Moves a walker along its route by `budget` units of *drawn* distance. Corners are longer
 * (left turns) or shorter (right turns) than the centre line, so the budget is spent zone
 * by zone to keep the drawn speed constant without overshooting a corner's end.
 */
function advanceWalker(walker: Walker, network: RoutingNetwork, budgetStart: number) {
  let budget = budgetStart;
  for (let guard = 0; guard < 8 && budget > 1e-9 && !walker.exiting; guard += 1) {
    const { speedFactor, zoneRemaining } = placeWalker(walker, network);
    const target = network.nodes[walker.targetNodeId];
    const dx = target.x - walker.x;
    const dy = target.y - walker.y;
    const distance = Math.hypot(dx, dy);

    // Centre-line distance we can cover before the zone (or segment) ends.
    const reach = Math.min(distance, zoneRemaining + 1e-9);
    const cost = reach / speedFactor;
    const arrives = reach >= distance && budget >= cost;
    const move = budget >= cost ? reach : budget * speedFactor;
    budget -= Math.min(budget, cost);

    if (arrives) {
      walker.x = target.x;
      walker.y = target.y;
    } else {
      walker.x += Math.sign(dx) * move;
      walker.y += Math.sign(dy) * move;
    }

    if (arrives) {
      if (target.isExitOrEntrance) {
        // the head leaves the map; keep the walker until its tail has followed
        walker.exiting = true;
      } else {
        // continue along the segment that was planned for this node
        const nextSegment = network.segments[walker.nextSegmentId!];
        walker.targetNodeId =
          walker.targetNodeId === nextSegment.startNodeId
            ? nextSegment.endNodeId
            : nextSegment.startNodeId;
        walker.prevSegmentId = walker.currentSegmentId;
        walker.currentSegmentId = nextSegment.id;
        planNextSegment(walker, network);
      }
    }
  }
}

export function updateWalkers(
  walkers: Walker[],
  basemap: CityCell[][],
  routingNetwork: RoutingNetwork,
  originX: number,
  originY: number,
  delta: number
) {
  for (const walker of walkers) {
    if (walker.exiting) {
      // The head has left the map: the tail follows it out, shrinking toward the exit
      // at the same pace the head laid down dots (one per frame).
      walker.trail.pop();
      fadeTrail(walker, delta);
      continue;
    }

    advanceWalker(walker, routingNetwork, walker.speed * delta);

    const drawn = placeWalker(walker, routingNetwork).position;
    const currentCenter = tileCenter(drawn.x, drawn.y, originX, originY);

    walker.trail.unshift({ x: currentCenter.x, y: currentCenter.y, life: 1 });
    if (walker.trail.length > 120) {
      walker.trail.length = 120;
    }

    fadeTrail(walker, delta);
  }

  // Drop walkers whose tails have fully left the map.
  for (let i = walkers.length - 1; i >= 0; i -= 1) {
    if (walkers[i].exiting && walkers[i].trail.length === 0) {
      walkers.splice(i, 1);
    }
  }

  // Replace walkers that are leaving with new arrivals (exiting ones don't count).
  const active = walkers.filter((walker) => !walker.exiting).length;
  if (active < WALKER_COUNT) {
    // createWalkers colors by index, so recolor arrivals to keep the full palette in play.
    const arrivals = createWalkers(routingNetwork, originX, originY)
      .slice(0, WALKER_COUNT - active)
      .map((walker) => ({
        ...walker,
        color: WALKER_COLORS[Math.floor(Math.random() * WALKER_COLORS.length)],
      }));
    walkers.push(...arrivals);
  }

  return walkers;
}

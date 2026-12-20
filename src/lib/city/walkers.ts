import type { CityCell, Walker, RoutingNetwork } from "./city-types";
import { randomChoice } from "#lib/utilities.ts";
import { tileCenter, createWalkers, laneOffset } from "./city-renderer";
import { WALKER_COUNT } from "./city-generator";

/** How quickly (per second) walkers settle into their lane after a turn. */
const LANE_EASE = 10;

function fadeTrail(walker: Walker, delta: number) {
  for (let i = walker.trail.length - 1; i >= 0; i -= 1) {
    const dot = walker.trail[i];
    dot.life -= delta * 0.45;
    if (dot.life <= 0) {
      walker.trail.splice(i, 1);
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

    const targetNode = routingNetwork.nodes[walker.targetNodeId];
    const stepDistance = walker.speed * delta;
    const dx = targetNode.x - walker.x;
    const dy = targetNode.y - walker.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    // Drive on the right: ease into the lane on the right-hand side of the heading.
    if (distance > 0) {
      const lane = laneOffset(dx, dy);
      const ease = Math.min(1, delta * LANE_EASE);
      walker.laneX += (lane.x - walker.laneX) * ease;
      walker.laneY += (lane.y - walker.laneY) * ease;
    }

    walker.x += Math.sign(dx) * Math.min(stepDistance, distance);
    walker.y += Math.sign(dy) * Math.min(stepDistance, distance);

    if (walker.x === targetNode.x && walker.y === targetNode.y) {
      // is destination node an exit or entrance?
      if (targetNode.isExitOrEntrance) {
        // the head leaves the map; keep the walker until its tail has followed
        walker.exiting = true;
      } else {
        // find a new target node
        const segmentIdOptions = targetNode.routingSegmentIds.filter((segmentId) => {
          const segment = routingNetwork.segments[segmentId];
          return segment.id !== walker.currentSegmentId;
        });
        const nextSegment = routingNetwork.segments[randomChoice(segmentIdOptions)];
        walker.targetNodeId =
          walker.targetNodeId === nextSegment.startNodeId
            ? nextSegment.endNodeId
            : nextSegment.startNodeId;
        walker.currentSegmentId = nextSegment.id;
      }
    }

    const currentCenter = tileCenter(
      walker.x + walker.laneX,
      walker.y + walker.laneY,
      originX,
      originY
    );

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
    walkers.push(
      ...createWalkers(routingNetwork, originX, originY).slice(0, WALKER_COUNT - active)
    );
  }

  return walkers;
}

import type { CityCell, Walker, RoutingNetwork } from "./city-types";
import { randomChoice } from "#lib/utilities.ts";
import { tileCenter, createWalkers } from "./city-renderer";
import { WALKER_COUNT } from "./city-generator";

export function updateWalkers(
  walkers: Walker[],
  basemap: CityCell[][],
  routingNetwork: RoutingNetwork,
  originX: number,
  originY: number,
  delta: number
) {
  for (const walker of walkers) {
    const targetNode = routingNetwork.nodes[walker.targetNodeId];
    const stepDistance = walker.speed * delta;
    const dx = targetNode.x - walker.x;
    const dy = targetNode.y - walker.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    walker.x += Math.sign(dx) * Math.min(stepDistance, distance);
    walker.y += Math.sign(dy) * Math.min(stepDistance, distance);

    if (walker.x === targetNode.x && walker.y === targetNode.y) {
      // is destination node an exit or entrance?
      if (targetNode.isExitOrEntrance) {
        // remove walker
        walkers.splice(walkers.indexOf(walker), 1);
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

    const currentCenter = tileCenter(walker.x, walker.y, originX, originY);

    walker.trail.unshift({ x: currentCenter.x, y: currentCenter.y, life: 1 });
    if (walker.trail.length > 120) {
      walker.trail.length = 120;
    }

    for (let i = walker.trail.length - 1; i >= 0; i -= 1) {
      const dot = walker.trail[i];
      dot.life -= delta * 0.45;
      if (dot.life <= 0) {
        walker.trail.splice(i, 1);
      }
    }
  }

  if (walkers.length < WALKER_COUNT) {
    walkers.push(...createWalkers(routingNetwork, originX, originY));
  }

  return walkers;
}

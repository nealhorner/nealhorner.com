import { randomChoice, randomInt } from "#lib/utilities.ts";
import type {
  CityCell,
  CityForegroundElement,
  CityFeature,
  RoutingNode,
  RoutingSegment,
  RoutingNetwork,
} from "./city-types";

export const GRID_WIDTH = 12;
export const GRID_HEIGHT = 12;
export const WALKER_COUNT = 14;

function chooseBuildingColor(): string {
  const opacity = 0.8;
  return randomChoice([
    `rgba(148, 163, 184, ${opacity})`,
    `rgba(203, 213, 245, ${opacity})`,
    `rgba(241, 245, 249, ${opacity})`,
    `rgba(245, 203, 213, ${opacity})`,
  ]);
}

export const getRoadNeighbors = (basemap: CityCell[][], x: number, y: number) => {
  // Looks up right, down right, down left, up left
  const neighbors: { x: number; y: number }[] = [];
  const directions = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];

  for (const [dx, dy] of directions) {
    const nx = x + dx;
    const ny = y + dy;
    if (
      nx >= 0 &&
      ny >= 0 &&
      nx < GRID_WIDTH &&
      ny < GRID_HEIGHT &&
      basemap[ny][nx].feature === "road"
    ) {
      neighbors.push({ x: nx, y: ny });
    }
  }

  return neighbors;
};

function createGrove(
  x: number,
  y: number
): { background: CityCell; foreground: CityForegroundElement } {
  return {
    background: { feature: "grove" },
    foreground: {
      feature: "grove",
      x,
      y,
      groveCount: Math.floor(Math.random() * 2) + 1,
      height: 14 + Math.random() * 6,
    },
  };
}

function createPark(): CityCell {
  return { feature: "park" };
}

function createFountain(
  x: number,
  y: number
): { background: CityCell; foreground: CityForegroundElement } {
  return {
    background: { feature: "fountain" },
    foreground: { feature: "fountain", x, y, fountainAnimations: [] },
  };
}

function createBuilding(
  x: number,
  y: number,
  height: number
): { background: CityCell; foreground: CityForegroundElement } {
  return {
    background: { feature: "building" },
    foreground: { feature: "building", x, y, height, color: chooseBuildingColor() },
  };
}

export function createRoutingNetwork(cells: CityCell[][]): RoutingNetwork {
  const nodes: Record<string, RoutingNode> = {};
  const segments: Record<string, RoutingSegment> = {};
  const keyToNode = new Map<string, string>();
  const exploredSegments = new Set<string>(); // Track node pairs to avoid duplicate segments

  let nodeIdIncrement = 0;
  let segmentIdIncrement = 0;

  /**
   * Gets an existing routing node at the given coordinates, or creates a new one if it doesn't exist.
   * Maintains a mapping of coordinates to node IDs to ensure each coordinate has only one node.
   */
  function getOrCreateNode(x: number, y: number, isExitOrEntrance: boolean = false): RoutingNode {
    const key = `${x},${y}`;
    if (keyToNode.has(key)) {
      const nodeId = keyToNode.get(key)!;
      return nodes[nodeId];
    }

    const nodeId = nodeIdIncrement.toString();
    const node: RoutingNode = {
      id: nodeId,
      x,
      y,
      routingSegmentIds: [],
      isExitOrEntrance,
    };
    nodeIdIncrement += 1;
    nodes[nodeId] = node;
    keyToNode.set(key, nodeId);
    return node;
  }

  /**
   * Determines if a road cell at the given coordinates is a routing node.
   * A cell is a node if it's a dead end (1 neighbor), an intersection (3+ neighbors),
   * or a turn (2 neighbors that aren't in a straight line).
   */
  function isNode(x: number, y: number): boolean {
    const neighbors = getRoadNeighbors(cells, x, y);
    const neighborCount = neighbors.length;

    // Dead end (1 neighbor) is a node
    if (neighborCount === 1) {
      return true;
    }

    // Intersection (3+ neighbors) is a node
    if (neighborCount >= 3) {
      return true;
    }

    // Turn (2 neighbors that aren't in a straight line) is a node
    if (neighborCount === 2) {
      const [n1, n2] = neighbors;
      // Check if neighbors are in a straight line (same x or same y)
      return !(n1.x === n2.x || n1.y === n2.y);
    }

    return false;
  }

  /**
   * Follows a straight path from the starting coordinates until it reaches a routing node.
   * Returns the node at the end of the path, or null if the path is invalid or leads nowhere.
   * Uses the fromX/fromY parameters to avoid backtracking along the path.
   */
  function followPathToNode(
    startX: number,
    startY: number,
    fromX: number,
    fromY: number
  ): RoutingNode | null {
    let currentX = startX;
    let currentY = startY;
    let prevX = fromX;
    let prevY = fromY;

    // Follow the path until we reach a node
    while (true) {
      // Check if current position is a node
      if (isNode(currentX, currentY)) {
        return getOrCreateNode(currentX, currentY);
      }

      // Get neighbors (excluding the one we came from)
      const neighbors = getRoadNeighbors(cells, currentX, currentY);
      const nextNeighbor = neighbors.find((n) => !(n.x === prevX && n.y === prevY));

      // If no valid next neighbor, we've hit a dead end or invalid state
      if (!nextNeighbor) {
        return null;
      }

      // Move to next cell
      prevX = currentX;
      prevY = currentY;
      currentX = nextNeighbor.x;
      currentY = nextNeighbor.y;
    }
  }

  function createSegment(startNodeId: string, endNodeId: string): RoutingSegment {
    const segmentId = `segment_${segmentIdIncrement++}`;
    const segment: RoutingSegment = {
      id: segmentId,
      startNodeId,
      endNodeId,
    };
    segments[segmentId] = segment;
    return segment;
  }

  /**
   * Recursively crawls the road network starting from a given node.
   * For each neighbor of the node, follows the path to find the next node and creates a segment between them.
   * Then recursively continues from the discovered nodes to build the complete routing network.
   * Uses exploredSegments to prevent duplicate segment creation and infinite loops.
   */
  function crawlRoadNetwork(node: RoutingNode) {
    const neighbors = getRoadNeighbors(cells, node.x, node.y);

    // For each neighbor, follow the path to the next node
    for (const neighbor of neighbors) {
      // Create a unique key for this segment direction
      const segmentKey = `${node.id}:${neighbor.x},${neighbor.y}`;

      // Skip if we've already explored this direction from this node
      if (exploredSegments.has(segmentKey)) {
        continue;
      }
      exploredSegments.add(segmentKey);

      // Follow the path from this neighbor to find the next node
      const endNode = followPathToNode(neighbor.x, neighbor.y, node.x, node.y);

      if (endNode && endNode.id !== node.id) {
        // Create a segment key to check for duplicates (bidirectional)
        const nodePairKey1 = `${node.id}:${endNode.id}`;
        const nodePairKey2 = `${endNode.id}:${node.id}`;

        // Check if segment already exists
        if (!exploredSegments.has(nodePairKey1) && !exploredSegments.has(nodePairKey2)) {
          exploredSegments.add(nodePairKey1);
          exploredSegments.add(nodePairKey2);

          // Create the segment
          const segment = createSegment(node.id, endNode.id);
          node.routingSegmentIds.push(segment.id);
          endNode.routingSegmentIds.push(segment.id);

          // Recursively crawl from the end node
          crawlRoadNetwork(endNode);
        }
      }
    }
  }

  // First, identify all nodes in the network
  for (let y = 0; y < cells.length; y += 1) {
    for (let x = 0; x < cells[y].length; x += 1) {
      const cell = cells[y][x];
      if (cell.feature === "road" && isNode(x, y)) {
        getOrCreateNode(x, y);
      }
    }
  }

  // Then, recursively crawl from each node to build segments
  for (const nodeId in nodes) {
    crawlRoadNetwork(nodes[nodeId]);
  }

  // Add exit and entrance nodes
  for (const nodeId in nodes) {
    const node = nodes[nodeId];
    if (node.x === 0 && cells[node.y][1].feature === "road") {
      const newNode = getOrCreateNode(-0.5, node.y, true);
      const segment = createSegment(node.id, newNode.id);
      node.routingSegmentIds.push(segment.id);
      newNode.routingSegmentIds.push(segment.id);
    }
    if (node.x === GRID_WIDTH - 1 && cells[node.y][GRID_WIDTH - 2].feature === "road") {
      const newNode = getOrCreateNode(node.x + 0.5, node.y, true);
      const segment = createSegment(node.id, newNode.id);
      node.routingSegmentIds.push(segment.id);
      newNode.routingSegmentIds.push(segment.id);
    }
    if (node.y === 0 && cells[1][node.x].feature === "road") {
      const newNode = getOrCreateNode(node.x, -0.5, true);
      const segment = createSegment(node.id, newNode.id);
      node.routingSegmentIds.push(segment.id);
      newNode.routingSegmentIds.push(segment.id);
    }
    if (node.y === GRID_HEIGHT - 1 && cells[GRID_HEIGHT - 2][node.x].feature === "road") {
      const newNode = getOrCreateNode(node.x, node.y + 0.5, true);
      const segment = createSegment(node.id, newNode.id);
      node.routingSegmentIds.push(segment.id);
      newNode.routingSegmentIds.push(segment.id);
    }
  }

  return { nodes, segments };
}

function createRoad(): CityCell {
  return { feature: "road" };
}

export const generateCity = () => {
  const centerX = Math.floor(GRID_WIDTH / 2);
  const centerY = Math.floor(GRID_HEIGHT / 2);
  const basemap: CityCell[][] = Array.from({ length: GRID_HEIGHT }, () =>
    Array.from({ length: GRID_WIDTH }, () => ({
      feature: "park" as CityFeature,
    }))
  );
  const foreground: CityForegroundElement[] = [];
  let fountainCount = 0;

  const primaryAvenueX = centerX + randomInt(-2, 1);
  const primaryAvenueY = centerY + randomInt(-2, 1);
  const secondaryAvenuesX = [
    randomInt(0, primaryAvenueX - 3),
    randomInt(0, primaryAvenueX - 3),
    randomInt(primaryAvenueX + 3, GRID_WIDTH - 1),
    randomInt(primaryAvenueX + 3, GRID_WIDTH - 1),
  ];
  const secondaryAvenuesY = [
    randomInt(0, primaryAvenueY - 3),
    randomInt(0, primaryAvenueY - 3),
    randomInt(primaryAvenueY + 3, GRID_HEIGHT - 1),
    randomInt(primaryAvenueY + 3, GRID_HEIGHT - 1),
  ];

  // Generate the city cells
  for (let y = 0; y < GRID_HEIGHT; y += 1) {
    for (let x = 0; x < GRID_WIDTH; x += 1) {
      const distanceToCenter = Math.abs(x - centerX) + Math.abs(y - centerY);
      const isPrimaryAvenue = x === primaryAvenueX || y === primaryAvenueY;
      const isSecondaryRoad =
        (x === secondaryAvenuesX[0] && y < primaryAvenueY) ||
        (x === secondaryAvenuesX[1] && y > primaryAvenueY) ||
        (x === secondaryAvenuesX[2] && y < primaryAvenueY) ||
        (x === secondaryAvenuesX[3] && y > primaryAvenueY) ||
        (y === secondaryAvenuesY[0] && x < primaryAvenueX) ||
        (y === secondaryAvenuesY[1] && x > primaryAvenueX) ||
        (y === secondaryAvenuesY[2] && x < primaryAvenueX) ||
        (y === secondaryAvenuesY[3] && x > primaryAvenueX);

      if (isPrimaryAvenue || isSecondaryRoad) {
        basemap[y][x] = createRoad();
        continue;
      }

      if (distanceToCenter <= 4 && Math.random() > 0.75) {
        const element = createBuilding(x, y, 75 + Math.random() * 90);
        basemap[y][x] = element.background;
        foreground.push(element.foreground);
      } else if (distanceToCenter > 4 && Math.random() > 0.8) {
        const element = createBuilding(x, y, 40 + Math.random() * 40);
        basemap[y][x] = element.background;
        foreground.push(element.foreground);
      } else if (Math.random() > 0.4) {
        basemap[y][x] = createPark();
      } else if (Math.random() > 0.9 && fountainCount < 5) {
        const element = createFountain(x, y);
        basemap[y][x] = element.background;
        foreground.push(element.foreground);
        fountainCount += 1;
      } else {
        const element = createGrove(x, y);
        basemap[y][x] = element.background;
        foreground.push(element.foreground);
      }
    }
  }

  // Prune roads that are not connected to any other road
  for (let y = 0; y < GRID_HEIGHT; y += 1) {
    for (let x = 0; x < GRID_WIDTH; x += 1) {
      if (basemap[y][x].feature === "road") {
        const neighbors = getRoadNeighbors(basemap, x, y);
        if (neighbors.length === 0) {
          basemap[y][x] = createPark();
        } else if (neighbors.length === 1) {
          basemap[y][x].roadType = "dead-end";
          if (neighbors[0].x === x) {
            if (neighbors[0].y < y) {
              basemap[y][x].roadOrientation = "top-right";
            } else {
              basemap[y][x].roadOrientation = "bottom-left";
            }
          } else if (neighbors[0].y === y) {
            if (neighbors[0].x < x) {
              basemap[y][x].roadOrientation = "top-left";
            } else {
              basemap[y][x].roadOrientation = "bottom-right";
            }
          }
        } else if (neighbors.length === 2) {
          if (neighbors[0].x === neighbors[1].x || neighbors[0].y === neighbors[1].y) {
            basemap[y][x].roadType = "through-road";
            if (neighbors[0].x === x) {
              basemap[y][x].roadOrientation = "top-right";
            } else {
              basemap[y][x].roadOrientation = "bottom-right";
            }
          } else {
            basemap[y][x].roadType = "turn-only";
            if (neighbors[0].x > x && neighbors[0].y === y) {
              basemap[y][x].roadOrientation = "bottom-right";
            } else if (
              neighbors[0].x - 1 === neighbors[1].x &&
              neighbors[0].y === neighbors[1].y - 1
            ) {
              basemap[y][x].roadOrientation = "top-left";
            } else if (neighbors[0].y < y && neighbors[0].x === x) {
              basemap[y][x].roadOrientation = "top-right";
            } else if (neighbors[0].y > y && neighbors[0].x === x) {
              basemap[y][x].roadOrientation = "bottom-left";
            }
          }
        } else if (neighbors.length === 3) {
          basemap[y][x].roadType = "three-way-intersection";
          const hasTwoXNeighbors = neighbors.filter((n) => n.x === x).length === 2;

          if (hasTwoXNeighbors) {
            const thirdNeighbor = neighbors.find((n) => n.x !== x && n.y === y);
            if (thirdNeighbor?.x && thirdNeighbor.x > x) {
              basemap[y][x].roadOrientation = "bottom-right";
            } else {
              basemap[y][x].roadOrientation = "top-left";
            }
          } else {
            const thirdNeighbor = neighbors.find((n) => n.y !== y && n.x === x);
            if (thirdNeighbor?.y && thirdNeighbor.y > y) {
              basemap[y][x].roadOrientation = "bottom-left";
            } else {
              basemap[y][x].roadOrientation = "top-right";
            }
          }
        } else if (neighbors.length === 4) {
          basemap[y][x].roadType = "four-way-intersection";
          basemap[y][x].roadOrientation = "top-right";
        }
      }
    }
  }

  return { basemap, foreground };
};

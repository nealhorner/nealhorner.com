import { describe, expect, it } from "vitest";
import {
  GRID_HEIGHT,
  GRID_WIDTH,
  WALKER_COUNT,
  createRoutingNetwork,
  generateCity,
} from "./city-generator";
import {
  TILE_HEIGHT,
  TILE_WIDTH,
  createWalkers,
  drawnRoadSides,
  getExitSides,
  laneOffset,
  LANE_OFFSET,
  tileCenter,
  tileTop,
} from "./city-renderer";
import { updateWalkers } from "./walkers";

describe("tile geometry", () => {
  it("puts tile (0,0) at the origin", () => {
    expect(tileTop(0, 0, 100, 50)).toEqual({ x: 100, y: 50 });
  });
  it("moves right/down per isometric axes", () => {
    expect(tileTop(1, 0, 0, 0)).toEqual({ x: TILE_WIDTH / 2, y: TILE_HEIGHT / 2 });
    expect(tileTop(0, 1, 0, 0)).toEqual({ x: -TILE_WIDTH / 2, y: TILE_HEIGHT / 2 });
  });
  it("centers a tile half a tile below its top", () => {
    expect(tileCenter(0, 0, 0, 0)).toEqual({ x: 0, y: TILE_HEIGHT / 2 });
  });
});

describe("generateCity", () => {
  it("builds a full grid with only known features", () => {
    for (let run = 0; run < 25; run += 1) {
      const { basemap } = generateCity();
      expect(basemap).toHaveLength(GRID_HEIGHT);
      for (const row of basemap) {
        expect(row).toHaveLength(GRID_WIDTH);
        for (const cell of row) {
          expect(["building", "road", "park", "fountain", "grove"]).toContain(cell.feature);
        }
      }
    }
  });
  it("produces a routing network whose segments reference real nodes", () => {
    for (let run = 0; run < 25; run += 1) {
      const { basemap } = generateCity();
      const network = createRoutingNetwork(basemap);
      const nodeIds = new Set(Object.keys(network.nodes));
      expect(nodeIds.size).toBeGreaterThan(0);
      for (const segment of Object.values(network.segments)) {
        expect(nodeIds.has(segment.startNodeId)).toBe(true);
        expect(nodeIds.has(segment.endNodeId)).toBe(true);
      }
      for (const node of Object.values(network.nodes)) {
        for (const id of node.routingSegmentIds) expect(network.segments[id]).toBeDefined();
      }
    }
  });
});

describe("walkers", () => {
  const setup = () => {
    const network = createRoutingNetwork(generateCity().basemap);
    return { network, walkers: createWalkers(network, 0, 0) };
  };

  it("spawns WALKER_COUNT walkers at entrances heading to real nodes", () => {
    const { network, walkers } = setup();
    expect(walkers).toHaveLength(WALKER_COUNT);
    for (const walker of walkers) {
      expect(network.nodes[walker.targetNodeId]).toBeDefined();
      expect(walker.speed).toBeGreaterThan(0);
    }
  });

  it("keeps the population topped up and stays on valid nodes over time", () => {
    const { network, walkers } = setup();
    const basemap: never[][] = [];
    for (let frame = 0; frame < 600; frame += 1) {
      updateWalkers(walkers, basemap, network, 0, 0, 1 / 60);
      for (const walker of walkers) {
        expect(network.nodes[walker.targetNodeId]).toBeDefined();
        expect(Number.isFinite(walker.x) && Number.isFinite(walker.y)).toBe(true);
        expect(walker.trail.length).toBeLessThanOrEqual(120);
      }
    }
    expect(walkers.length).toBeGreaterThanOrEqual(WALKER_COUNT);
  });

  it("lets the tail follow the head out of the map instead of vanishing", () => {
    const { network, walkers } = setup();
    const exit = Object.values(network.nodes).find((node) => node.isExitOrEntrance)!;
    const trail = Array.from({ length: 30 }, (_, i) => ({ x: i, y: i, life: 1 }));
    const leaving = {
      ...walkers[0],
      id: 999,
      x: exit.x,
      y: exit.y,
      targetNodeId: exit.id,
      trail,
    };
    const all = [leaving];
    // Head arrives at the exit: the walker is kept, flagged as exiting.
    updateWalkers(all, [], network, 0, 0, 1 / 60);
    expect(all).toContain(leaving);
    expect(leaving.exiting).toBe(true);

    // The tail then shrinks frame by frame until the walker is gone.
    let previous = leaving.trail.length;
    expect(previous).toBeGreaterThan(0);
    for (let frame = 0; frame < 60 && all.includes(leaving); frame += 1) {
      updateWalkers(all, [], network, 0, 0, 1 / 60);
      if (all.includes(leaving)) {
        expect(leaving.trail.length).toBeLessThan(previous);
        previous = leaving.trail.length;
      }
    }
    expect(all).not.toContain(leaving);
    // Exiting walkers don't count toward the population: replacements arrive.
    expect(all.filter((walker) => !walker.exiting)).toHaveLength(WALKER_COUNT);
  });
});

describe("road exits", () => {
  it("finds an exit side for every exit routing node", () => {
    for (let run = 0; run < 25; run += 1) {
      const { basemap } = generateCity();
      const network = createRoutingNetwork(basemap);
      const exitNodes = Object.values(network.nodes).filter((n) => n.isExitOrEntrance);
      let exitSides = 0;
      for (let y = 0; y < GRID_HEIGHT; y += 1) {
        for (let x = 0; x < GRID_WIDTH; x += 1) {
          if (basemap[y][x].feature === "road") exitSides += getExitSides(basemap, x, y).length;
        }
      }
      expect(exitSides).toBe(exitNodes.length);
    }
  });

  it("knows which sides each road type already draws", () => {
    expect(drawnRoadSides("dead-end", "bottom-right")).toEqual(["bottom-right"]);
    expect(drawnRoadSides("through-road", "top-right")).toEqual(["top-right", "bottom-left"]);
    expect(drawnRoadSides("turn-only", "bottom-left")).toEqual(["bottom-left", "top-left"]);
    expect(drawnRoadSides("three-way-intersection", "top-left")).toEqual([
      "top-left",
      "top-right",
      "bottom-left",
    ]);
    expect(drawnRoadSides("four-way-intersection", "top-left")).toHaveLength(4);
  });
});

describe("right-hand drive", () => {
  it("keeps to the right of the heading", () => {
    // Heading east (+x) -> right is south (+y); heading south -> right is west (-x), etc.
    const east = laneOffset(1, 0);
    const south = laneOffset(0, 1);
    const west = laneOffset(-1, 0);
    const north = laneOffset(0, -1);
    expect(east).toEqual({ x: -0, y: LANE_OFFSET });
    expect(south).toEqual({ x: -LANE_OFFSET, y: 0 });
    expect(west).toEqual({ x: -0, y: -LANE_OFFSET });
    expect(north).toEqual({ x: LANE_OFFSET, y: 0 });
  });

  it("puts opposing traffic in opposite lanes", () => {
    const a = laneOffset(1, 0);
    const b = laneOffset(-1, 0);
    expect(a.y).toBe(-b.y);
  });

  it("settles walkers into the right-hand lane while they drive", () => {
    const network = createRoutingNetwork(generateCity().basemap);
    const walkers = createWalkers(network, 0, 0);
    for (let frame = 0; frame < 120; frame += 1) updateWalkers(walkers, [], network, 0, 0, 1 / 60);
    for (const walker of walkers.filter((w) => !w.exiting)) {
      expect(Math.abs(walker.laneX) + Math.abs(walker.laneY)).toBeLessThanOrEqual(
        LANE_OFFSET + 1e-9
      );
    }
  });
});

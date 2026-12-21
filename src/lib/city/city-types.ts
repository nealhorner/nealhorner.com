export type CityFeature = "building" | "road" | "park" | "fountain" | "grove";

export type RoadType =
  "four-way-intersection" | "three-way-intersection" | "turn-only" | "through-road" | "dead-end";

export type RoadOrientation = "top-right" | "bottom-right" | "bottom-left" | "top-left";

export type CityCell = {
  feature: CityFeature;
  roadType?: RoadType;
  roadOrientation?: RoadOrientation;
};

export type FountainAnimation = {
  time: number;
  vx: number;
  vy: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  color: string;
  opacity: number;
};

export type CityForegroundElement = {
  feature: "building" | "grove" | "fountain";
  x: number;
  y: number;
  height?: number;
  color?: string;
  groveCount?: number;
  fountainAnimations?: FountainAnimation[];
};

type TrailDot = {
  x: number;
  y: number;
  life: number;
};

export type Walker = {
  id: number;
  x: number;
  y: number;
  targetNodeId: string;
  currentSegmentId?: string;
  speed: number;
  /** Segment the walker will take after reaching its target node (planned ahead for turns). */
  nextSegmentId?: string;
  /** Segment the walker just came from, used to round the corner it just turned. */
  prevSegmentId?: string;
  /** True once the head has left the map; the tail keeps following it out. */
  exiting?: boolean;
  trail: TrailDot[];
  color: string;
};

export type RoutingNode = {
  id: string;
  x: number;
  y: number;
  routingSegmentIds: string[];
  isExitOrEntrance: boolean;
};

export type RoutingSegment = {
  id: string;
  startNodeId: string;
  endNodeId: string;
};

export type RoutingNetwork = {
  nodes: Record<string, RoutingNode>;
  segments: Record<string, RoutingSegment>;
};

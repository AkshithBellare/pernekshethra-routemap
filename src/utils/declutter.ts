import { MAP_NODES, NODES_BY_ID, DESTINATION_ID, type MapNode, type NodeTier } from '../data/nodes';
import { MAP_EDGES } from '../data/edges';

/**
 * Small-screen level of detail. Landmarks, labels and distance badges keep a
 * readable on-screen size at every zoom, so at low zoom they would overlap.
 * This places them greedily by importance and hides whatever does not fit.
 */

/** Landmark art size in CSS px. Must match the `.is-compact` sizes in index.css. */
const ART: Record<NodeTier, number> = { destination: 84, hub: 60, city: 52, junction: 42 };
const TIER_RANK: Record<NodeTier, number> = { destination: 1, hub: 3, city: 4, junction: 5 };
const LABEL_H = 25;

export interface Box {
  l: number;
  t: number;
  r: number;
  b: number;
}

export interface MapDetail {
  /** Places drawn as a small dot instead of landmark art */
  dots: Set<string>;
  /** Places whose name is visible */
  labels: Set<string>;
  /** Roads whose distance badge is visible */
  badges: Set<string>;
}

const overlaps = (a: Box, boxes: Box[]) =>
  boxes.some((b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t);

/**
 * @param scale  camera scale
 * @param unit   on-screen size of one landmark CSS px (camera scale x icon scale)
 */
export function computeDetail(
  scale: number,
  unit: number,
  selectedId: string | null,
  routeNodeIds: string[],
  routeEdgeIds: string[],
): MapDetail {
  const onRoute = new Set(routeNodeIds);
  const rank = (id: string) => {
    if (id === selectedId) return 0;
    const tier = TIER_RANK[NODES_BY_ID[id].tier];
    return onRoute.has(id) ? Math.min(tier, 2) : tier;
  };
  const nodes = [...MAP_NODES].sort((a, b) => rank(a.id) - rank(b.id));

  const dots = new Set<string>();
  const artBoxes: Box[] = [];
  for (const node of nodes) {
    const size = ART[node.tier] * unit;
    const x = node.x * scale;
    const y = node.y * scale;
    // Slightly smaller than the art: its corners are empty, so a light overlap looks fine.
    // The bottom must stay above the place's own label.
    const box = { l: x - size * 0.36, t: y - size * 0.68, r: x + size * 0.36, b: y + size * 0.06 };
    const required = node.id === selectedId || node.id === DESTINATION_ID;
    if (!required && overlaps(box, artBoxes)) dots.add(node.id);
    else artBoxes.push(box);
  }

  const labels = new Set<string>();
  const taken = [...artBoxes];
  for (const node of nodes) {
    if (dots.has(node.id)) continue;
    const size = ART[node.tier] * unit;
    const halfW = labelHalfWidth(node, unit);
    const x = node.x * scale;
    const top = node.y * scale + size * 0.18 - 4 * unit;
    const box = { l: x - halfW, t: top, r: x + halfW, b: top + LABEL_H * unit };
    const required = node.id === selectedId || node.id === DESTINATION_ID;
    if (!required && overlaps(box, taken)) continue;
    labels.add(node.id);
    taken.push(box);
  }

  const badges = new Set<string>();
  const active = new Set(routeEdgeIds);
  const edges = [...MAP_EDGES].sort((a, b) => Number(active.has(b.id)) - Number(active.has(a.id)));
  for (const edge of edges) {
    const { x, y } = badgePosition(edge);
    const box = {
      l: x * scale - 34 * unit,
      t: y * scale - 13 * unit,
      r: x * scale + 34 * unit,
      b: y * scale + 13 * unit,
    };
    if (overlaps(box, taken)) continue;
    badges.add(edge.id);
    taken.push(box);
  }

  return { dots, labels, badges };
}

function labelHalfWidth(node: MapNode, unit: number): number {
  // The destination label uses a larger font and padding
  const perChar = node.id === DESTINATION_ID ? 8.4 : 7.6;
  return ((node.shortName ?? node.name).length * perChar + 34) * unit * 0.5;
}

/** Screen box of a whole route, artwork and end labels included, for a camera at (0, 0). */
export function routeBounds(nodeIds: string[], selectedId: string, scale: number, unit: number): Box {
  const box = { l: Infinity, t: Infinity, r: -Infinity, b: -Infinity };
  for (const id of nodeIds) {
    const node = NODES_BY_ID[id];
    const size = ART[node.tier] * unit;
    const isEnd = id === selectedId || id === DESTINATION_ID;
    // Selected labels are drawn 6% larger
    const halfW = isEnd ? Math.max(size / 2, labelHalfWidth(node, unit) * 1.06) : size / 2;
    const x = node.x * scale;
    const y = node.y * scale;
    box.l = Math.min(box.l, x - halfW);
    box.r = Math.max(box.r, x + halfW);
    box.t = Math.min(box.t, y - size * 0.82);
    box.b = Math.max(box.b, y + size * 0.18 + (isEnd ? LABEL_H * unit : 0));
  }
  return box;
}

export function badgePosition(edge: (typeof MAP_EDGES)[number]): { x: number; y: number } {
  const from = NODES_BY_ID[edge.from];
  const to = NODES_BY_ID[edge.to];
  return {
    x: (from.x + to.x) / 2 + (edge.labelOffset?.dx ?? 0) * 1.45,
    y: (from.y + to.y) / 2 + (edge.labelOffset?.dy ?? 0) * 1.45,
  };
}

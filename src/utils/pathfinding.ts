import { MAP_EDGES, type MapEdge } from '../data/edges';
import { DESTINATION_ID, NODES_BY_ID } from '../data/nodes';

export interface RouteStep {
  from: string;
  to: string;
  edgeId: string;
  distanceKm: number;
  label: string;
  roadType: MapEdge['roadType'];
}

export interface RouteResult {
  nodeIds: string[];
  edgeIds: string[];
  steps: RouteStep[];
  totalDistanceKm: number;
  estimatedMinutes: number;
  viaLabel: string;
}

interface AdjacencyEntry {
  to: string;
  edge: MapEdge;
}

function buildAdjacency(excludedEdgeIds: Set<string> = new Set()): Map<string, AdjacencyEntry[]> {
  const adj = new Map<string, AdjacencyEntry[]>();
  for (const edge of MAP_EDGES) {
    if (excludedEdgeIds.has(edge.id)) continue;
    if (!adj.has(edge.from)) adj.set(edge.from, []);
    if (!adj.has(edge.to)) adj.set(edge.to, []);
    adj.get(edge.from)!.push({ to: edge.to, edge });
    adj.get(edge.to)!.push({ to: edge.from, edge });
  }
  return adj;
}

function estimateMinutes(steps: RouteStep[]): number {
  let minutes = 0;
  for (const s of steps) {
    const speedKmh = s.roadType === 'national' ? 52 : s.roadType === 'state' ? 42 : 30;
    minutes += (s.distanceKm / speedKmh) * 60;
  }
  return Math.max(2, Math.round(minutes));
}

function formatVia(nodeIds: string[]): string {
  const middle = nodeIds.slice(1, -1).filter((id) => id !== 'perne_bus_stop');
  if (middle.length === 0) return 'Direct approach via Perne Bus Stop';
  const names = middle.map((id) => NODES_BY_ID[id]?.shortName ?? NODES_BY_ID[id]?.name ?? id);
  if (names.length <= 3) return `via ${names.join(' → ')}`;
  return `via ${names[0]} → ${names[Math.floor(names.length / 2)]} → ${names[names.length - 1]}`;
}

export function findShortestRoute(
  startId: string,
  endId: string = DESTINATION_ID,
  excludedEdgeIds: Set<string> = new Set(),
): RouteResult | null {
  if (startId === endId) {
    return {
      nodeIds: [endId],
      edgeIds: [],
      steps: [],
      totalDistanceKm: 0,
      estimatedMinutes: 0,
      viaLabel: 'Destination',
    };
  }

  const adj = buildAdjacency(excludedEdgeIds);
  const dist = new Map<string, number>();
  const prev = new Map<string, { node: string; edge: MapEdge }>();
  const visited = new Set<string>();

  dist.set(startId, 0);

  while (true) {
    let current: string | null = null;
    let bestDist = Infinity;

    for (const [nodeId, d] of dist.entries()) {
      if (!visited.has(nodeId) && d < bestDist) {
        bestDist = d;
        current = nodeId;
      }
    }

    if (current === null || current === endId) break;
    visited.add(current);

    for (const { to, edge } of adj.get(current) ?? []) {
      if (visited.has(to)) continue;
      const alt = bestDist + edge.distanceKm;
      if (alt < (dist.get(to) ?? Infinity)) {
        dist.set(to, alt);
        prev.set(to, { node: current, edge });
      }
    }
  }

  if (!prev.has(endId)) return null;

  const nodeIds: string[] = [];
  const edgeIds: string[] = [];
  const steps: RouteStep[] = [];

  let cursor = endId;
  while (cursor !== startId) {
    const entry = prev.get(cursor)!;
    nodeIds.unshift(cursor);
    edgeIds.unshift(entry.edge.id);
    steps.unshift({
      from: entry.node,
      to: cursor,
      edgeId: entry.edge.id,
      distanceKm: entry.edge.distanceKm,
      label: entry.edge.label,
      roadType: entry.edge.roadType,
    });
    cursor = entry.node;
  }
  nodeIds.unshift(startId);

  const totalDistanceKm = Math.round((dist.get(endId) ?? 0) * 10) / 10;

  return {
    nodeIds,
    edgeIds,
    steps,
    totalDistanceKm,
    estimatedMinutes: estimateMinutes(steps),
    viaLabel: formatVia(nodeIds),
  };
}

/**
 * Returns up to 3 meaningfully distinct possible routes from startId to Perne Kshetra.
 */
export function findRoutesToPerne(startId: string): RouteResult[] {
  const primary = findShortestRoute(startId, DESTINATION_ID);
  if (!primary || primary.steps.length === 0) return primary ? [primary] : [];

  const seenKeys = new Set<string>([primary.nodeIds.join('>')]);
  const candidates: RouteResult[] = [];

  // Single-edge exclusions from primary route
  for (const edgeId of primary.edgeIds) {
    if (edgeId === 'loc-pernebus-perne') continue;
    const alt = findShortestRoute(startId, DESTINATION_ID, new Set([edgeId]));
    if (!alt) continue;
    const key = alt.nodeIds.join('>');
    if (seenKeys.has(key)) continue;
    if (alt.totalDistanceKm <= primary.totalDistanceKm * 1.55 + 15) {
      seenKeys.add(key);
      candidates.push(alt);
    }
  }

  // Also check a second-order alternate if we only found 1 candidate
  if (candidates.length === 1) {
    const second = candidates[0];
    for (const e1 of primary.edgeIds) {
      if (e1 === 'loc-pernebus-perne') continue;
      for (const e2 of second.edgeIds) {
        if (e2 === 'loc-pernebus-perne' || e2 === e1) continue;
        const alt = findShortestRoute(startId, DESTINATION_ID, new Set([e1, e2]));
        if (!alt) continue;
        const key = alt.nodeIds.join('>');
        if (seenKeys.has(key)) continue;
        if (alt.totalDistanceKm <= primary.totalDistanceKm * 1.65 + 18) {
          seenKeys.add(key);
          candidates.push(alt);
        }
      }
    }
  }

  candidates.sort((a, b) => a.totalDistanceKm - b.totalDistanceKm);
  return [primary, ...candidates.slice(0, 2)];
}

export function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return Number.isInteger(km) ? `${km} km` : `${km.toFixed(1)} km`;
}

export function formatDistanceFromPerne(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} meters from Perne`;
  const val = Number.isInteger(km) ? `${km}` : km.toFixed(1);
  return `${val} kms from Perne`;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `~${minutes} min`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins === 0 ? `~${hrs} hr` : `~${hrs} hr ${mins} min`;
}

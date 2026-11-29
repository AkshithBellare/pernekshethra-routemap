import React, { useRef, useState, useCallback, useEffect } from 'react';
import {
  Plus,
  Minus,
  RotateCcw,
  Crosshair,
  ExternalLink,
  X,
  Clock,
  Route,
} from 'lucide-react';
import {
  MAP_NODES,
  NODES_BY_ID,
  DESTINATION_ID,
  WORLD_W,
  WORLD_H,
} from '../data/nodes';
import { MAP_EDGES } from '../data/edges';
import {
  type RouteResult,
  formatDistance,
  formatDistanceFromPerne,
  formatDuration,
} from '../utils/pathfinding';
import { playZoomTick, playLandmarkSound } from '../utils/sounds';
import { IsometricIcon } from './icons/IsometricIcons';

interface RouteMapProps {
  activeNodeId: string | null;
  routes: RouteResult[];
  selectedRouteIndex: number;
  onSelectNode: (nodeId: string | null) => void;
  onSelectRouteIndex: (index: number) => void;
}

interface Camera {
  x: number;
  y: number;
  scale: number;
}

export const RouteMap: React.FC<RouteMapProps> = ({
  activeNodeId,
  routes,
  selectedRouteIndex,
  onSelectNode,
  onSelectRouteIndex,
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [camera, setCamera] = useState<Camera>({ x: 0, y: 0, scale: 0.65 });
  const [isDragging, setIsDragging] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [jumpTick, setJumpTick] = useState<{ id: string; key: number } | null>(null);

  const dragRef = useRef<{ startX: number; startY: number; camX: number; camY: number } | null>(null);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{
    dist: number;
    midX: number;
    midY: number;
    camX: number;
    camY: number;
    scale: number;
  } | null>(null);
  const didDragRef = useRef(false);

  const activeNode = activeNodeId ? NODES_BY_ID[activeNodeId] : null;
  const destinationNode = NODES_BY_ID[DESTINATION_ID];
  const activeRoute = routes[selectedRouteIndex] ?? null;
  const alternateRoutes = routes.filter((_, idx) => idx !== selectedRouteIndex);

  const activeEdgeSet = new Set(activeRoute?.edgeIds ?? []);
  const hasRoute = Boolean(activeRoute && activeRoute.edgeIds.length > 0);

  const getMinScale = useCallback(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const fit = Math.min((vw - 16) / WORLD_W, (vh - 100) / WORLD_H);
    return Math.max(0.12, Math.min(0.32, fit * 0.88));
  }, []);

  const computeFitCamera = useCallback((): Camera => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isMobile = vw < 720;
    const padX = isMobile ? 16 : 56;
    const padY = isMobile ? 110 : 72;
    const rawScale = Math.min((vw - padX) / WORLD_W, (vh - padY) / WORLD_H, 1.0);
    const clamped = Math.max(0.13, Math.min(rawScale, 1.05));
    const x = (vw - WORLD_W * clamped) / 2;
    const y = (vh - WORLD_H * clamped) / 2 + (isMobile ? 16 : 12);
    return { x, y, scale: clamped };
  }, []);

  // Center & fit on initial mount and window resize
  useEffect(() => {
    setCamera(computeFitCamera());
    const onResize = () => setCamera(computeFitCamera());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [computeFitCamera]);

  // Trigger subtle bounce feedback when tapping a place — NO camera zoom-in!
  useEffect(() => {
    if (!activeNode) return;
    setJumpTick({ id: activeNode.id, key: Date.now() });
  }, [activeNode]);

  const handleRecenter = useCallback(() => {
    playZoomTick(false);
    setCamera(computeFitCamera());
  }, [computeFitCamera]);

  const handleFocusPerne = useCallback(() => {
    setHasInteracted(true);
    playLandmarkSound(DESTINATION_ID);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const targetScale = vw < 720 ? 0.86 : 1.08;
    setCamera({
      x: vw * 0.5 - (destinationNode.x + 80) * targetScale,
      y: vh * 0.5 - (destinationNode.y + 40) * targetScale,
      scale: targetScale,
    });
  }, [destinationNode]);

  const zoomAtCenter = useCallback(
    (factor: number) => {
      setHasInteracted(true);
      playZoomTick(factor > 1);
      const minScale = getMinScale();
      setCamera((prev) => {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const nextScale = Math.min(2.2, Math.max(minScale, Number((prev.scale * factor).toFixed(3))));
        const ratio = nextScale / prev.scale;
        return {
          scale: nextScale,
          x: vw / 2 - (vw / 2 - prev.x) * ratio,
          y: vh / 2 - (vh / 2 - prev.y) * ratio,
        };
      });
    },
    [getMinScale],
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, a, .place-sheet')) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2) {
      // Begin two-finger pinch-to-zoom
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      pinchRef.current = {
        dist: Math.max(10, dist),
        midX,
        midY,
        camX: camera.x,
        camY: camera.y,
        scale: camera.scale,
      };
      dragRef.current = null;
      setIsDragging(true);
      didDragRef.current = true;
      setHasInteracted(true);
      return;
    }

    setIsDragging(true);
    didDragRef.current = false;
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      camX: camera.x,
      camY: camera.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2 && pinchRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const minScale = getMinScale();
      const nextScale = Math.min(
        2.2,
        Math.max(minScale, pinchRef.current.scale * (dist / pinchRef.current.dist)),
      );
      const ratio = nextScale / pinchRef.current.scale;
      setCamera({
        scale: nextScale,
        x: midX - (pinchRef.current.midX - pinchRef.current.camX) * ratio,
        y: midY - (pinchRef.current.midY - pinchRef.current.camY) * ratio,
      });
      return;
    }

    if (!isDragging || !dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      didDragRef.current = true;
      setHasInteracted(true);
    }
    setCamera((prev) => ({
      ...prev,
      x: dragRef.current!.camX + dx,
      y: dragRef.current!.camY + dy,
    }));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchRef.current = null;
    }
    if (pointersRef.current.size === 1) {
      const remaining = Array.from(pointersRef.current.values())[0];
      dragRef.current = {
        startX: remaining.x,
        startY: remaining.y,
        camX: camera.x,
        camY: camera.y,
      };
      return;
    }
    setIsDragging(false);
    dragRef.current = null;
    // Reset didDragRef on the next frame so it only suppresses the immediate
    // synthetic click after a real drag and never blocks subsequent landmark taps.
    if (didDragRef.current) {
      requestAnimationFrame(() => {
        didDragRef.current = false;
      });
    }
  };

  // Safety net: clear any stale touch/pointer state if pointer is released outside viewport
  useEffect(() => {
    const clearStalePointers = (e: PointerEvent) => {
      if (pointersRef.current.has(e.pointerId)) {
        pointersRef.current.delete(e.pointerId);
        if (pointersRef.current.size < 2) pinchRef.current = null;
        if (pointersRef.current.size === 0) {
          setIsDragging(false);
          dragRef.current = null;
          requestAnimationFrame(() => {
            didDragRef.current = false;
          });
        }
      }
    };
    window.addEventListener('pointerup', clearStalePointers);
    window.addEventListener('pointercancel', clearStalePointers);
    return () => {
      window.removeEventListener('pointerup', clearStalePointers);
      window.removeEventListener('pointercancel', clearStalePointers);
    };
  }, []);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setHasInteracted(true);
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      const minScale = getMinScale();
      setCamera((prev) => {
        const nextScale = Math.min(2.2, Math.max(minScale, Number((prev.scale * factor).toFixed(3))));
        const ratio = nextScale / prev.scale;
        return {
          scale: nextScale,
          x: e.clientX - (e.clientX - prev.x) * ratio,
          y: e.clientY - (e.clientY - prev.y) * ratio,
        };
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [getMinScale]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (didDragRef.current) return;
    if ((e.target as HTMLElement).closest('.landmark, .place-sheet, #map-controls')) return;
    if (activeNodeId) onSelectNode(null);
  };

  const handleLandmarkClick = (nodeId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    didDragRef.current = false;
    setHasInteracted(true);
    onSelectNode(nodeId === activeNodeId ? null : nodeId);
  };

  const iconScale = Math.max(0.84, Math.min(1.42, 0.9 / Math.pow(camera.scale, 0.24)));

  const googleMapsUrl =
    activeNode && activeNode.id !== DESTINATION_ID
      ? `https://www.google.com/maps/dir/?api=1&origin=${activeNode.lat},${activeNode.lng}&destination=${destinationNode.lat},${destinationNode.lng}&travelmode=driving`
      : `https://www.google.com/maps/search/?api=1&query=${destinationNode.lat},${destinationNode.lng}`;

  return (
    <>
      <main
        ref={viewportRef}
        className={`map-viewport ${isDragging ? 'is-dragging' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onClick={handleCanvasClick}
      >
        <div
          id="map-world"
          className="map-world"
          style={{
            width: WORLD_W,
            height: WORLD_H,
            transform: `translate3d(${camera.x}px, ${camera.y}px, 0) scale(${camera.scale})`,
            transition: isDragging ? 'none' : 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
            ['--icon-scale' as string]: iconScale,
          }}
        >
          {/* ── LAYER 1: LIVING CARTOGRAPHIC SVG TERRAIN & ROADS ──────────── */}
          <svg
            className="town-base-svg"
            viewBox={`0 0 ${WORLD_W} ${WORLD_H}`}
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="landGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--map-land-a)" />
                <stop offset="50%" stopColor="var(--map-land-b)" />
                <stop offset="100%" stopColor="var(--map-land-c)" />
              </linearGradient>
              <linearGradient id="coastWater" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="var(--map-water)" stopOpacity="0.92" />
                <stop offset="70%" stopColor="var(--map-water)" stopOpacity="0.48" />
                <stop offset="100%" stopColor="var(--map-water)" stopOpacity="0" />
              </linearGradient>
              <filter id="routeAura" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="7" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Full-bleed Base Terrain */}
            <rect x="-1400" y="-1200" width={WORLD_W + 2800} height={WORLD_H + 2400} fill="url(#landGrad)" />

            {/* Soft Rolling Hills */}
            <g className="map-hills" fill="var(--map-hill)" opacity="0.62">
              <ellipse cx="1640" cy="400" rx="280" ry="130" />
              <ellipse cx="1880" cy="780" rx="310" ry="155" />
              <ellipse cx="1640" cy="1180" rx="290" ry="145" />
              <ellipse cx="1180" cy="1180" rx="230" ry="110" />
              <ellipse cx="830" cy="340" rx="210" ry="95" />
            </g>

            {/* Kasaragod / Perne Sacred Core Glow Zone */}
            <ellipse
              cx="545"
              cy="1210"
              rx="390"
              ry="315"
              fill="var(--map-town-core)"
              opacity="0.62"
              stroke="var(--map-boundary)"
              strokeWidth="3"
              strokeDasharray="14 12"
            />

            {/* Arabian Sea (full-bleed) */}
            <path
              d="M-1400 -1200 L190 -1200 L190 0 Q160 390 185 780 Q200 1160 172 1480 L188 1750 L188 2950 L-1400 2950 Z"
              fill="url(#coastWater)"
            />
            <g stroke="var(--map-water-ripple)" strokeWidth="2.5" fill="none" opacity="0.55">
              <path d="M36 420 Q62 408 88 420 T140 420" />
              <path d="M26 860 Q52 848 78 860 T130 860" />
              <path d="M40 1320 Q66 1308 92 1320 T144 1320" />
            </g>

            {/* Kerala <-> Karnataka State Border */}
            <path
              d="M180 845 Q460 865 730 905 T1040 970 Q1175 1115 1235 1350 T1340 1710"
              fill="none"
              stroke="var(--map-boundary)"
              strokeWidth="3.2"
              strokeDasharray="12 10"
              opacity="0.72"
            />

            {/* Region Labels */}
            <text
              x="76"
              y="880"
              transform="rotate(-90 76 880)"
              textAnchor="middle"
              className="region-label"
            >
              ARABIAN SEA
            </text>
            <text x="560" y="832" className="region-label">
              KARNATAKA
            </text>
            <text x="560" y="924" className="region-label region-kerala">
              KERALA · KASARAGOD
            </text>
            <text
              x="2115"
              y="910"
              transform="rotate(-90 2115 910)"
              textAnchor="middle"
              className="region-label"
            >
              WESTERN GHATS
            </text>

            {/* NH 66 North & South continuations */}
            <g>
              <line x1="260" y1="60" x2="260" y2="185" stroke="var(--map-road-edge)" strokeWidth="28" strokeLinecap="round" />
              <line x1="260" y1="60" x2="260" y2="185" stroke="var(--map-road-main)" strokeWidth="22" strokeLinecap="round" />
              <line x1="260" y1="60" x2="260" y2="185" stroke="var(--road-nh-dash)" strokeWidth="3.5" strokeDasharray="14 14" />

              <line x1="260" y1="1525" x2="260" y2="1690" stroke="var(--map-road-edge)" strokeWidth="28" strokeLinecap="round" />
              <line x1="260" y1="1525" x2="260" y2="1690" stroke="var(--map-road-main)" strokeWidth="22" strokeLinecap="round" />
              <line x1="260" y1="1525" x2="260" y2="1690" stroke="var(--road-nh-dash)" strokeWidth="3.5" strokeDasharray="14 14" />
            </g>

            {/* ── LAYERED CASED WHITE ROADS ─────────────────────────────── */}
            <g>
              {MAP_EDGES.map((edge) => {
                const from = NODES_BY_ID[edge.from];
                const to = NODES_BY_ID[edge.to];
                if (!from || !to) return null;
                const w = edge.roadType === 'national' ? 28 : edge.roadType === 'state' ? 20 : 15;
                return (
                  <line
                    key={`case-${edge.id}`}
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    stroke="var(--map-road-edge)"
                    strokeWidth={w}
                    strokeLinecap="round"
                  />
                );
              })}
            </g>

            <g>
              {MAP_EDGES.map((edge) => {
                const from = NODES_BY_ID[edge.from];
                const to = NODES_BY_ID[edge.to];
                if (!from || !to) return null;
                const w = edge.roadType === 'national' ? 22 : edge.roadType === 'state' ? 15 : 10.5;
                return (
                  <line
                    key={`fill-${edge.id}`}
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    stroke={edge.roadType === 'local' ? 'var(--map-road-sub)' : 'var(--map-road-main)'}
                    strokeWidth={w}
                    strokeLinecap="round"
                  />
                );
              })}
            </g>

            <g>
              {MAP_EDGES.map((edge) => {
                const from = NODES_BY_ID[edge.from];
                const to = NODES_BY_ID[edge.to];
                if (!from || !to) return null;
                const dashColor =
                  edge.roadType === 'national'
                    ? 'var(--road-nh-dash)'
                    : edge.roadType === 'state'
                      ? 'var(--road-sh-dash)'
                      : 'var(--road-loc-dash)';
                return (
                  <line
                    key={`dash-${edge.id}`}
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    stroke={dashColor}
                    strokeWidth={edge.roadType === 'national' ? 3.5 : 2.6}
                    strokeDasharray={edge.roadType === 'national' ? '14 14' : '10 12'}
                    strokeLinecap="round"
                  />
                );
              })}
            </g>

            {/* ── POSSIBLE ALTERNATE ROUTES (soft dashed green overlay) ─── */}
            {alternateRoutes.length > 0 && (
              <g opacity="0.72">
                {alternateRoutes.map((altRoute, altIdx) =>
                  altRoute.steps.map((step) => {
                    if (activeEdgeSet.has(step.edgeId)) return null;
                    const from = NODES_BY_ID[step.from];
                    const to = NODES_BY_ID[step.to];
                    if (!from || !to) return null;
                    return (
                      <line
                        key={`alt-${altIdx}-${step.edgeId}`}
                        x1={from.x}
                        y1={from.y}
                        x2={to.x}
                        y2={to.y}
                        stroke="#2d8a5e"
                        strokeWidth={9}
                        strokeLinecap="round"
                        strokeDasharray="16 14"
                      />
                    );
                  }),
                )}
              </g>
            )}

            {/* ── SELECTED ROUTE (glowing golden animated flow to Perne) ── */}
            {hasRoute && activeRoute && (
              <g>
                {activeRoute.steps.map((step) => {
                  const from = NODES_BY_ID[step.from];
                  const to = NODES_BY_ID[step.to];
                  if (!from || !to) return null;
                  return (
                    <g key={`glow-${step.edgeId}`}>
                      <line
                        x1={from.x}
                        y1={from.y}
                        x2={to.x}
                        y2={to.y}
                        stroke="#ffd166"
                        strokeWidth={19}
                        strokeLinecap="round"
                        opacity="0.58"
                        filter="url(#routeAura)"
                      />
                      <line
                        x1={from.x}
                        y1={from.y}
                        x2={to.x}
                        y2={to.y}
                        stroke="#c96b12"
                        strokeWidth={8.5}
                        strokeLinecap="round"
                      />
                      <line
                        x1={from.x}
                        y1={from.y}
                        x2={to.x}
                        y2={to.y}
                        stroke="#fffdf2"
                        strokeWidth={3.5}
                        strokeLinecap="round"
                        strokeDasharray="12 14"
                        className="route-flow-dash"
                      />
                    </g>
                  );
                })}
              </g>
            )}

            {/* Distance Badges */}
            <g>
              {MAP_EDGES.map((edge) => {
                const from = NODES_BY_ID[edge.from];
                const to = NODES_BY_ID[edge.to];
                if (!from || !to) return null;
                const isActive = activeEdgeSet.has(edge.id);
                const mx = (from.x + to.x) / 2 + (edge.labelOffset?.dx ?? 0) * 1.45;
                const my = (from.y + to.y) / 2 + (edge.labelOffset?.dy ?? 0) * 1.45;
                return (
                  <g key={`km-${edge.id}`} transform={`translate(${mx}, ${my})`}>
                    <rect
                      x={-34}
                      y={-13}
                      width={68}
                      height={26}
                      rx={13}
                      fill={isActive ? 'var(--accent)' : 'var(--label-bg)'}
                      stroke={isActive ? '#ffd166' : 'var(--line)'}
                      strokeWidth={isActive ? 2 : 1.5}
                    />
                    <text
                      x={0}
                      y={4.5}
                      textAnchor="middle"
                      fontSize="13"
                      fontWeight="700"
                      fill={isActive ? 'var(--accent-ink)' : 'var(--ink-2)'}
                    >
                      {edge.label}
                    </text>
                  </g>
                );
              })}
            </g>

            {/* Ambient Birds */}
            <g className="map-birds" stroke="var(--map-bird)" strokeWidth="2.4" fill="none" opacity="0.45">
              <path d="M510 310 q8 -8 16 0 q8 -8 16 0" />
              <path d="M548 332 q6 -6 12 0 q6 -6 12 0" />
              <path d="M1610 680 q8 -8 16 0 q8 -8 16 0" />
            </g>
          </svg>

          {/* ── LAYER 2: 28 FLOATING 2.5D ISOMETRIC LANDMARK BUTTONS ─────── */}
          <div className="landmarks-layer">
            {MAP_NODES.map((node, idx) => {
              const isSelected = node.id === activeNodeId;
              const isDestination = node.id === DESTINATION_ID;
              const isJumping = jumpTick?.id === node.id;

              return (
                <button
                  key={node.id}
                  type="button"
                  className={`landmark tier-${node.tier} ${isSelected ? 'is-selected' : ''} ${isDestination ? 'is-destination' : ''}`}
                  style={{
                    left: node.x,
                    top: node.y,
                    ['--delay' as string]: `${(idx % 8) * 0.25}s`,
                  }}
                  onClick={(e) => handleLandmarkClick(node.id, e)}
                  aria-label={`${node.name}, ${node.district}, ${node.state}`}
                >
                  {isJumping && <span key={jumpTick.key} className="fx-ring" aria-hidden="true" />}

                  <span className={`landmark-art ${isJumping ? 'tap-jump' : ''}`}>
                    <IsometricIcon id={node.id} />
                  </span>

                  <span className="landmark-label">
                    <span className={`label-dot dot-${node.state.toLowerCase()}`} />
                    <span>{node.shortName ?? node.name}</span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* ── LAYER 3: SOFT DRIFTING CLOUDS ────────────────────────────── */}
          <div className="map-clouds" aria-hidden="true">
            <div className="cloud cloud-1" />
            <div className="cloud cloud-2" />
          </div>
        </div>
      </main>

      {/* Bottom-Center Floating Hint Pill */}
      <div className={`map-hint ${hasInteracted ? 'is-hidden' : ''}`} aria-live="polite">
        Tap any place to see distance &amp; possible routes to Perne Kshetra
      </div>

      {/* Bottom-Right Vertical Glass Control Stack */}
      <div
        id="map-controls"
        className={`map-controls ${activeNode ? 'has-sheet' : ''}`}
        aria-label="Map controls"
      >
        <button
          type="button"
          onClick={handleFocusPerne}
          title="Focus on Perne Kshetra"
          aria-label="Focus on Perne Kshetra"
          className="ctrl-perne"
        >
          <Crosshair size={18} />
        </button>
        <button type="button" onClick={() => zoomAtCenter(1.26)} title="Zoom in" aria-label="Zoom in">
          <Plus size={18} />
        </button>
        <button type="button" onClick={() => zoomAtCenter(0.79)} title="Zoom out" aria-label="Zoom out">
          <Minus size={18} />
        </button>
        <button type="button" onClick={handleRecenter} title="Recenter map" aria-label="Recenter map">
          <RotateCcw size={17} />
        </button>
      </div>

      {/* Non-Blocking Distance & Possible Routes Sheet */}
      <aside
        id="place-sheet"
        className={`place-sheet ${activeNode ? 'is-open' : ''}`}
        aria-hidden={!activeNode}
      >
        {activeNode && (
          <>
            <div className="sheet-top">
              <span className="sheet-kicker">
                {activeNode.district.toUpperCase()} · {activeNode.state.toUpperCase()}
              </span>
              <button
                type="button"
                className="sheet-close"
                onClick={() => onSelectNode(null)}
                aria-label="Close details"
              >
                <X size={16} />
              </button>
            </div>

            <h2>{activeNode.name}</h2>

            {/* Hero Distance-to-Perne Callout */}
            {activeRoute && activeRoute.steps.length > 0 ? (
              <div className="distance-hero">
                <span className="distance-main">
                  {formatDistanceFromPerne(activeRoute.totalDistanceKm)}
                </span>
                <span className="distance-time">
                  <Clock size={13} /> {formatDuration(activeRoute.estimatedMinutes)}
                </span>
              </div>
            ) : (
              <p className="sheet-landmark">{activeNode.landmarkTitle}</p>
            )}

            {/* Possible Routes from Point A -> Perne */}
            {routes.length > 0 && (
              <div className="possible-routes">
                <span className="routes-heading">
                  <Route size={13} />
                  {routes.length === 1
                    ? 'Route to Perne'
                    : `${routes.length} Possible Routes to Perne`}
                </span>

                <div className="route-options">
                  {routes.map((route, idx) => {
                    const isActive = idx === selectedRouteIndex;
                    return (
                      <button
                        key={route.nodeIds.join('>')}
                        type="button"
                        className={`route-option ${isActive ? 'is-active' : ''}`}
                        onClick={() => onSelectRouteIndex(idx)}
                      >
                        <div className="route-option-top">
                          <span className="route-badge">
                            {idx === 0 ? 'Shortest' : `Route ${idx + 1}`}
                          </span>
                          <strong>{formatDistance(route.totalDistanceKm)}</strong>
                        </div>
                        <span className="route-via">{route.viaLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeNode.id === DESTINATION_ID && (
              <p className="sheet-desc">{activeNode.description}</p>
            )}

            {activeNode.transitTip && <p className="sheet-tip">{activeNode.transitTip}</p>}

            <div className="sheet-actions-single">
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary"
              >
                <span>
                  {activeNode.id === DESTINATION_ID
                    ? 'Open Perne Kshetra in Google Maps'
                    : `Directions from ${activeNode.shortName ?? activeNode.name}`}
                </span>
                <ExternalLink size={14} />
              </a>
            </div>
          </>
        )}
      </aside>
    </>
  );
};

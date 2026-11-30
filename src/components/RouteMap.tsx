import React, { useRef, useState, useCallback, useEffect, useMemo } from 'react';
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
import {
  type Camera,
  type Size,
  BOTTOM_SHEET_QUERY,
  COMPACT_QUERY,
  clampCamera,
  homeCamera,
  iconScaleFor,
  maxScaleFor,
  minScaleFor,
  zoomAt,
} from '../utils/camera';
import { badgePosition, computeDetail, routeBounds } from '../utils/declutter';
import { IsometricIcon } from './icons/IsometricIcons';

interface RouteMapProps {
  /** True when shown in an iframe on another page */
  embedded: boolean;
  activeNodeId: string | null;
  routes: RouteResult[];
  selectedRouteIndex: number;
  onSelectNode: (nodeId: string | null) => void;
  onSelectRouteIndex: (index: number) => void;
}

/** Finger movement (px) allowed before a tap becomes a drag */
const TOUCH_SLOP = 10;
const MOUSE_SLOP = 4;
/** A tap this close (px) to a place selects it, even if it misses the artwork */
const TAP_RADIUS = 28;
/** The route view may zoom out further than the user can, to fit the longest routes */
const ROUTE_MIN_SCALE = 0.06;
/** Zoom change that triggers a new level-of-detail pass */
const ZOOM_STEP = 1.06;

export const RouteMap: React.FC<RouteMapProps> = ({
  embedded,
  activeNodeId,
  routes,
  selectedRouteIndex,
  onSelectNode,
  onSelectRouteIndex,
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);

  // The camera lives in a ref and is written straight to the DOM once per frame.
  // Keeping it in React state re-rendered every icon and road on each finger move.
  const cameraRef = useRef<Camera>({ x: 0, y: 0, scale: 0.65 });
  const sizeRef = useRef<Size>({ w: window.innerWidth, h: window.innerHeight });
  const frameRef = useRef(0);
  const animateRef = useRef(false);
  const hasMovedRef = useRef(false);
  /** Camera to return to when the place sheet closes; null once the user moves the map */
  const beforeRouteRef = useRef<Camera | null>(null);

  // Readable-size landmarks and route fitting: phones, and the small map on the contact page
  const [compact, setCompact] = useState(
    () => embedded || window.matchMedia(COMPACT_QUERY).matches,
  );
  /** Changes when the phone is rotated, so an open route is fitted again */
  const [viewKey, setViewKey] = useState('');
  const [zoomStep, setZoomStep] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [sheetHeight, setSheetHeight] = useState(0);
  const [jumpTick, setJumpTick] = useState<{ id: string; key: number } | null>(null);

  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  /** Where the current one- or two-finger gesture started */
  const gestureRef = useRef<{ x: number; y: number; dist: number; cam: Camera } | null>(null);
  const didDragRef = useRef(false);

  const activeNode = activeNodeId ? NODES_BY_ID[activeNodeId] : null;
  const destinationNode = NODES_BY_ID[DESTINATION_ID];
  const activeRoute = routes[selectedRouteIndex] ?? null;
  const alternateRoutes = routes.filter((_, idx) => idx !== selectedRouteIndex);

  const activeEdgeSet = new Set(activeRoute?.edgeIds ?? []);
  const hasRoute = Boolean(activeRoute && activeRoute.edgeIds.length > 0);

  const moveCamera = useCallback(
    (next: Camera, animate: boolean) => {
      cameraRef.current = clampCamera(next, sizeRef.current);
      animateRef.current = animate;
      if (frameRef.current) return;
      frameRef.current = requestAnimationFrame(() => {
        frameRef.current = 0;
        const world = worldRef.current;
        if (!world) return;
        const { x, y, scale } = cameraRef.current;
        world.style.transition = animateRef.current
          ? 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)'
          : 'none';
        world.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
        world.style.setProperty('--icon-scale', String(iconScaleFor(scale, compact)));
        // Re-render only when the zoom changes enough to show or hide details
        setZoomStep(Math.round(Math.log(scale) / Math.log(ZOOM_STEP)));
      });
    },
    [compact],
  );

  useEffect(
    () => () => {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = 0;
    },
    [],
  );

  useEffect(() => {
    const query = window.matchMedia(COMPACT_QUERY);
    const onChange = () => setCompact(embedded || query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, [embedded]);

  // Fit on mount. On later resizes keep the same spot in the centre: phone browsers
  // resize the page when the address bar hides, which must not reset the map.
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      const prev = sizeRef.current;
      const next = { w: el.clientWidth, h: el.clientHeight };
      sizeRef.current = next;
      setViewKey(next.w > next.h ? 'landscape' : 'portrait');
      if (!hasMovedRef.current) {
        moveCamera(homeCamera(next, compact), false);
        return;
      }
      const cam = cameraRef.current;
      moveCamera(
        { ...cam, x: cam.x + (next.w - prev.w) / 2, y: cam.y + (next.h - prev.h) / 2 },
        false,
      );
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [compact, moveCamera]);

  // Keep the map controls just above the sheet, whatever its height
  useEffect(() => {
    const el = sheetRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setSheetHeight(el.offsetHeight));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // On phones the sheet can cover the tapped place. Show the whole route in the
  // space that is left: pan, and zoom out if needed, but never zoom in.
  useEffect(() => {
    if (!compact) return;
    if (!activeNodeId) {
      if (beforeRouteRef.current) moveCamera(beforeRouteRef.current, true);
      beforeRouteRef.current = null;
      return;
    }
    const { w, h } = sizeRef.current;
    const sheet = sheetRef.current;
    const sideSheet = !window.matchMedia(BOTTOM_SHEET_QUERY).matches;
    const bar = viewportRef.current?.parentElement?.querySelector('.map-topbar');
    const controls = controlsRef.current?.getBoundingClientRect();
    const sheetRight = (sheet?.offsetLeft ?? 0) + (sheet?.offsetWidth ?? 0);
    const area = {
      l: (sideSheet ? sheetRight : 0) + 8,
      t: (bar?.getBoundingClientRect().bottom ?? 54) + 8,
      r: (controls?.left ?? w - 54) - 8,
      b: (sideSheet ? h : h - (sheet?.offsetHeight ?? 0)) - 8,
    };
    const boundsAt = (scale: number) =>
      routeBounds(
        activeRoute?.nodeIds ?? [activeNodeId],
        activeNodeId,
        scale,
        scale * iconScaleFor(scale, true),
      );

    const cam = cameraRef.current;
    const now = boundsAt(cam.scale);
    const visible =
      now.l + cam.x >= area.l &&
      now.r + cam.x <= area.r &&
      now.t + cam.y >= area.t &&
      now.b + cam.y <= area.b;
    if (visible) return;

    if (!beforeRouteRef.current) beforeRouteRef.current = cam;
    // Icons and labels keep their size while the map shrinks, so step down until all fits
    let scale = beforeRouteRef.current.scale;
    let box = boundsAt(scale);
    while (
      scale > ROUTE_MIN_SCALE &&
      (box.r - box.l > area.r - area.l || box.b - box.t > area.b - area.t)
    ) {
      scale = Math.max(ROUTE_MIN_SCALE, scale * 0.98);
      box = boundsAt(scale);
    }
    hasMovedRef.current = true;
    moveCamera(
      {
        scale,
        x: (area.l + area.r - box.l - box.r) / 2,
        y: (area.t + area.b - box.t - box.b) / 2,
      },
      true,
    );
  }, [activeNodeId, activeRoute, compact, moveCamera, viewKey]);

  // Subtle bounce feedback when tapping a place
  useEffect(() => {
    if (!activeNode) return;
    setJumpTick({ id: activeNode.id, key: Date.now() });
  }, [activeNode]);

  /** Call for every camera move the user makes */
  const markUserMove = useCallback(() => {
    hasMovedRef.current = true;
    beforeRouteRef.current = null;
    setHasInteracted(true);
  }, []);

  const handleRecenter = useCallback(() => {
    playZoomTick(false);
    hasMovedRef.current = false;
    beforeRouteRef.current = null;
    moveCamera(homeCamera(sizeRef.current, compact), true);
  }, [compact, moveCamera]);

  const handleFocusPerne = useCallback(() => {
    markUserMove();
    playLandmarkSound(DESTINATION_ID);
    const { w, h } = sizeRef.current;
    const scale = compact ? 0.86 : 1.08;
    const bottomSheet = window.matchMedia(BOTTOM_SHEET_QUERY).matches;
    const sheetSpace = compact && activeNodeId && bottomSheet ? sheetHeight : 0;
    moveCamera(
      {
        x: w * 0.5 - (destinationNode.x + 80) * scale,
        y: (h - sheetSpace) * 0.5 - (destinationNode.y + (compact ? -20 : 40)) * scale,
        scale,
      },
      true,
    );
  }, [activeNodeId, compact, destinationNode, markUserMove, moveCamera, sheetHeight]);

  const zoomBy = useCallback(
    (factor: number, px: number, py: number, animate: boolean) => {
      markUserMove();
      const cam = cameraRef.current;
      const scale = Math.min(
        maxScaleFor(compact),
        Math.max(minScaleFor(sizeRef.current, compact), cam.scale * factor),
      );
      moveCamera(zoomAt(cam, scale, px, py), animate);
    },
    [compact, markUserMove, moveCamera],
  );

  const handleZoomButton = (factor: number) => {
    playZoomTick(factor > 1);
    zoomBy(factor, sizeRef.current.w / 2, sizeRef.current.h / 2, true);
  };

  /** Starts a drag or pinch from the fingers that are down now */
  const beginGesture = () => {
    const [a, b] = Array.from(pointersRef.current.values());
    gestureRef.current = !a
      ? null
      : {
          x: b ? (a.x + b.x) / 2 : a.x,
          y: b ? (a.y + b.y) / 2 : a.y,
          dist: b ? Math.max(10, Math.hypot(b.x - a.x, b.y - a.y)) : 0,
          cam: cameraRef.current,
        };
  };

  // Gestures may start anywhere on the map, landmarks included. A drag that starts
  // on a landmark pans the map, and the click that may follow it is ignored.
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    // A first finger means any pointer still listed was lost by the browser
    if (e.isPrimary) {
      pointersRef.current.clear();
      didDragRef.current = false;
    }
    if (pointersRef.current.size >= 2) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    beginGesture();
    if (pointersRef.current.size === 2) {
      didDragRef.current = true;
      setIsDragging(true);
      markUserMove();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId) || !gestureRef.current) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const start = gestureRef.current;
    const [a, b] = Array.from(pointersRef.current.values());

    if (b) {
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const scale = Math.min(
        maxScaleFor(compact),
        Math.max(minScaleFor(sizeRef.current, compact), start.cam.scale * (dist / start.dist)),
      );
      const zoomed = zoomAt(start.cam, scale, start.x, start.y);
      moveCamera(
        {
          scale,
          x: zoomed.x + (a.x + b.x) / 2 - start.x,
          y: zoomed.y + (a.y + b.y) / 2 - start.y,
        },
        false,
      );
      return;
    }

    if (!didDragRef.current) {
      const slop = e.pointerType === 'mouse' ? MOUSE_SLOP : TOUCH_SLOP;
      const dx = Math.abs(a.x - start.x);
      const dy = Math.abs(a.y - start.y);
      if (Math.hypot(dx, dy) < slop) return;
      // On the contact page a one-finger vertical swipe scrolls that page
      if (embedded && e.pointerType === 'touch' && dy > dx) return;
      didDragRef.current = true;
      setIsDragging(true);
      markUserMove();
      // Start from here so the map does not jump by the slop distance
      beginGesture();
      return;
    }
    moveCamera({ ...start.cam, x: start.cam.x + a.x - start.x, y: start.cam.y + a.y - start.y }, false);
  };

  // Listen on window so a release outside the map still ends the gesture
  useEffect(() => {
    const endPointer = (e: PointerEvent) => {
      if (!pointersRef.current.delete(e.pointerId)) return;
      beginGesture(); // a pinch that drops to one finger carries on as a drag
      if (pointersRef.current.size === 0) setIsDragging(false);
    };
    window.addEventListener('pointerup', endPointer);
    window.addEventListener('pointercancel', endPointer);
    return () => {
      window.removeEventListener('pointerup', endPointer);
      window.removeEventListener('pointercancel', endPointer);
    };
  }, []);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      // Inside another page a plain scroll must scroll that page.
      // Trackpad pinches arrive as wheel events with ctrlKey set.
      if (embedded && !e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      zoomBy(e.deltaY < 0 ? 1.12 : 0.89, e.clientX, e.clientY, false);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [embedded, zoomBy]);

  // iOS Safari ignores user-scalable=no and can zoom the whole page on a pinch
  useEffect(() => {
    const prevent = (e: Event) => e.preventDefault();
    document.addEventListener('gesturestart', prevent, { passive: false });
    return () => document.removeEventListener('gesturestart', prevent);
  }, []);

  // On the contact page touch-action is pan-y, so one finger can scroll that page.
  // Two fingers must always reach the map, or the browser scrolls instead of zooming.
  useEffect(() => {
    const el = viewportRef.current;
    if (!el || !embedded) return;
    const keepPinch = (e: TouchEvent) => {
      if (e.touches.length > 1 && e.cancelable) e.preventDefault();
    };
    el.addEventListener('touchstart', keepPinch, { passive: false });
    el.addEventListener('touchmove', keepPinch, { passive: false });
    return () => {
      el.removeEventListener('touchstart', keepPinch);
      el.removeEventListener('touchmove', keepPinch);
    };
  }, [embedded]);

  const selectNode = (nodeId: string) => {
    setHasInteracted(true);
    onSelectNode(nodeId === activeNodeId ? null : nodeId);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (didDragRef.current) return;
    if (compact) {
      const { x, y, scale } = cameraRef.current;
      let nearest: string | null = null;
      let best = TAP_RADIUS;
      for (const node of MAP_NODES) {
        const d = Math.hypot(node.x * scale + x - e.clientX, node.y * scale + y - e.clientY);
        if (d < best) {
          best = d;
          nearest = node.id;
        }
      }
      if (nearest) {
        selectNode(nearest);
        return;
      }
    }
    if (activeNodeId) onSelectNode(null);
  };

  const handleLandmarkClick = (nodeId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    // detail is 0 for keyboard and screen reader clicks, which never follow a drag
    if (didDragRef.current && e.detail !== 0) return;
    selectNode(nodeId);
  };

  const detail = useMemo(() => {
    if (!compact) return null;
    const scale = Math.pow(ZOOM_STEP, zoomStep);
    return computeDetail(
      scale,
      scale * iconScaleFor(scale, true),
      activeNodeId,
      activeRoute?.nodeIds ?? [],
      activeRoute?.edgeIds ?? [],
    );
  }, [compact, zoomStep, activeNodeId, activeRoute]);

  const googleMapsUrl =
    activeNode && activeNode.id !== DESTINATION_ID
      ? `https://www.google.com/maps/dir/?api=1&origin=${activeNode.lat},${activeNode.lng}&destination=${destinationNode.lat},${destinationNode.lng}&travelmode=driving`
      : `https://www.google.com/maps/search/?api=1&query=${destinationNode.lat},${destinationNode.lng}`;

  return (
    <>
      <main
        ref={viewportRef}
        className={`map-viewport ${isDragging ? 'is-dragging' : ''} ${compact ? 'is-compact' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onClick={handleCanvasClick}
      >
        <div
          id="map-world"
          className="map-world"
          ref={worldRef}
          style={{ width: WORLD_W, height: WORLD_H }}
        >
          {/* ── LAYER 1: LIVING CARTOGRAPHIC SVG TERRAIN & ROADS ──────────── */}
          <svg
            className="town-base-svg"
            viewBox={`0 0 ${WORLD_W} ${WORLD_H}`}
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="landGrad" gradientUnits="userSpaceOnUse" x1="-1400" y1="-1200" x2="3600" y2="2950">
                <stop offset="0%" stopColor="var(--map-land-a)" />
                <stop offset="50%" stopColor="var(--map-land-b)" />
                <stop offset="100%" stopColor="var(--map-land-c)" />
              </linearGradient>
              <linearGradient id="coastWater" gradientUnits="userSpaceOnUse" x1="-1400" y1="0" x2="190" y2="0">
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
            <rect x="-3000" y="-5000" width={WORLD_W + 6000} height={WORLD_H + 10000} fill="url(#landGrad)" />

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
              d="M-3000 -5000 L190 -5000 L190 0 Q160 390 185 780 Q200 1160 172 1480 L188 1750 L188 6750 L-3000 6750 Z"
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
                        className="route-alt"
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
                        className="route-glow"
                      />
                      <line
                        x1={from.x}
                        y1={from.y}
                        x2={to.x}
                        y2={to.y}
                        stroke="#c96b12"
                        strokeWidth={8.5}
                        className="route-core"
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
                if (detail && !detail.badges.has(edge.id)) return null;
                const isActive = activeEdgeSet.has(edge.id);
                const { x, y } = badgePosition(edge);
                return (
                  <g key={`km-${edge.id}`} transform={`translate(${x}, ${y})`}>
                    <g className="km-badge">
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
                  className={`landmark tier-${node.tier} ${isSelected ? 'is-selected' : ''} ${isDestination ? 'is-destination' : ''} ${detail?.dots.has(node.id) ? 'is-dot' : ''} ${detail && !detail.labels.has(node.id) ? 'no-label' : ''}`}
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
        {embedded
          ? window.matchMedia('(pointer: coarse)').matches
            ? 'Tap a place for its route · Use two fingers to zoom and move'
            : 'Click any place for its route · Ctrl or ⌘ + scroll to zoom'
          : compact
            ? 'Tap a place for its route · Drag and pinch to explore'
            : 'Tap any place to see distance & possible routes to Perne Kshetra'}
      </div>

      {/* Bottom-Right Vertical Glass Control Stack */}
      <div
        ref={controlsRef}
        id="map-controls"
        className={`map-controls ${activeNode ? 'has-sheet' : ''}`}
        style={{ ['--sheet-h' as string]: `${sheetHeight}px` }}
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
        <button type="button" onClick={() => handleZoomButton(1.26)} title="Zoom in" aria-label="Zoom in">
          <Plus size={18} />
        </button>
        <button type="button" onClick={() => handleZoomButton(0.79)} title="Zoom out" aria-label="Zoom out">
          <Minus size={18} />
        </button>
        <button type="button" onClick={handleRecenter} title="Recenter map" aria-label="Recenter map">
          <RotateCcw size={17} />
        </button>
      </div>

      {/* Non-Blocking Distance & Possible Routes Sheet */}
      <aside
        ref={sheetRef}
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

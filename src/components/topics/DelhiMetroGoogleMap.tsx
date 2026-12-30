import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Compass, LocateFixed, MapPin, Minus, Plus, TrainFront, X } from 'lucide-react';
import {
  METRO_INTERMEDIATE_DOTS,
  METRO_LINE_META,
  METRO_LINE_PATHS,
  METRO_STATIONS,
  MetroLineId,
  MetroStation,
} from './DelhiMetroMapSVG';

export interface DelhiMetroGoogleMapProps {
  highlightLine?: MetroLineId | null;
  highlightInterchanges?: boolean;
  selectedStationId?: string | null;
  activeRoutePoints?: Array<[number, number]>;
  animateTrain?: boolean;
  routeResetKey?: string | number;
  onClickStation?: (station: MetroStation) => void;
  /** Vertical pixel padding reserved for top/bottom floating overlays so initial network centers cleanly in open area */
  safeTopPx?: number;
  safeBottomPx?: number;
  className?: string;
}

function buildRoundedRoutePath(pts: Array<[number, number]>): string {
  if (pts.length < 2) return '';
  return pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p[0]} ${p[1]}`).join(' ');
}

export const DelhiMetroGoogleMap: React.FC<DelhiMetroGoogleMapProps> = ({
  highlightLine = null,
  highlightInterchanges = false,
  selectedStationId = null,
  activeRoutePoints = [],
  animateTrain = false,
  routeResetKey = '',
  onClickStation,
  safeTopPx = 136,
  safeBottomPx = 118,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>({
    w: 1200,
    h: 720,
  });

  // Min zoom = 1.0 so user can never zoom out past the full Delhi network into empty space
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    origPanX: 0,
    origPanY: 0,
  });

  const [inspectedStation, setInspectedStation] = useState<MetroStation | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [trainProgress, setTrainProgress] = useState(0);

  // Measure actual host container so dynamic SVG viewBox always fills 100% edge-to-edge
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w > 0 && h > 0) {
        setViewportSize({ w, h });
      }
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener('resize', update);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);

  useEffect(() => {
    if (selectedStationId) {
      const found = METRO_STATIONS.find((s) => s.id === selectedStationId) ?? null;
      setInspectedStation(found);
    }
  }, [selectedStationId]);

  useEffect(() => {
    setTrainProgress(0);
  }, [routeResetKey]);

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {
    if (!animateTrain || activeRoutePoints.length < 2) return;
    if (prefersReducedMotion) {
      setTrainProgress(0.5);
      return;
    }

    let rafId = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setTrainProgress((prev) => (prev + dt * 0.16) % 1);
      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [animateTrain, activeRoutePoints.length, prefersReducedMotion]);

  const trainPose = useMemo(() => {
    if (activeRoutePoints.length < 2) return null;
    const segLens: number[] = [];
    let total = 0;
    for (let i = 0; i < activeRoutePoints.length - 1; i++) {
      const d = Math.hypot(
        activeRoutePoints[i + 1][0] - activeRoutePoints[i][0],
        activeRoutePoints[i + 1][1] - activeRoutePoints[i][1]
      );
      segLens.push(d);
      total += d;
    }
    if (total <= 0) return null;
    const target = Math.max(0, Math.min(1, trainProgress)) * total;
    let acc = 0;
    for (let i = 0; i < segLens.length; i++) {
      if (target <= acc + segLens[i] || i === segLens.length - 1) {
        const localT = segLens[i] > 0 ? (target - acc) / segLens[i] : 0;
        const p0 = activeRoutePoints[i];
        const p1 = activeRoutePoints[i + 1];
        const x = p0[0] + (p1[0] - p0[0]) * localT;
        const y = p0[1] + (p1[1] - p0[1]) * localT;
        const deg = (Math.atan2(p1[1] - p0[1], p1[0] - p0[0]) * 180) / Math.PI;
        return { x, y, deg };
      }
      acc += segLens[i];
    }
    return null;
  }, [activeRoutePoints, trainProgress]);

  const clampZoom = (z: number) => Math.max(1, Math.min(2.5, Number(z.toFixed(2))));

  const clampPan = (px: number, py: number, z: number) => {
    const maxPanX = 380 * z;
    const maxPanY = 260 * z;
    return {
      x: Math.max(-maxPanX, Math.min(maxPanX, px)),
      y: Math.max(-maxPanY, Math.min(maxPanY, py)),
    };
  };

  // Compute exact dynamic SVG viewBox so map fills 100% of page with zero gaps or box borders
  const viewBoxParams = useMemo(() => {
    const openH = Math.max(240, viewportSize.h - safeTopPx - safeBottomPx);
    const openW = Math.max(320, viewportSize.w - 40);
    // Logical Metro network spans roughly x: 20..990 (970w), y: 15..610 (595h)
    const baseScale = Math.min(openW / 1020, openH / 635);
    const effScale = baseScale * zoom;

    const vbW = viewportSize.w / effScale;
    const vbH = viewportSize.h / effScale;

    // Shift logical center slightly so network sits dead-center in the open zone between top & bottom floating bars
    const openCenterOffsetPx = (safeTopPx - safeBottomPx) / 2;
    const centerLogicalX = 505 - pan.x / effScale;
    const centerLogicalY = 312 - openCenterOffsetPx / effScale - pan.y / effScale;

    return {
      x: centerLogicalX - vbW / 2,
      y: centerLogicalY - vbH / 2,
      w: vbW,
      h: vbH,
    };
  }, [viewportSize, zoom, pan, safeTopPx, safeBottomPx]);

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('[data-map-ui="true"]')) return;
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      dragRef.current.moved = true;
      setIsDragging(true);
    }
    setPan(clampPan(dragRef.current.origPanX + dx, dragRef.current.origPanY + dy, zoom));
  };

  const endDrag = () => {
    dragRef.current.active = false;
    window.setTimeout(() => setIsDragging(false), 40);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.14 : -0.14;
    setZoom((z) => {
      const next = clampZoom(z + delta);
      setPan((p) => clampPan(p.x, p.y, next));
      return next;
    });
  };

  const activeRoutePath = useMemo(
    () => buildRoundedRoutePath(activeRoutePoints),
    [activeRoutePoints]
  );

  const selectedStation = useMemo(
    () => METRO_STATIONS.find((s) => s.id === selectedStationId) ?? null,
    [selectedStationId]
  );

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerLeave={endDrag}
      onWheel={handleWheel}
      className={`relative w-full h-full overflow-hidden bg-[#F1F3F4] select-none touch-none ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      } ${className}`}
    >
      {/* Full-Viewport Seamless Interactive Google Maps SVG */}
      <svg
        viewBox={`${viewBoxParams.x} ${viewBoxParams.y} ${viewBoxParams.w} ${viewBoxParams.h}`}
        className="w-full h-full block"
        aria-label="Google Maps style Delhi Metro Map"
      >
        <defs>
          {/* Soft faded Google Maps residential/building blocks ("ghar") & local streets */}
          <pattern id="gmapEndlessBlocks" width="120" height="120" patternUnits="userSpaceOnUse">
            <rect width="120" height="120" fill="#F1F3F4" />
            {/* Secondary city block fill */}
            <rect x="6" y="6" width="48" height="46" rx="4" fill="#EAECEF" />
            <rect x="62" y="6" width="52" height="46" rx="4" fill="#EAECEF" />
            <rect x="6" y="60" width="48" height="54" rx="4" fill="#EAECEF" />
            <rect x="62" y="60" width="52" height="54" rx="4" fill="#EAECEF" />
            {/* Soft faded building / house footprints */}
            <g fill="#DFE3E8" opacity="0.65">
              <rect x="11" y="11" width="16" height="14" rx="2" />
              <rect x="31" y="11" width="17" height="12" rx="2" />
              <rect x="12" y="29" width="20" height="16" rx="2" />
              <rect x="36" y="28" width="13" height="18" rx="2" />

              <rect x="68" y="12" width="18" height="16" rx="2" />
              <rect x="91" y="11" width="16" height="18" rx="2" />
              <rect x="69" y="33" width="22" height="14" rx="2" />
              <rect x="95" y="33" width="13" height="13" rx="2" />

              <rect x="12" y="66" width="18" height="18" rx="2" />
              <rect x="34" y="68" width="14" height="20" rx="2" />
              <rect x="12" y="89" width="16" height="18" rx="2" />
              <rect x="32" y="92" width="17" height="16" rx="2" />

              <rect x="68" y="66" width="19" height="15" rx="2" />
              <rect x="92" y="67" width="16" height="19" rx="2" />
              <rect x="68" y="87" width="15" height="20" rx="2" />
              <rect x="88" y="90" width="20" height="17" rx="2" />
            </g>
            {/* Local streets */}
            <path d="M 0 56 L 120 56 M 58 0 L 58 120" stroke="#FFFFFF" strokeWidth="3.2" />
            <path d="M 0 0 L 120 0 M 0 0 L 0 120" stroke="#FFFFFF" strokeWidth="2.4" />
          </pattern>

          <filter id="gmapPinShadow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#0F172A" floodOpacity="0.28" />
          </filter>
        </defs>

        {/* 1. Infinite Seamless City Blocks & Faded Houses Ground */}
        <rect x="-4000" y="-3200" width="9000" height="7200" fill="url(#gmapEndlessBlocks)" />

        {/* 2. Green Parks & Forest Reserves (extending naturally across NCR) */}
        <g fill="#CEEAD6" stroke="#B7DFC3" strokeWidth="1.2">
          {/* Central Ridge Reserve */}
          <path d="M 384 148 Q 452 136 476 196 Q 486 244 438 258 Q 392 252 384 148 Z" />
          {/* Lodhi Garden */}
          <rect x="556" y="250" width="58" height="36" rx="12" />
          {/* National Zoological Park (Delhi Zoo) beside Supreme Court */}
          <path d="M 604 196 Q 668 192 678 238 Q 672 272 612 268 Q 596 240 604 196 Z" />
          {/* Sanjay Van beside Qutb Minar */}
          <path d="M 424 416 Q 492 406 508 446 Q 482 478 424 470 Q 408 440 424 416 Z" />
          {/* Okhla / Noida Greens */}
          <ellipse cx="892" cy="404" rx="64" ry="34" />
          {/* Outer regional green belts so zooming/panning feels expansive */}
          <ellipse cx="-140" cy="240" rx="120" ry="65" />
          <ellipse cx="1160" cy="180" rx="110" ry="70" />
          <ellipse cx="620" cy="-160" rx="140" ry="56" />
          <ellipse cx="420" cy="790" rx="135" ry="60" />
        </g>

        {/* Clean readable Delhi Zoo badge right beside Supreme Court */}
        <g transform="translate(640, 234)" className="pointer-events-none">
          <rect x="-38" y="-12" width="76" height="23" rx="11.5" fill="#E6F4EA" stroke="#34A853" strokeWidth="1.2" />
          <text
            x="0"
            y="4"
            textAnchor="middle"
            fontSize="12"
            fontWeight="700"
            fill="#137333"
          >
            Delhi Zoo
          </text>
        </g>

        {/* 3. Endless Arterial Highways & Ring Roads */}
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {/* Outer casings */}
          <path d="M -1800 120 Q 120 112 556 154 Q 1100 185 2600 130" stroke="#DADCE0" strokeWidth="10" />
          <path d="M 240 -1400 Q 320 120 536 330 Q 740 440 1600 1600" stroke="#DADCE0" strokeWidth="10" />
          <path d="M -1600 480 Q 180 410 480 468 Q 840 520 2600 460" stroke="#DADCE0" strokeWidth="9" />
          <path d="M 556 154 L 542 406 L 464 504 L -900 1180" stroke="#DADCE0" strokeWidth="9" />
          <path d="M 420 -1400 L 440 280 L 920 1500" stroke="#DADCE0" strokeWidth="8" />

          {/* Google Maps crisp white & warm amber highway fills */}
          <path d="M -1800 120 Q 120 112 556 154 Q 1100 185 2600 130" stroke="#FFFFFF" strokeWidth="6.5" />
          <path d="M 240 -1400 Q 320 120 536 330 Q 740 440 1600 1600" stroke="#FEF3C7" strokeWidth="6.5" />
          <path d="M -1600 480 Q 180 410 480 468 Q 840 520 2600 460" stroke="#FFFFFF" strokeWidth="5.8" />
          <path d="M 556 154 L 542 406 L 464 504 L -900 1180" stroke="#FEF7E0" strokeWidth="5.8" />
          <path d="M 420 -1400 L 440 280 L 920 1500" stroke="#FFFFFF" strokeWidth="5" />
        </g>

        {/* 4. Continuous Yamuna River extending smoothly past top & bottom view */}
        <g className="pointer-events-none">
          <path
            d="M 610 -1200 Q 664 -160 662 184 Q 660 250 738 338 Q 860 470 1180 1400"
            fill="none"
            stroke="#8FC7FA"
            strokeWidth="44"
            strokeLinecap="round"
          />
          <path
            d="M 610 -1200 Q 664 -160 662 184 Q 660 250 738 338 Q 860 470 1180 1400"
            fill="none"
            stroke="#AADAFF"
            strokeWidth="37"
            strokeLinecap="round"
          />
          <text
            x="664"
            y="24"
            textAnchor="middle"
            fontSize="12.5"
            fontWeight="700"
            fill="#1967D2"
            paintOrder="stroke"
            stroke="#E8F3FF"
            strokeWidth="3.5"
          >
            Yamuna River
          </text>
        </g>

        {/* 5. Readable District Watermarks */}
        <g fill="#70757A" fontSize="13" fontWeight="700" letterSpacing="0.16em" opacity="0.52" className="pointer-events-none">
          <text x="115" y="106">WEST DELHI</text>
          <text x="410" y="156">NEW DELHI</text>
          <text x="860" y="196">EAST DELHI</text>
          <text x="894" y="388">NOIDA</text>
          <text x="444" y="570">SOUTH DELHI</text>
          <text x="42" y="518">GURUGRAM</text>
        </g>

        {/* 6. Metro Lines (White Google-Maps casing + crisp colored transit ribbons) */}
        {METRO_LINE_PATHS.map((lp) => {
          const meta = METRO_LINE_META[lp.id];
          const isActiveLine = highlightLine === lp.id;
          const dimmed = Boolean(highlightLine && !isActiveLine);
          const hasRoute = activeRoutePoints.length >= 2;
          const lineOpacity = hasRoute ? 0.42 : dimmed ? 0.2 : 0.96;

          return (
            <g key={lp.id} opacity={lineOpacity}>
              {isActiveLine && (
                <path
                  d={lp.d}
                  fill="none"
                  stroke={meta.color}
                  strokeWidth="16"
                  strokeOpacity="0.24"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
              <path
                d={lp.d}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth={isActiveLine ? 11 : 9}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={lp.d}
                fill="none"
                stroke={meta.color}
                strokeWidth={isActiveLine ? 7 : 5.4}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {lp.dashed && (
                <path
                  d={lp.d}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="2.2"
                  strokeDasharray="6 7"
                  strokeLinecap="round"
                />
              )}
            </g>
          );
        })}

        {/* 7. Active Route Highlight (Page 9 Google Maps Directions blue corridor) */}
        {activeRoutePoints.length >= 2 && (
          <g className="pointer-events-none">
            <path
              d={activeRoutePath}
              fill="none"
              stroke="#1A73E8"
              strokeWidth="14"
              strokeOpacity="0.24"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={activeRoutePath}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="10"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={activeRoutePath}
              fill="none"
              stroke="#1A73E8"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={activeRoutePath}
              fill="none"
              stroke="#93C5FD"
              strokeWidth="2.5"
              strokeDasharray="7 9"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* 8. Intermediate Unnamed Station Dots (NCERT Key #9 & secondary interchanges) */}
        {METRO_INTERMEDIATE_DOTS.map((dot, idx) => {
          const meta = METRO_LINE_META[dot.line];
          const dimmed = Boolean(highlightLine && highlightLine !== dot.line);
          const interHi = highlightInterchanges && Boolean(dot.interchangeLines);

          if (dot.interchangeLines && dot.interchangeLines.length >= 2) {
            const pillW = dot.interchangeLines.length * 10 + 7;
            return (
              <g key={`idot-${idx}`} opacity={dimmed ? 0.28 : 1}>
                {interHi && (
                  <rect
                    x={dot.x - pillW / 2 - 4}
                    y={dot.y - 10.5}
                    width={pillW + 8}
                    height={21}
                    rx="10.5"
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="2.6"
                  />
                )}
                <rect
                  x={dot.x - pillW / 2}
                  y={dot.y - 7}
                  width={pillW}
                  height={14}
                  rx="7"
                  fill="#FFFFFF"
                  stroke="#202124"
                  strokeWidth="1.6"
                />
                {dot.interchangeLines.map((lid, li) => (
                  <circle
                    key={lid}
                    cx={dot.x - ((dot.interchangeLines!.length - 1) * 9) / 2 + li * 9}
                    cy={dot.y}
                    r="3.3"
                    fill={METRO_LINE_META[lid].color}
                  />
                ))}
              </g>
            );
          }

          return (
            <circle
              key={`idot-${idx}`}
              cx={dot.x}
              cy={dot.y}
              r="4.3"
              fill="#FFFFFF"
              stroke={meta.color}
              strokeWidth="2"
              opacity={dimmed ? 0.25 : 0.96}
            />
          );
        })}

        {/* 9. Named Metro Stations & Interchange Pills with Large Crystal-Clear Labels */}
        {METRO_STATIONS.map((st) => {
          const isSelected = selectedStationId === st.id;
          const isHovered = hoveredId === st.id;
          const isInterchangeHi = highlightInterchanges && st.interchange;
          const primaryColor = METRO_LINE_META[st.lines[0]].color;
          const onActiveLine = highlightLine ? st.lines.includes(highlightLine) : true;
          const [dx, dy] = st.labelOffset ?? [0, -14];
          const anchor = st.labelAnchor ?? 'middle';
          const pillW = st.lines.length >= 3 ? 36 : st.lines.length === 2 ? 26 : 16;

          return (
            <g
              key={st.id}
              onClick={(e) => {
                e.stopPropagation();
                if (dragRef.current.moved) return;
                setInspectedStation(st);
                onClickStation?.(st);
              }}
              onMouseEnter={() => setHoveredId(st.id)}
              onMouseLeave={() => setHoveredId(null)}
              className="cursor-pointer"
              opacity={!onActiveLine && !isSelected && !isHovered ? 0.38 : 1}
            >
              <circle cx={st.x} cy={st.y} r="19" fill="transparent" />

              {(isSelected || isInterchangeHi || isHovered) && (
                <circle
                  cx={st.x}
                  cy={st.y}
                  r={st.interchange ? 18 : 14}
                  fill={isSelected ? '#1A73E8' : '#F59E0B'}
                  fillOpacity="0.18"
                  stroke={isSelected ? '#1A73E8' : '#F59E0B'}
                  strokeWidth="2.4"
                />
              )}

              {st.interchange ? (
                <>
                  <rect
                    x={st.x - pillW / 2}
                    y={st.y - 8}
                    width={pillW}
                    height={16}
                    rx="8"
                    fill="#FFFFFF"
                    stroke="#202124"
                    strokeWidth={isSelected ? '2.2' : '1.7'}
                  />
                  {st.lines.map((lid, li) => (
                    <circle
                      key={lid}
                      cx={st.x - ((st.lines.length - 1) * 9.5) / 2 + li * 9.5}
                      cy={st.y}
                      r="3.5"
                      fill={METRO_LINE_META[lid].color}
                    />
                  ))}
                </>
              ) : (
                <circle
                  cx={st.x}
                  cy={st.y}
                  r={isSelected ? 7.2 : 5.6}
                  fill="#FFFFFF"
                  stroke={isSelected ? '#1A73E8' : primaryColor}
                  strokeWidth="2.7"
                />
              )}

              {/* Crisp Google Maps haloed labels (>= 12px so nothing feels tiny) */}
              <text
                x={st.x + dx}
                y={st.y + dy}
                textAnchor={anchor}
                fontSize={isSelected || st.important ? '13.5' : '12'}
                fontWeight={isSelected || st.important ? '700' : '600'}
                fill={isSelected ? '#1967D2' : '#202124'}
                paintOrder="stroke"
                stroke="#FFFFFF"
                strokeWidth="4.4"
                strokeLinejoin="round"
              >
                {st.name}
              </text>
            </g>
          );
        })}

        {/* 10. Google Maps Red Teardrop Pin for Marked Station */}
        {selectedStation && (
          <g
            transform={`translate(${selectedStation.x}, ${selectedStation.y - 5})`}
            filter="url(#gmapPinShadow)"
            className="pointer-events-none"
          >
            <path
              d="M 0 0 C -9 -12 -14 -18 -14 -26 A 14 14 0 1 1 14 -26 C 14 -18 9 -12 0 0 Z"
              fill="#EA4335"
              stroke="#FFFFFF"
              strokeWidth="2"
            />
            <circle cx="0" cy="-26" r="5" fill="#FFFFFF" />
          </g>
        )}

        {/* 11. Page 9 Route Start (A) & End (B) Pins + Gliding Train */}
        {activeRoutePoints.length >= 2 && (
          <>
            <g
              transform={`translate(${activeRoutePoints[0][0]}, ${activeRoutePoints[0][1] - 5})`}
              filter="url(#gmapPinShadow)"
              className="pointer-events-none"
            >
              <path
                d="M 0 0 C -8 -10 -12 -16 -12 -23 A 12 12 0 1 1 12 -23 C 12 -16 8 -10 0 0 Z"
                fill="#188038"
                stroke="#FFFFFF"
                strokeWidth="1.9"
              />
              <text x="0" y="-19" textAnchor="middle" fontSize="11" fontWeight="800" fill="#FFFFFF">
                A
              </text>
            </g>

            <g
              transform={`translate(${activeRoutePoints[activeRoutePoints.length - 1][0]}, ${
                activeRoutePoints[activeRoutePoints.length - 1][1] - 5
              })`}
              filter="url(#gmapPinShadow)"
              className="pointer-events-none"
            >
              <path
                d="M 0 0 C -8 -10 -12 -16 -12 -23 A 12 12 0 1 1 12 -23 C 12 -16 8 -10 0 0 Z"
                fill="#EA4335"
                stroke="#FFFFFF"
                strokeWidth="1.9"
              />
              <text x="0" y="-19" textAnchor="middle" fontSize="11" fontWeight="800" fill="#FFFFFF">
                B
              </text>
            </g>
          </>
        )}

        {trainPose && (
          <g
            transform={`translate(${trainPose.x}, ${trainPose.y}) rotate(${trainPose.deg})`}
            filter="url(#gmapPinShadow)"
            className="pointer-events-none"
          >
            <rect x="-14" y="-7" width="28" height="14" rx="7" fill="#1A73E8" stroke="#FFFFFF" strokeWidth="2.2" />
            <rect x="-6.5" y="-3.5" width="5.5" height="7" rx="1.5" fill="#E0F2FE" />
            <rect x="1.5" y="-3.5" width="5.5" height="7" rx="1.5" fill="#E0F2FE" />
            <circle cx="10" cy="0" r="2.2" fill="#FDE047" />
          </g>
        )}
      </svg>

      {/* Left-Center Google Maps Compass & Title Badge */}
      <div
        data-map-ui="true"
        style={{ top: safeTopPx + 10 }}
        className="absolute left-3.5 z-20 pointer-events-auto"
      >
        <div className="h-9 px-3.5 rounded-full bg-white/95 backdrop-blur-sm border border-slate-200/90 shadow-md flex items-center gap-2 text-xs font-bold text-slate-800">
          <MapPin size={15} className="text-[#EA4335] shrink-0" />
          <span>Delhi Metro</span>
          <span className="h-3.5 w-px bg-slate-200" />
          <span className="inline-flex items-center gap-1 text-slate-600">
            <Compass size={14} className="text-[#1A73E8]" />
            <span>N ↑</span>
          </span>
        </div>
      </div>

      {/* Bottom-Left Station Place Info Card (floats cleanly above bottom answers/dock) */}
      {inspectedStation && (
        <div
          data-map-ui="true"
          style={{ bottom: safeBottomPx + 10 }}
          className="absolute left-3.5 z-20 max-w-[290px] rounded-2xl bg-white/97 backdrop-blur-md border border-slate-200/95 shadow-lg px-4 py-3 flex items-start gap-3"
        >
          <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0 mt-0.5">
            <TrainFront size={18} className="text-[#1A73E8]" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="text-sm font-bold text-slate-900 leading-tight">
                {inspectedStation.name}
              </div>
              <button
                type="button"
                onClick={() => setInspectedStation(null)}
                aria-label="Close station card"
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>
            <div className="text-xs font-medium text-slate-500 mt-0.5">
              {inspectedStation.interchange ? 'Interchange Station' : 'Metro Station'}
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {inspectedStation.lines.map((lid) => {
                const meta = METRO_LINE_META[lid];
                return (
                  <span
                    key={lid}
                    className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-100 text-xs font-semibold text-slate-800"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: meta.color }}
                    />
                    <span>{meta.short}</span>
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Bottom-Right Google Maps Zoom (+ / - / Recenter) Stack (sits cleanly above bottom dock) */}
      <div
        data-map-ui="true"
        style={{ bottom: safeBottomPx + 10 }}
        className="absolute right-3.5 z-20 flex flex-col rounded-2xl bg-white/97 backdrop-blur-md border border-slate-200/95 shadow-md overflow-hidden pointer-events-auto"
      >
        <button
          type="button"
          onClick={() => setZoom((z) => clampZoom(z + 0.3))}
          aria-label="Zoom in"
          className="w-10 h-9 flex items-center justify-center text-slate-700 hover:bg-slate-100 border-b border-slate-200/80 cursor-pointer transition-colors"
        >
          <Plus size={18} />
        </button>
        <button
          type="button"
          onClick={() =>
            setZoom((z) => {
              const next = clampZoom(z - 0.3);
              setPan((p) => clampPan(p.x, p.y, next));
              return next;
            })
          }
          disabled={zoom <= 1}
          aria-label="Zoom out"
          className="w-10 h-9 flex items-center justify-center text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed border-b border-slate-200/80 cursor-pointer transition-colors"
        >
          <Minus size={18} />
        </button>
        <button
          type="button"
          onClick={handleResetView}
          aria-label="Recenter map"
          title="Recenter map"
          className="w-10 h-9 flex items-center justify-center text-[#1A73E8] hover:bg-blue-50 cursor-pointer transition-colors"
        >
          <LocateFixed size={17} />
        </button>
      </div>
    </div>
  );
};

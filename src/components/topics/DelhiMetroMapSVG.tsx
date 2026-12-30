import React from 'react';
import { motion } from 'motion/react';

export type MetroLineId =
  | 'red'
  | 'yellow'
  | 'blue'
  | 'airport'
  | 'green'
  | 'violet'
  | 'pink'
  | 'magenta';

export interface MetroStation {
  id: string;
  name: string;
  x: number;
  y: number;
  lines: MetroLineId[];
  interchange?: boolean;
  labelPos?: 'top' | 'bottom' | 'left' | 'right';
}

export const METRO_LINE_META: Record<
  MetroLineId,
  { name: string; color: string; num: number }
> = {
  red: { name: 'Red Line', color: '#DC2626', num: 1 },
  yellow: { name: 'Yellow Line', color: '#EAB308', num: 2 },
  blue: { name: 'Blue Line', color: '#2563EB', num: 3 },
  airport: { name: 'Airport Express Line', color: '#EA580C', num: 4 },
  green: { name: 'Green Line', color: '#16A34A', num: 5 },
  violet: { name: 'Violet Line', color: '#7C3AED', num: 6 },
  pink: { name: 'Pink Line', color: '#EC4899', num: 7 },
  magenta: { name: 'Magenta Line', color: '#C026D3', num: 8 },
};

export const METRO_STATIONS: MetroStation[] = [
  { id: 'mundka', name: 'Mundka', x: 52, y: 74, lines: ['green'], labelPos: 'bottom' },
  { id: 'ashok_park', name: 'Ashok Park', x: 145, y: 74, lines: ['green'], interchange: true, labelPos: 'top' },
  { id: 'kashmeri_gate', name: 'Kashmeri Gate', x: 268, y: 40, lines: ['red', 'yellow', 'violet'], interchange: true, labelPos: 'top' },
  { id: 'dilshad_garden', name: 'Dilshad Garden', x: 465, y: 40, lines: ['red'], labelPos: 'top' },
  { id: 'kriti_nagar', name: 'Kriti Nagar', x: 145, y: 122, lines: ['green', 'blue'], interchange: true, labelPos: 'left' },
  { id: 'rajouri_garden', name: 'Rajouri Garden', x: 108, y: 152, lines: ['blue', 'pink'], interchange: true, labelPos: 'left' },
  { id: 'janakpuri_west', name: 'Janakpuri West', x: 84, y: 190, lines: ['blue', 'magenta'], interchange: true, labelPos: 'left' },
  { id: 'dwarka_sec_21', name: 'Dwarka Sec 21', x: 46, y: 215, lines: ['blue', 'airport'], interchange: true, labelPos: 'bottom' },
  { id: 'new_delhi_stn', name: 'New Delhi Stn.', x: 268, y: 88, lines: ['yellow', 'airport'], interchange: true, labelPos: 'right' },
  { id: 'rajiv_chowk', name: 'Rajiv Chowk', x: 268, y: 126, lines: ['yellow', 'blue'], interchange: true, labelPos: 'right' },
  { id: 'supreme_court', name: 'Supreme Court', x: 356, y: 126, lines: ['blue'], labelPos: 'top' },
  { id: 'yamuna_bank', name: 'Yamuna Bank', x: 416, y: 126, lines: ['blue'], interchange: true, labelPos: 'top' },
  { id: 'vaishali', name: 'Vaishali', x: 505, y: 94, lines: ['blue'], labelPos: 'top' },
  { id: 'mayur_vihar', name: 'Mayur Vihar', x: 422, y: 174, lines: ['blue', 'pink'], interchange: true, labelPos: 'right' },
  { id: 'noida_cc', name: 'Noida City Centre', x: 486, y: 205, lines: ['blue'], labelPos: 'right' },
  { id: 'botanical_garden', name: 'Botanical Garden', x: 438, y: 224, lines: ['blue', 'magenta'], interchange: true, labelPos: 'right' },
  { id: 'central_sec', name: 'Central Secretariat', x: 268, y: 162, lines: ['yellow', 'violet'], interchange: true, labelPos: 'left' },
  { id: 'ina', name: 'INA', x: 268, y: 196, lines: ['yellow', 'pink'], interchange: true, labelPos: 'left' },
  { id: 'hauz_khas', name: 'Hauz Khas', x: 268, y: 230, lines: ['yellow', 'magenta'], interchange: true, labelPos: 'left' },
  { id: 'kalkaji_mandir', name: 'Kalkaji Mandir', x: 364, y: 230, lines: ['violet', 'magenta'], interchange: true, labelPos: 'top' },
  { id: 'badarpur', name: 'Badarpur', x: 382, y: 280, lines: ['violet'], labelPos: 'right' },
  { id: 'aerocity', name: 'Delhi Aerocity', x: 138, y: 215, lines: ['airport'], labelPos: 'bottom' },
  { id: 'saket', name: 'Saket', x: 268, y: 252, lines: ['yellow'], labelPos: 'right' },
  { id: 'qutb_minar', name: 'Qutb Minar', x: 268, y: 269, lines: ['yellow'], labelPos: 'right' },
  { id: 'chattarpur', name: 'Chattarpur', x: 268, y: 288, lines: ['yellow'], labelPos: 'right' },
  { id: 'gurugram', name: 'Millenium City Centre', x: 210, y: 312, lines: ['yellow'], labelPos: 'right' },
];

const INTERMEDIATE_DOTS: Array<{ x: number; y: number; line: MetroLineId }> = [
  // Yellow line intermediate stops matching NCERT p. 175
  { x: 268, y: 241, line: 'yellow' },
  { x: 268, y: 213, line: 'yellow' },
  { x: 268, y: 179, line: 'yellow' },
  { x: 268, y: 144, line: 'yellow' },
  { x: 268, y: 64, line: 'yellow' },
  // Blue line stops between Rajiv Chowk -> Supreme Court -> Yamuna Bank -> Mayur Vihar -> Botanical Garden
  { x: 298, y: 126, line: 'blue' },
  { x: 327, y: 126, line: 'blue' },
  { x: 386, y: 126, line: 'blue' },
  { x: 418, y: 144, line: 'blue' },
  { x: 420, y: 160, line: 'blue' },
  { x: 448, y: 187, line: 'blue' },
  { x: 468, y: 196, line: 'blue' },
  { x: 462, y: 215, line: 'blue' },
  // Magenta line intermediate stops
  { x: 292, y: 230, line: 'magenta' },
  { x: 316, y: 230, line: 'magenta' },
  { x: 340, y: 230, line: 'magenta' },
  { x: 389, y: 228, line: 'magenta' },
  { x: 414, y: 226, line: 'magenta' },
  // Pink line intermediate stops
  { x: 306, y: 190, line: 'pink' },
  { x: 344, y: 185, line: 'pink' },
  { x: 383, y: 179, line: 'pink' },
  // Violet line intermediate stops
  { x: 292, y: 179, line: 'violet' },
  { x: 316, y: 196, line: 'violet' },
  { x: 340, y: 213, line: 'violet' },
];

const LINE_POLYLINES: Array<{ id: MetroLineId; d: string; dashed?: boolean }> = [
  { id: 'red', d: 'M 75 40 L 268 40 L 465 40' },
  { id: 'yellow', d: 'M 268 20 L 268 286 L 210 312' },
  { id: 'blue', d: 'M 46 215 L 84 190 L 108 152 L 145 122 L 268 126 L 416 126 L 505 94 M 416 126 L 422 174 L 486 205 L 438 224' },
  { id: 'airport', d: 'M 46 215 L 138 215 L 268 88', dashed: true },
  { id: 'green', d: 'M 52 74 L 145 74 L 145 122' },
  { id: 'violet', d: 'M 268 40 L 325 96 L 268 162 L 364 230 L 382 280' },
  { id: 'pink', d: 'M 108 152 L 268 196 L 422 174 L 460 118' },
  { id: 'magenta', d: 'M 84 190 L 268 230 L 364 230 L 438 224' },
];

export const DelhiMetroMapSVG: React.FC<{
  highlightLine?: MetroLineId | null;
  highlightInterchanges?: boolean;
  selectedStationId?: string | null;
  activeRoutePoints?: Array<[number, number]>;
  trainProgress?: number; // 0..1 along activeRoutePoints
  onClickStation?: (station: MetroStation) => void;
}> = ({
  highlightLine = null,
  highlightInterchanges = false,
  selectedStationId = null,
  activeRoutePoints = [],
  trainProgress = 0,
  onClickStation,
}) => {
  // Compute moving metro train dot along activeRoutePoints
  let trainPos: [number, number] | null = null;
  if (activeRoutePoints.length >= 2) {
    const segs: number[] = [];
    let total = 0;
    for (let i = 0; i < activeRoutePoints.length - 1; i++) {
      const len = Math.hypot(
        activeRoutePoints[i + 1][0] - activeRoutePoints[i][0],
        activeRoutePoints[i + 1][1] - activeRoutePoints[i][1]
      );
      segs.push(len);
      total += len;
    }
    const target = Math.max(0, Math.min(1, trainProgress)) * total;
    let acc = 0;
    for (let i = 0; i < segs.length; i++) {
      if (target <= acc + segs[i] || i === segs.length - 1) {
        const t = segs[i] > 0 ? (target - acc) / segs[i] : 0;
        trainPos = [
          activeRoutePoints[i][0] + (activeRoutePoints[i + 1][0] - activeRoutePoints[i][0]) * t,
          activeRoutePoints[i][1] + (activeRoutePoints[i + 1][1] - activeRoutePoints[i][1]) * t,
        ];
        break;
      }
      acc += segs[i];
    }
  }

  return (
    <svg
      viewBox="0 0 560 328"
      className="w-full h-full rounded-xl bg-white border border-slate-200 select-none"
      aria-label="Delhi Metro Train Stations Map"
    >
      {/* Subtle Yamuna river ribbon on East */}
      <path
        d="M 380 0 Q 396 90 388 180 T 412 328"
        fill="none"
        stroke="#BAE6FD"
        strokeWidth="18"
        strokeOpacity="0.65"
      />
      <text x="396" y="30" fontSize="8.5" fontWeight="600" fill="#0284C7">
        Yamuna River
      </text>

      {/* Metro Lines */}
      {LINE_POLYLINES.map((lp) => {
        const meta = METRO_LINE_META[lp.id];
        const dimmed = Boolean(highlightLine && highlightLine !== lp.id);
        return (
          <path
            key={lp.id}
            d={lp.d}
            fill="none"
            stroke={meta.color}
            strokeWidth={highlightLine === lp.id ? 6 : 4.2}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={lp.dashed ? '6 4' : undefined}
            opacity={dimmed ? 0.2 : 0.92}
          />
        );
      })}

      {/* Highlighted Animated Active Route Overlay */}
      {activeRoutePoints.length >= 2 && (
        <motion.path
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.55 }}
          d={activeRoutePoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0]} ${p[1]}`).join(' ')}
          fill="none"
          stroke="#0F172A"
          strokeWidth="7.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity="0.22"
        />
      )}

      {/* Intermediate unnamed station dots */}
      {INTERMEDIATE_DOTS.map((dot, idx) => {
        const meta = METRO_LINE_META[dot.line];
        const dimmed = Boolean(highlightLine && highlightLine !== dot.line);
        return (
          <circle
            key={`dot-${idx}`}
            cx={dot.x}
            cy={dot.y}
            r="3.2"
            fill="#FFFFFF"
            stroke={meta.color}
            strokeWidth="1.6"
            opacity={dimmed ? 0.25 : 0.95}
          />
        );
      })}

      {/* Stations */}
      {METRO_STATIONS.map((st) => {
        const isSelected = selectedStationId === st.id;
        const primaryColor = METRO_LINE_META[st.lines[0]].color;
        const isInterchangeHi = highlightInterchanges && st.interchange;
        const dx = st.labelPos === 'left' ? -9 : st.labelPos === 'right' ? 9 : 0;
        const dy = st.labelPos === 'top' ? -9 : st.labelPos === 'bottom' ? 14 : 3;
        const anchor = st.labelPos === 'left' ? 'end' : st.labelPos === 'right' ? 'start' : 'middle';

        return (
          <g
            key={st.id}
            onClick={() => onClickStation?.(st)}
            className={onClickStation ? 'cursor-pointer' : undefined}
          >
            {/* Generous invisible tap target */}
            <circle cx={st.x} cy={st.y} r="13" fill="transparent" />

            {(isSelected || isInterchangeHi) && (
              <circle
                cx={st.x}
                cy={st.y}
                r="10.5"
                fill="none"
                stroke="#F59E0B"
                strokeWidth="2.4"
              />
            )}

            {st.interchange ? (
              <>
                <circle cx={st.x} cy={st.y} r="6.2" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.6" />
                <circle cx={st.x} cy={st.y} r="3.4" fill="#FFFFFF" stroke={primaryColor} strokeWidth="1.6" />
              </>
            ) : (
              <circle cx={st.x} cy={st.y} r="4.5" fill="#FFFFFF" stroke={primaryColor} strokeWidth="2.2" />
            )}

            <text
              x={st.x + dx}
              y={st.y + dy}
              textAnchor={anchor}
              fontSize={isSelected ? '9.5' : '8.2'}
              fontWeight={
                st.id === 'qutb_minar' ||
                st.id === 'supreme_court' ||
                st.id === 'rajiv_chowk' ||
                st.id === 'hauz_khas' ||
                st.id === 'botanical_garden' ||
                st.id === 'kalkaji_mandir' ||
                isSelected
                  ? '700'
                  : '600'
              }
              fill={isSelected ? '#1D4ED8' : '#0F172A'}
            >
              {st.name}
            </text>
          </g>
        );
      })}

      {/* Moving Metro Train Pod */}
      {trainPos && (
        <g transform={`translate(${trainPos[0]}, ${trainPos[1]})`}>
          <circle r="7.5" fill="#2563EB" stroke="#FFFFFF" strokeWidth="2" />
          <circle r="2.6" fill="#FDE047" />
        </g>
      )}
    </svg>
  );
};

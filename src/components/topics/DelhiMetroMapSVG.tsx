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
  labelOffset?: [number, number];
  labelAnchor?: 'start' | 'middle' | 'end';
  important?: boolean;
}

export const METRO_VIEWBOX_W = 1000;
export const METRO_VIEWBOX_H = 620;

export const METRO_LINE_META: Record<
  MetroLineId,
  { name: string; color: string; num: number; short: string }
> = {
  red: { name: 'Red Line', color: '#E11D48', num: 1, short: 'Red' },
  yellow: { name: 'Yellow Line', color: '#EAB308', num: 2, short: 'Yellow' },
  blue: { name: 'Blue Line', color: '#2563EB', num: 3, short: 'Blue' },
  airport: { name: 'Airport Express Line', color: '#F97316', num: 4, short: 'Airport' },
  green: { name: 'Green Line', color: '#16A34A', num: 5, short: 'Green' },
  violet: { name: 'Violet Line', color: '#7C3AED', num: 6, short: 'Violet' },
  pink: { name: 'Pink Line', color: '#EC4899', num: 7, short: 'Pink' },
  magenta: { name: 'Magenta Line', color: '#C026D3', num: 8, short: 'Magenta' },
};

/**
 * Exact schematic layout matching NCERT Class 5 Maths Ch. 14 p. 175 (1000 x 620 logical space)
 */
export const METRO_STATIONS: MetroStation[] = [
  {
    id: 'mundka',
    name: 'Mundka',
    x: 72,
    y: 34,
    lines: ['green'],
    labelOffset: [0, 17],
    labelAnchor: 'middle',
  },
  {
    id: 'ashok_park',
    name: 'Ashok Park',
    x: 424,
    y: 56,
    lines: ['green', 'red'],
    interchange: true,
    labelOffset: [-18, 22],
    labelAnchor: 'end',
  },
  {
    id: 'kashmeri_gate',
    name: 'Kashmeri Gate',
    x: 600,
    y: 76,
    lines: ['red', 'yellow', 'violet'],
    interchange: true,
    labelOffset: [16, 18],
    labelAnchor: 'start',
    important: true,
  },
  {
    id: 'dilshad_garden',
    name: 'Dilshad Garden',
    x: 892,
    y: 40,
    lines: ['red'],
    labelOffset: [0, 17],
    labelAnchor: 'middle',
  },
  {
    id: 'kriti_nagar',
    name: 'Kriti Nagar',
    x: 366,
    y: 94,
    lines: ['green', 'blue'],
    interchange: true,
    labelOffset: [16, 12],
    labelAnchor: 'start',
  },
  {
    id: 'rajouri_garden',
    name: 'Rajouri Garden',
    x: 314,
    y: 118,
    lines: ['blue', 'pink'],
    interchange: true,
    labelOffset: [12, 19],
    labelAnchor: 'start',
  },
  {
    id: 'janakpuri_west',
    name: 'Janakpuri West',
    x: 174,
    y: 158,
    lines: ['blue', 'magenta'],
    interchange: true,
    labelOffset: [15, 13],
    labelAnchor: 'start',
  },
  {
    id: 'dwarka_sec_21',
    name: 'Dwarka Sec 21',
    x: 108,
    y: 380,
    lines: ['blue', 'airport'],
    interchange: true,
    labelOffset: [-4, 21],
    labelAnchor: 'middle',
  },
  {
    id: 'airport',
    name: 'Airport',
    x: 196,
    y: 354,
    lines: ['airport'],
    labelOffset: [0, 17],
    labelAnchor: 'middle',
  },
  {
    id: 'aerocity',
    name: 'Delhi Aerocity',
    x: 296,
    y: 354,
    lines: ['airport'],
    labelOffset: [0, 17],
    labelAnchor: 'middle',
  },
  {
    id: 'new_delhi_stn',
    name: 'New Delhi Stn.',
    x: 576,
    y: 134,
    lines: ['yellow', 'airport'],
    interchange: true,
    labelOffset: [18, 3],
    labelAnchor: 'start',
    important: true,
  },
  {
    id: 'rajiv_chowk',
    name: 'Rajiv Chowk',
    x: 556,
    y: 162,
    lines: ['yellow', 'blue'],
    interchange: true,
    labelOffset: [17, -6],
    labelAnchor: 'start',
    important: true,
  },
  {
    id: 'supreme_court',
    name: 'Supreme Court',
    x: 636,
    y: 178,
    lines: ['blue'],
    labelOffset: [0, 19],
    labelAnchor: 'middle',
    important: true,
  },
  {
    id: 'yamuna_bank',
    name: 'Yamuna Bank',
    x: 704,
    y: 178,
    lines: ['blue'],
    interchange: true,
    labelOffset: [-8, -14],
    labelAnchor: 'middle',
  },
  {
    id: 'vaishali',
    name: 'Vaishali',
    x: 918,
    y: 86,
    lines: ['blue'],
    labelOffset: [0, -12],
    labelAnchor: 'middle',
  },
  {
    id: 'mayur_vihar',
    name: 'Mayur Vihar',
    x: 758,
    y: 244,
    lines: ['blue', 'pink'],
    interchange: true,
    labelOffset: [16, 4],
    labelAnchor: 'start',
    important: true,
  },
  {
    id: 'noida_cc',
    name: 'NOIDA City Centre',
    x: 954,
    y: 306,
    lines: ['blue'],
    labelOffset: [-8, -13],
    labelAnchor: 'middle',
  },
  {
    id: 'botanical_garden',
    name: 'Botanical Garden',
    x: 864,
    y: 344,
    lines: ['blue', 'magenta'],
    interchange: true,
    labelOffset: [2, 21],
    labelAnchor: 'middle',
    important: true,
  },
  {
    id: 'central_sec',
    name: 'Central Secretariat',
    x: 536,
    y: 206,
    lines: ['yellow', 'violet'],
    interchange: true,
    labelOffset: [16, 3],
    labelAnchor: 'start',
  },
  {
    id: 'ina',
    name: 'INA',
    x: 536,
    y: 308,
    lines: ['yellow', 'pink'],
    interchange: true,
    labelOffset: [15, -10],
    labelAnchor: 'start',
    important: true,
  },
  {
    id: 'hauz_khas',
    name: 'Hauz Khas',
    x: 536,
    y: 392,
    lines: ['yellow', 'magenta'],
    interchange: true,
    labelOffset: [16, -9],
    labelAnchor: 'start',
    important: true,
  },
  {
    id: 'kalkaji_mandir',
    name: 'Kalkaji Mandir',
    x: 684,
    y: 362,
    lines: ['violet', 'magenta'],
    interchange: true,
    labelOffset: [-4, -15],
    labelAnchor: 'middle',
    important: true,
  },
  {
    id: 'badarpur',
    name: 'Badarpur',
    x: 792,
    y: 480,
    lines: ['violet'],
    labelOffset: [0, 18],
    labelAnchor: 'middle',
  },
  {
    id: 'saket',
    name: 'Saket',
    x: 510,
    y: 456,
    lines: ['yellow'],
    labelOffset: [12, 4],
    labelAnchor: 'start',
  },
  {
    id: 'qutb_minar',
    name: 'Qutb Minar',
    x: 478,
    y: 488,
    lines: ['yellow'],
    labelOffset: [8, 19],
    labelAnchor: 'middle',
    important: true,
  },
  {
    id: 'chattarpur',
    name: 'Chattarpur',
    x: 388,
    y: 488,
    lines: ['yellow'],
    labelOffset: [0, -12],
    labelAnchor: 'middle',
  },
  {
    id: 'gurugram',
    name: 'Millenium City Centre Gurugram',
    x: 166,
    y: 598,
    lines: ['yellow'],
    labelOffset: [14, 4],
    labelAnchor: 'start',
  },
];

export interface MetroIntermediateDot {
  x: number;
  y: number;
  line: MetroLineId;
  interchangeLines?: MetroLineId[];
}

export const METRO_INTERMEDIATE_DOTS: MetroIntermediateDot[] = [
  // Green Line
  { x: 118, y: 34, line: 'green' },
  { x: 178, y: 56, line: 'green' },
  { x: 212, y: 56, line: 'green' },
  { x: 246, y: 56, line: 'green' },
  { x: 280, y: 56, line: 'green' },
  { x: 314, y: 56, line: 'green' },
  { x: 348, y: 56, line: 'green' },
  { x: 382, y: 56, line: 'green' },
  // Red Line
  { x: 480, y: 76, line: 'red' },
  { x: 512, y: 76, line: 'red' },
  { x: 544, y: 76, line: 'red' },
  { x: 572, y: 76, line: 'red' },
  { x: 638, y: 76, line: 'red' },
  { x: 672, y: 76, line: 'red' },
  { x: 706, y: 76, line: 'red' },
  { x: 744, y: 76, line: 'red', interchangeLines: ['red', 'pink'] },
  { x: 822, y: 40, line: 'red' },
  { x: 856, y: 40, line: 'red' },
  // Yellow Line
  { x: 600, y: 44, line: 'yellow' },
  { x: 536, y: 234, line: 'yellow' },
  { x: 536, y: 260, line: 'yellow' },
  { x: 536, y: 286, line: 'yellow' },
  { x: 536, y: 338, line: 'yellow' },
  { x: 536, y: 366, line: 'yellow' },
  { x: 536, y: 422, line: 'yellow' },
  { x: 442, y: 488, line: 'yellow' },
  { x: 354, y: 520, line: 'yellow' },
  { x: 276, y: 550, line: 'yellow' },
  { x: 228, y: 550, line: 'yellow' },
  { x: 184, y: 550, line: 'yellow' },
  // Blue Line West & Central
  { x: 104, y: 300, line: 'blue' },
  { x: 78, y: 274, line: 'blue' },
  { x: 52, y: 248, line: 'blue' },
  { x: 88, y: 184, line: 'blue' },
  { x: 120, y: 184, line: 'blue' },
  { x: 150, y: 184, line: 'blue' },
  { x: 232, y: 140, line: 'blue' },
  { x: 264, y: 140, line: 'blue' },
  { x: 294, y: 140, line: 'blue' },
  { x: 434, y: 122, line: 'blue' },
  { x: 462, y: 122, line: 'blue' },
  { x: 490, y: 122, line: 'blue' },
  { x: 518, y: 122, line: 'blue' },
  { x: 604, y: 178, line: 'blue' },
  // Blue Line East branches
  { x: 742, y: 168, line: 'blue' },
  { x: 798, y: 114, line: 'blue', interchangeLines: ['blue', 'pink'] },
  { x: 862, y: 114, line: 'blue' },
  { x: 732, y: 210, line: 'blue' },
  { x: 784, y: 274, line: 'blue' },
  { x: 812, y: 304, line: 'blue' },
  { x: 916, y: 344, line: 'blue' },
  // Airport Express Line
  { x: 448, y: 244, line: 'airport' },
  { x: 496, y: 200, line: 'airport' },
  // Violet Line
  { x: 622, y: 266, line: 'violet' },
  { x: 628, y: 308, line: 'violet', interchangeLines: ['pink', 'violet'] },
  { x: 648, y: 344, line: 'violet' },
  { x: 750, y: 390, line: 'violet' },
  { x: 774, y: 418, line: 'violet' },
  { x: 788, y: 446, line: 'violet' },
  // Pink Line
  { x: 334, y: 52, line: 'pink' },
  { x: 324, y: 84, line: 'pink' },
  { x: 318, y: 162, line: 'pink' },
  { x: 346, y: 204, line: 'pink' },
  { x: 392, y: 244, line: 'pink' },
  { x: 442, y: 278, line: 'pink' },
  { x: 584, y: 308, line: 'pink' },
  { x: 682, y: 292, line: 'pink' },
  { x: 722, y: 268, line: 'pink' },
  { x: 784, y: 200, line: 'pink' },
  { x: 794, y: 158, line: 'pink' },
  { x: 774, y: 92, line: 'pink' },
  // Magenta Line
  { x: 200, y: 198, line: 'magenta' },
  { x: 232, y: 238, line: 'magenta' },
  { x: 268, y: 276, line: 'magenta' },
  { x: 308, y: 310, line: 'magenta' },
  { x: 352, y: 340, line: 'magenta' },
  { x: 404, y: 368, line: 'magenta' },
  { x: 452, y: 384, line: 'magenta' },
  { x: 494, y: 392, line: 'magenta' },
  { x: 582, y: 392, line: 'magenta' },
  { x: 626, y: 392, line: 'magenta' },
  { x: 738, y: 356, line: 'magenta' },
  { x: 792, y: 350, line: 'magenta' },
  { x: 832, y: 346, line: 'magenta' },
];

export const METRO_LINE_PATHS: Array<{ id: MetroLineId; d: string; dashed?: boolean }> = [
  {
    id: 'green',
    d: 'M 72 34 L 122 34 L 146 56 L 424 56 L 424 82 L 366 94',
  },
  {
    id: 'red',
    d: 'M 412 16 L 424 56 L 446 76 L 744 76 L 786 40 L 892 40',
  },
  {
    id: 'yellow',
    d: 'M 600 14 L 600 76 L 576 134 L 556 162 L 536 206 L 536 422 L 510 456 L 478 488 L 388 488 L 322 550 L 184 550 L 166 570 L 166 598',
  },
  {
    id: 'blue',
    d: 'M 108 380 L 130 356 L 128 326 L 28 224 L 52 184 L 150 184 L 194 140 L 294 140 L 314 118 L 366 94 L 406 122 L 518 122 L 556 162 L 578 178 L 704 178 L 742 168 L 798 114 L 886 114 L 918 86 M 704 178 L 758 244 L 824 316 L 864 344 L 916 344 L 954 306',
  },
  {
    id: 'airport',
    d: 'M 108 380 L 136 354 L 296 354 L 374 282 L 408 282 L 576 134',
    dashed: true,
  },
  {
    id: 'violet',
    d: 'M 600 76 L 568 108 L 540 146 L 536 206 L 562 238 L 602 238 L 622 266 L 628 308 L 648 344 L 684 362 L 722 362 L 774 418 L 792 448 L 792 480',
  },
  {
    id: 'pink',
    d: 'M 344 16 Q 326 74 314 118 Q 312 186 382 236 Q 456 292 536 308 L 628 308 Q 706 290 758 244 Q 796 184 798 114 Q 778 90 744 76 L 744 18',
  },
  {
    id: 'magenta',
    d: 'M 174 158 Q 248 264 352 340 Q 438 388 536 392 L 626 392 L 684 362 Q 776 350 864 344',
  },
];

export const DelhiMetroMapSVG: React.FC<{
  highlightLine?: MetroLineId | null;
  highlightInterchanges?: boolean;
  selectedStationId?: string | null;
  activeRoutePoints?: Array<[number, number]>;
  trainProgress?: number;
  onClickStation?: (station: MetroStation) => void;
}> = ({
  highlightLine = null,
  highlightInterchanges = false,
  selectedStationId = null,
  activeRoutePoints = [],
  trainProgress = 0,
  onClickStation,
}) => {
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
      viewBox={`0 0 ${METRO_VIEWBOX_W} ${METRO_VIEWBOX_H}`}
      className="w-full h-full rounded-xl bg-[#F1F3F4] border border-slate-200 select-none"
      aria-label="Delhi Metro Train Stations Map"
    >
      <path
        d="M 656 -10 Q 674 110 662 185 T 736 335 T 888 530 L 950 630"
        fill="none"
        stroke="#AADAFF"
        strokeWidth="34"
        strokeLinecap="round"
      />
      {METRO_LINE_PATHS.map((lp) => {
        const meta = METRO_LINE_META[lp.id];
        const dimmed = Boolean(highlightLine && highlightLine !== lp.id);
        return (
          <path
            key={lp.id}
            d={lp.d}
            fill="none"
            stroke={meta.color}
            strokeWidth={highlightLine === lp.id ? 7 : 5}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={lp.dashed ? '8 5' : undefined}
            opacity={dimmed ? 0.2 : 0.94}
          />
        );
      })}

      {activeRoutePoints.length >= 2 && (
        <motion.path
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.5 }}
          d={activeRoutePoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0]} ${p[1]}`).join(' ')}
          fill="none"
          stroke="#1A73E8"
          strokeWidth="9"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity="0.32"
        />
      )}

      {METRO_STATIONS.map((st) => {
        const isSelected = selectedStationId === st.id;
        const primaryColor = METRO_LINE_META[st.lines[0]].color;
        const isInterchangeHi = highlightInterchanges && st.interchange;
        const [dx, dy] = st.labelOffset ?? [0, -12];
        const anchor = st.labelAnchor ?? 'middle';
        return (
          <g
            key={st.id}
            onClick={() => onClickStation?.(st)}
            className={onClickStation ? 'cursor-pointer' : undefined}
          >
            <circle cx={st.x} cy={st.y} r="18" fill="transparent" />
            {(isSelected || isInterchangeHi) && (
              <circle cx={st.x} cy={st.y} r="13" fill="none" stroke="#F59E0B" strokeWidth="3" />
            )}
            <circle cx={st.x} cy={st.y} r={st.interchange ? 7 : 5.5} fill="#FFFFFF" stroke={primaryColor} strokeWidth="2.5" />
            <text
              x={st.x + dx}
              y={st.y + dy}
              textAnchor={anchor}
              fontSize="11.5"
              fontWeight="700"
              fill={isSelected ? '#1967D2' : '#202124'}
              paintOrder="stroke"
              stroke="#FFFFFF"
              strokeWidth="3.2"
              strokeLinejoin="round"
            >
              {st.name}
            </text>
          </g>
        );
      })}

      {trainPos && (
        <g transform={`translate(${trainPos[0]}, ${trainPos[1]})`}>
          <circle r="9" fill="#1A73E8" stroke="#FFFFFF" strokeWidth="2.5" />
          <circle r="3.5" fill="#FDE047" />
        </g>
      )}
    </svg>
  );
};

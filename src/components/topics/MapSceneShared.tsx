import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Compass, Eye, HelpCircle, Lightbulb, RotateCcw } from 'lucide-react';
import { Mascot3D } from '../mascot/Mascot3D';
import { MascotMood } from '../mascot/mascotTypes';
import bharatpurCranesArt from '../../assets/images/ch14_bharatpur_cranes_1796819309576.jpg';
import delhiZooBusArt from '../../assets/images/ch14_delhi_zoo_bus_1796819310532.jpg';
import charGirlExplorer from '../../assets/images/char_girl_explorer.webp';
import charBoyCurious from '../../assets/images/char_boy_curious.webp';
import charManuGuide from '../../assets/images/char_manu_guide.webp';
import charSiberianCrane from '../../assets/images/char_siberian_crane.webp';

export const MAP_ART = {
  bharatpurCranes: bharatpurCranesArt,
  delhiZooBus: delhiZooBusArt,
  girlExplorer: charGirlExplorer,
  boyCurious: charBoyCurious,
  manuGuide: charManuGuide,
  siberianCrane: charSiberianCrane,
} as const;

export type MapWorldTheme = 'sunrise' | 'meadow' | 'room' | 'city' | 'metro' | 'zoo';

let sharedAudioCtx: AudioContext | null = null;

export function playMapSound(kind: 'click' | 'hop' | 'match' | 'error' | 'win', pitchOffset = 0) {
  try {
    if (typeof window === 'undefined') return;
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    if (!sharedAudioCtx) sharedAudioCtx = new AudioCtor();
    const ctx = sharedAudioCtx;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const playTone = (
      freq: number,
      start: number,
      dur: number,
      vol = 0.055,
      type: OscillatorType = 'sine'
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(vol, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    };

    if (kind === 'click') {
      playTone(540 + (pitchOffset % 5) * 30, now, 0.07, 0.04, 'sine');
    } else if (kind === 'hop') {
      playTone(430 + (pitchOffset % 8) * 32, now, 0.1, 0.045, 'triangle');
    } else if (kind === 'match') {
      playTone(523.25, now, 0.11, 0.055, 'sine');
      playTone(659.25, now + 0.07, 0.16, 0.055, 'sine');
    } else if (kind === 'error') {
      playTone(215, now, 0.16, 0.05, 'triangle');
    } else if (kind === 'win') {
      playTone(523.25, now, 0.11, 0.055, 'sine');
      playTone(659.25, now + 0.08, 0.11, 0.055, 'sine');
      playTone(783.99, now + 0.16, 0.24, 0.065, 'sine');
    }
  } catch {
    // Audio feedback is strictly optional
  }
}

const THEME_GRADIENTS: Record<MapWorldTheme, string> = {
  sunrise: 'from-[#FFEDD5] via-[#FEF3C7] to-[#E0F2FE]',
  meadow: 'from-[#DBEAFE] via-[#F0FDF4] to-[#DCFCE7]',
  room: 'from-[#F1F5F9] via-[#FFFBEB] to-[#E0F2FE]',
  city: 'from-[#E0F2FE] via-[#F8FAFC] to-[#ECFDF5]',
  metro: 'from-[#EFF6FF] via-[#F8FAFC] to-[#EEF2FF]',
  zoo: 'from-[#DCFCE7] via-[#F0FDF4] to-[#FEF9C3]',
};

export const MapWorldBackdrop: React.FC<{ theme?: MapWorldTheme }> = ({ theme = 'meadow' }) => {
  const hillBack =
    theme === 'sunrise'
      ? '#FDE68A'
      : theme === 'city' || theme === 'metro'
      ? '#CBD5E1'
      : theme === 'room'
      ? '#E2E8F0'
      : '#86EFAC';
  const hillFront =
    theme === 'sunrise'
      ? '#FCD34D'
      : theme === 'city' || theme === 'metro'
      ? '#93C5FD'
      : theme === 'room'
      ? '#CBD5E1'
      : '#4ADE80';

  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden bg-gradient-to-b ${THEME_GRADIENTS[theme]}`}
      aria-hidden="true"
    >
      <div className="absolute -top-12 right-16 w-48 h-48 rounded-full blur-2xl bg-amber-100/75" />
      <svg
        viewBox="0 0 1440 240"
        preserveAspectRatio="xMidYMin slice"
        className="absolute top-0 left-0 w-full h-[32%] opacity-75"
      >
        <g fill="#FFFFFF" fillOpacity="0.78">
          <rect x="90" y="34" width="104" height="24" rx="12" />
          <circle cx="122" cy="34" r="19" />
          <circle cx="152" cy="30" r="22" />
          <rect x="640" y="22" width="88" height="20" rx="10" />
          <circle cx="670" cy="22" r="16" />
          <circle cx="696" cy="20" r="18" />
          <rect x="1150" y="42" width="114" height="26" rx="13" />
          <circle cx="1186" cy="40" r="20" />
          <circle cx="1220" cy="36" r="24" />
        </g>
      </svg>
      <svg
        viewBox="0 0 1440 320"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 w-full h-[40%]"
      >
        <path
          d="M 0 140 Q 260 66 560 120 T 1080 110 T 1440 128 L 1440 320 L 0 320 Z"
          fill={hillBack}
          fillOpacity="0.4"
        />
        <path
          d="M 0 184 Q 360 124 720 166 T 1300 154 L 1440 170 L 1440 320 L 0 320 Z"
          fill={hillFront}
          fillOpacity="0.28"
        />
      </svg>
    </div>
  );
};

export const FullscreenStorySlide: React.FC<{
  image: string;
  alt: string;
  kicker: string;
  headline: React.ReactNode;
  narration: string;
  ctaLabel: string;
  onStart: () => void;
}> = ({ image, alt, kicker, headline, narration, ctaLabel, onStart }) => {
  const [typed, setTyped] = useState('');
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setTyped('');
    let idx = 0;
    const t = window.setInterval(() => {
      if (idx < narration.length) {
        setTyped(narration.slice(0, idx + 1));
        idx++;
      } else {
        window.clearInterval(t);
      }
    }, 18);
    return () => window.clearInterval(t);
  }, [narration]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.28 }}
      className="relative w-full h-full overflow-hidden flex flex-col justify-end bg-slate-900"
    >
      {!imgError ? (
        <img
          src={image}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-amber-800 via-sky-900 to-slate-950" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-950/50 to-slate-950/15" />

      <div
        className="relative z-10 w-full max-w-4xl mx-auto px-6 sm:px-10 pb-10 sm:pb-12 text-center sm:text-left flex flex-col sm:flex-row sm:items-end justify-between gap-6"
        data-no-tap="true"
      >
        <div className="max-w-2xl">
          <div className="text-sm font-semibold text-amber-300 mb-2">{kicker}</div>
          <h1 className="text-3xl sm:text-5xl font-bold text-white tracking-tight leading-tight mb-3 text-balance">
            {headline}
          </h1>
          <p className="text-base sm:text-xl text-slate-100 leading-relaxed font-medium min-h-[3.2rem]">
            {typed}
          </p>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onStart();
          }}
          className="min-h-[48px] shrink-0 inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-base transition-colors cursor-pointer shadow-lg whitespace-nowrap"
        >
          <span>{ctaLabel}</span>
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </motion.div>
  );
};

export const STAGE_CANVAS_W = 1040;
export const STAGE_CANVAS_H = 600;

/**
 * Proportional zero-scroll open-world canvas:
 * expands cleanly on large displays and scales down proportionally on small viewports with zero scrollbars.
 */
export const OpenWorldStage: React.FC<{
  theme?: MapWorldTheme;
  onTap?: (e: React.MouseEvent<HTMLDivElement>) => void;
  children: React.ReactNode;
}> = ({ theme = 'meadow', onTap, children }) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [boardScale, setBoardScale] = useState(1);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const updateScale = () => {
      const rect = el.getBoundingClientRect();
      const padX = rect.width < 520 ? 12 : 24;
      const padY = rect.height < 420 ? 10 : 18;
      const availW = Math.max(220, rect.width - padX);
      const availH = Math.max(180, rect.height - padY);
      const nextScale = Math.min(availW / STAGE_CANVAS_W, availH / STAGE_CANVAS_H, 1.48);
      setBoardScale(nextScale);
    };

    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    window.addEventListener('resize', updateScale);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateScale);
    };
  }, []);

  return (
    <div
      ref={viewportRef}
      onClick={onTap}
      className="relative w-full h-full overflow-hidden flex flex-col items-center justify-center font-sans select-none"
    >
      <MapWorldBackdrop theme={theme} />
      <div
        className="relative z-10 overflow-visible shrink-0"
        style={{
          width: STAGE_CANVAS_W * boardScale,
          height: STAGE_CANVAS_H * boardScale,
        }}
      >
        <div
          style={{
            width: STAGE_CANVAS_W,
            height: STAGE_CANVAS_H,
            transform: `scale(${boardScale})`,
            transformOrigin: 'top left',
          }}
          className="absolute top-0 left-0 flex flex-col px-5 py-3 gap-2.5 overflow-hidden"
        >
          {children}
        </div>
      </div>
    </div>
  );
};

export const QuestionPromptBanner: React.FC<{
  question: React.ReactNode;
  instruction?: React.ReactNode;
}> = ({ question, instruction }) => (
  <div className="shrink-0 rounded-xl bg-white/95 border border-sky-200/90 px-4 py-2 flex items-center gap-2.5 shadow-2xs">
    <HelpCircle size={18} className="text-blue-600 shrink-0" />
    <div className="min-w-0 flex-1">
      <div className="text-sm sm:text-[15px] font-bold text-slate-900 leading-snug">
        {question}
      </div>
      {instruction && (
        <div className="text-xs font-medium text-slate-600 mt-0.5 leading-snug">
          {instruction}
        </div>
      )}
    </div>
  </div>
);

export const StageHeaderBar: React.FC<{
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  tabs?: Array<{ id: string; label: string; done?: boolean }>;
  activeTab?: string;
  onSelectTab?: (id: string) => void;
  showClue?: boolean;
  onToggleClue?: () => void;
  showAnswer?: boolean;
  onToggleAnswer?: () => void;
  onReset?: () => void;
  clueText?: React.ReactNode;
  answerText?: React.ReactNode;
}> = ({
  title,
  subtitle,
  tabs,
  activeTab,
  onSelectTab,
  showClue,
  onToggleClue,
  showAnswer,
  onToggleAnswer,
  onReset,
  clueText,
  answerText,
}) => (
  <div className="relative z-30 shrink-0 flex flex-col gap-1" data-no-tap="true">
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
      <div className="min-w-0">
        <h1 className="text-xl sm:text-[22px] font-bold text-slate-900 tracking-tight leading-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="text-xs text-slate-600 font-medium leading-snug">
            {subtitle}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
        {tabs &&
          onSelectTab &&
          tabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTab(t.id)}
                className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-blue-600 text-white border-blue-700 shadow-xs'
                    : t.done
                    ? 'bg-emerald-50/95 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                    : 'bg-white/95 text-slate-700 border-slate-200 hover:bg-white'
                }`}
              >
                {t.label}
                {t.done ? ' ✓' : ''}
              </button>
            );
          })}

        {onToggleClue && (
          <button
            type="button"
            onClick={onToggleClue}
            className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              showClue
                ? 'bg-amber-100 border-amber-400 text-amber-950'
                : 'bg-white/95 hover:bg-white border-slate-200 text-slate-700'
            }`}
          >
            <Lightbulb size={14} className="text-amber-600 shrink-0" />
            <span>Clue</span>
          </button>
        )}

        {onToggleAnswer && (
          <button
            type="button"
            onClick={onToggleAnswer}
            className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              showAnswer
                ? 'bg-emerald-100 border-emerald-400 text-emerald-950'
                : 'bg-white/95 hover:bg-white border-slate-200 text-slate-700'
            }`}
          >
            <Eye size={14} className="text-emerald-600 shrink-0" />
            <span>Answer</span>
          </button>
        )}

        {onReset && (
          <button
            type="button"
            onClick={onReset}
            aria-label="Reset activity"
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center p-2 rounded-xl bg-white/95 hover:bg-white border border-slate-200 text-slate-600 transition-colors cursor-pointer"
          >
            <RotateCcw size={15} />
          </button>
        )}
      </div>
    </div>

    {(showClue && clueText) || (showAnswer && answerText) ? (
      <div
        className={`absolute right-0 top-full mt-1.5 z-40 max-w-lg px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold tabular-nums shadow-lg flex items-start gap-3 ${
          showAnswer
            ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
            : 'bg-amber-50 border-amber-400 text-amber-950'
        }`}
      >
        <span className="flex-1 leading-snug">{showAnswer ? answerText : clueText}</span>
        <button
          type="button"
          onClick={showAnswer ? onToggleAnswer : onToggleClue}
          aria-label="Close popup"
          className="shrink-0 text-slate-500 hover:text-slate-800 font-bold leading-none px-1 cursor-pointer"
        >
          ×
        </button>
      </div>
    ) : null}
  </div>
);

export const SezyCoachBanner: React.FC<{
  mood: MascotMood;
  message: React.ReactNode;
  tone?: 'neutral' | 'success' | 'error';
  action?: React.ReactNode;
}> = ({ mood, message, tone = 'neutral', action }) => (
  <div
    data-no-tap="true"
    className={`shrink-0 mt-auto rounded-2xl border px-4 py-1.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-colors ${
      tone === 'success'
        ? 'bg-emerald-50/95 border-emerald-300 text-emerald-950'
        : tone === 'error'
        ? 'bg-rose-50/95 border-rose-300 text-rose-900'
        : 'bg-white/95 border-slate-200/90 text-slate-800'
    }`}
  >
    <div className="flex items-center gap-3 min-w-0">
      <div className="shrink-0 -my-1">
        <Mascot3D mood={mood} width={42} height={46} />
      </div>
      <div className="text-xs sm:text-sm font-semibold leading-snug tabular-nums">
        {message}
      </div>
    </div>
    {action && <div className="shrink-0 flex items-center gap-2">{action}</div>}
  </div>
);

export const StepProgressHeader: React.FC<{
  current: number;
  total: number;
  completedFlags: boolean[];
  onSelect: (idx: number) => void;
  label?: string;
}> = ({ current, total, completedFlags, onSelect, label }) => (
  <div className="shrink-0 flex items-center justify-between gap-2 pb-1 border-b border-slate-200/70">
    <span className="text-xs font-semibold text-slate-700 tabular-nums">
      {label ? `${label} · ` : ''}Step {current + 1} of {total}
    </span>
    <div className="flex items-center gap-1 flex-wrap justify-end">
      {Array.from({ length: total }).map((_, idx) => {
        const active = idx === current;
        const done = completedFlags[idx];
        return (
          <button
            key={idx}
            type="button"
            onClick={() => onSelect(idx)}
            aria-label={`Go to step ${idx + 1}`}
            className={`min-w-[26px] h-6 px-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer tabular-nums ${
              active
                ? 'bg-blue-600 text-white border-blue-700'
                : done
                ? 'bg-emerald-100 text-emerald-800 border-emerald-300 hover:bg-emerald-200'
                : 'bg-white/90 text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {done && !active ? `${idx + 1}✓` : idx + 1}
          </button>
        );
      })}
    </div>
  </div>
);

/**
 * Clean 8-point Compass Rose SVG for pages where North-East-South-West clarity is helpful.
 */
export const CompassRoseBadge: React.FC<{
  size?: number;
  highlight?: 'North' | 'South' | 'East' | 'West' | 'North-East' | 'North-West' | 'South-East' | 'South-West' | null;
  onSelectDirection?: (dir: 'North' | 'South' | 'East' | 'West') => void;
}> = ({ size = 100, highlight = null, onSelectDirection }) => {
  const dirs: Array<{
    id: 'North' | 'East' | 'South' | 'West';
    short: string;
    x: number;
    y: number;
  }> = [
    { id: 'North', short: 'N', x: 50, y: 12 },
    { id: 'East', short: 'E', x: 88, y: 54 },
    { id: 'South', short: 'S', x: 50, y: 94 },
    { id: 'West', short: 'W', x: 12, y: 54 },
  ];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className="select-none shrink-0"
      aria-label="Compass Rose showing North, South, East, West"
    >
      <circle cx="50" cy="50" r="32" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.8" />
      <circle cx="50" cy="50" r="24" fill="none" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="3 2" />
      {/* Diagonal minor points */}
      <polygon points="50,50 66,34 55,45" fill="#CBD5E1" />
      <polygon points="50,50 66,66 55,55" fill="#CBD5E1" />
      <polygon points="50,50 34,66 45,55" fill="#CBD5E1" />
      <polygon points="50,50 34,34 45,45" fill="#CBD5E1" />

      {/* Cardinal needles */}
      <polygon
        points="50,20 55,50 45,50"
        fill={highlight === 'North' ? '#2563EB' : '#EF4444'}
      />
      <polygon
        points="50,80 55,50 45,50"
        fill={highlight === 'South' ? '#2563EB' : '#64748B'}
      />
      <polygon
        points="80,50 50,55 50,45"
        fill={highlight === 'East' ? '#2563EB' : '#F59E0B'}
      />
      <polygon
        points="20,50 50,55 50,45"
        fill={highlight === 'West' ? '#2563EB' : '#64748B'}
      />
      <circle cx="50" cy="50" r="4" fill="#0F172A" />

      {dirs.map((d) => {
        const isHi = highlight === d.id;
        return (
          <g
            key={d.id}
            onClick={() => onSelectDirection?.(d.id)}
            className={onSelectDirection ? 'cursor-pointer' : undefined}
          >
            <text
              x={d.x}
              y={d.y}
              textAnchor="middle"
              fontSize="12"
              fontWeight="700"
              fill={isHi ? '#1D4ED8' : d.id === 'North' ? '#DC2626' : '#0F172A'}
            >
              {d.short}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

export const CompassMiniIcon: React.FC<{ className?: string }> = ({ className = '' }) => (
  <Compass size={16} className={className} />
);

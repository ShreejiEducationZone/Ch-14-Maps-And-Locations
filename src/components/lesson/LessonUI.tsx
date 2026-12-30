import React, { useEffect } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  Lightbulb,
  RotateCcw,
} from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { Mascot3D } from '../mascot/Mascot3D';
import { MascotMood } from '../mascot/mascotTypes';

export const LessonStage: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <div
    className={`w-full h-full flex flex-col justify-between gap-1.5 overflow-hidden select-none font-sans ${className}`}
  >
    {children}
  </div>
);

export const LessonTopBar: React.FC<{
  sectionLabel: string;
  partLabel: string;
  subtitle?: string;
  totalSlides: number;
  currentSlide: number; // 1-indexed
  completedSlides?: number[]; // 1-indexed
  bonusFromSlide?: number; // 1-indexed start of Bonus slides
  onSelectSlide: (slide: number) => void;
  showClue?: boolean;
  onToggleClue?: () => void;
  clueText?: React.ReactNode;
  showAnswer?: boolean;
  onToggleAnswer?: () => void;
  answerText?: React.ReactNode;
  onReset: () => void;
}> = ({
  sectionLabel,
  partLabel,
  subtitle,
  totalSlides,
  currentSlide,
  completedSlides = [],
  bonusFromSlide,
  onSelectSlide,
  showClue = false,
  onToggleClue,
  clueText,
  showAnswer = false,
  onToggleAnswer,
  answerText,
  onReset,
}) => {
  const { currentTopicId, pendingSlideJump, clearSlideJump } = useAppContext();

  useEffect(() => {
    if (!pendingSlideJump || pendingSlideJump.topicId !== currentTopicId) return;
    const clamped = Math.max(1, Math.min(totalSlides, pendingSlideJump.slide));
    onSelectSlide(clamped);
    clearSlideJump();
  }, [pendingSlideJump, currentTopicId, totalSlides, onSelectSlide, clearSlideJump]);

  const isActivity = currentSlide > 1;
  const showBanner = isActivity && ((showClue && clueText) || (showAnswer && answerText));
  const circleSize = totalSlides >= 8 ? 'w-7 h-7' : 'w-8 h-8';

  return (
    <div className="shrink-0 flex flex-col gap-1">
      <div className="flex items-center justify-between gap-3 min-h-[38px]">
        {/* Zone 1: Left Red Textbook Label + subtle subtitle */}
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className="bg-red-600 text-white rounded-full px-3.5 py-1 text-sm font-bold whitespace-nowrap shrink-0">
            {sectionLabel} · {partLabel}
          </span>
          {subtitle && (
            <span className="text-sm font-medium text-slate-600 truncate">
              · {subtitle}
            </span>
          )}
        </div>

        {/* Zone 2: Center Circular Slide Numbers (with optional Bonus section) */}
        <div className="flex items-center gap-1 shrink-0">
          {Array.from({ length: totalSlides }).map((_, idx) => {
            const slideNum = idx + 1;
            const active = slideNum === currentSlide;
            const done = completedSlides.includes(slideNum);
            const isBonus = Boolean(bonusFromSlide && slideNum >= bonusFromSlide);

            return (
              <React.Fragment key={slideNum}>
                {bonusFromSlide && slideNum === bonusFromSlide && (
                  <div className="flex items-center gap-1.5 pl-1 pr-0.5">
                    <span className="h-4 w-px bg-slate-200" aria-hidden="true" />
                    <span className="text-[11px] font-semibold text-amber-700 whitespace-nowrap">
                      Bonus
                    </span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => onSelectSlide(slideNum)}
                  aria-label={isBonus ? `Bonus Slide ${slideNum}` : `Slide ${slideNum}`}
                  aria-current={active ? 'step' : undefined}
                  className={`${circleSize} rounded-full flex items-center justify-center text-xs font-semibold tabular-nums border transition-colors cursor-pointer ${
                    active
                      ? isBonus
                        ? 'bg-amber-500 text-white border-amber-500'
                        : 'bg-blue-600 text-white border-blue-600'
                      : done
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300 hover:bg-emerald-200/80'
                      : isBonus
                      ? 'bg-amber-50/75 text-amber-900 border-amber-200 hover:bg-amber-100/80'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  {slideNum}
                </button>
              </React.Fragment>
            );
          })}
        </div>

        {/* Zone 3: Right Per-Slide Utility Buttons */}
        <div className="flex items-center justify-end gap-1.5 flex-1 shrink-0">
          {isActivity && onToggleClue && (
            <button
              type="button"
              onClick={onToggleClue}
              aria-pressed={showClue}
              className={`min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                showClue
                  ? 'bg-amber-100 border-amber-400 text-amber-950'
                  : 'bg-white/90 hover:bg-white border-slate-200 text-slate-700'
              }`}
            >
              <Lightbulb size={14} className="text-amber-600 shrink-0" />
              <span>Clue</span>
            </button>
          )}
          {isActivity && onToggleAnswer && (
            <button
              type="button"
              onClick={onToggleAnswer}
              aria-pressed={showAnswer}
              className={`min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                showAnswer
                  ? 'bg-blue-100 border-blue-400 text-blue-950'
                  : 'bg-white/90 hover:bg-white border-slate-200 text-slate-700'
              }`}
            >
              <Eye size={14} className="text-blue-600 shrink-0" />
              <span>Answer</span>
            </button>
          )}
          <button
            type="button"
            onClick={onReset}
            title={isActivity ? 'Reset this slide' : 'Reset page'}
            aria-label={isActivity ? 'Reset this slide' : 'Reset page'}
            className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border bg-white/90 hover:bg-white border-slate-200 text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw size={14} className="text-slate-600 shrink-0" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Inline Callout Banner */}
      {showBanner && (
        <div
          className={`rounded-xl border px-4 py-2 text-sm font-medium tabular-nums flex items-center gap-2 ${
            showAnswer
              ? 'bg-blue-50/95 border-blue-200 text-blue-950'
              : 'bg-amber-50/95 border-amber-200 text-amber-950'
          }`}
        >
          {showAnswer ? (
            <Eye size={15} className="text-blue-600 shrink-0" />
          ) : (
            <Lightbulb size={15} className="text-amber-600 shrink-0" />
          )}
          <span className="truncate">
            <strong className="font-semibold mr-1.5">{showAnswer ? 'Answer:' : 'Clue:'}</strong>
            {showAnswer ? answerText : clueText}
          </span>
        </div>
      )}
    </div>
  );
};

export const QuestionHeader: React.FC<{
  children: React.ReactNode;
  isBonus?: boolean;
  className?: string;
}> = ({ children, isBonus = false, className = '' }) => (
  <h2
    className={`shrink-0 text-[22px] font-semibold text-slate-900 leading-snug tracking-tight ${className}`}
  >
    {isBonus && (
      <span className="inline-block mr-2 px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-xs font-semibold align-middle">
        Bonus
      </span>
    )}
    {children}
  </h2>
);

export const StepDots: React.FC<{
  total: number;
  current: number; // 0-indexed
  completed?: boolean[];
  onSelect?: (index: number) => void;
}> = ({ total, current, completed = [], onSelect }) => (
  <div className="shrink-0 flex items-center justify-center gap-2 py-1">
    {Array.from({ length: total }).map((_, idx) => {
      const isActive = idx === current;
      const isDone = Boolean(completed[idx]);
      return (
        <button
          key={idx}
          type="button"
          onClick={() => onSelect?.(idx)}
          aria-label={`Step ${idx + 1} of ${total}`}
          aria-current={isActive ? 'step' : undefined}
          className={`h-3 rounded-full transition-colors cursor-pointer ${
            isActive
              ? 'w-8 bg-blue-600'
              : isDone
              ? 'w-3 bg-emerald-500 hover:bg-emerald-600'
              : 'w-3 bg-slate-300 hover:bg-slate-400'
          }`}
        />
      );
    })}
  </div>
);

export const ActionButton: React.FC<{
  label: string;
  onClick: () => void;
  disabled?: boolean;
}> = ({ label, onClick, disabled = false }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className={`min-h-[44px] pl-5 pr-2 py-1.5 rounded-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 disabled:cursor-not-allowed text-white font-semibold text-[15px] inline-flex items-center gap-3 transition-colors cursor-pointer whitespace-nowrap shrink-0`}
  >
    <span>{label}</span>
    <span className="w-8 h-8 rounded-full bg-white text-blue-600 flex items-center justify-center shrink-0">
      <ArrowRight size={16} strokeWidth={2.5} />
    </span>
  </button>
);

export const PreviousButton: React.FC<{
  onClick: () => void;
  label?: string;
}> = ({ onClick, label = 'Previous' }) => (
  <button
    type="button"
    onClick={onClick}
    className="min-h-[44px] px-4 py-2 rounded-full border border-slate-300/90 bg-white/80 hover:bg-white text-slate-700 font-semibold text-[15px] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
  >
    <ArrowLeft size={15} />
    <span>{label}</span>
  </button>
);

export const BottomActionDock: React.FC<{
  mood?: MascotMood;
  showMascot?: boolean;
  tone?: 'neutral' | 'success' | 'error';
  message: React.ReactNode;
  onPrev?: () => void;
  prevLabel?: string;
  actionLabel: string;
  onAction: () => void;
  actionDisabled?: boolean;
}> = ({
  mood = 'curious',
  showMascot = true,
  tone = 'neutral',
  message,
  onPrev,
  prevLabel = 'Previous',
  actionLabel,
  onAction,
  actionDisabled = false,
}) => (
  <div className="shrink-0 min-h-[48px] px-0.5 py-0.5 flex items-center justify-between gap-4">
    {/* Left: Mini Mascot3D + status icon + concise feedback */}
    <div className="flex items-center gap-2.5 min-w-0 flex-1">
      {showMascot && (
        <div className="shrink-0 -my-1.5">
          <Mascot3D mood={mood} width={44} height={48} />
        </div>
      )}
      {tone === 'success' && (
        <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
      )}
      {tone === 'error' && (
        <AlertCircle size={18} className="text-rose-600 shrink-0" />
      )}
      <div
        className={`text-[15px] font-medium truncate tabular-nums ${
          tone === 'success'
            ? 'text-emerald-800'
            : tone === 'error'
            ? 'text-rose-800'
            : 'text-slate-700'
        }`}
      >
        {message}
      </div>
    </div>

    {/* Right: Optional Previous pill + Single Unified Blue ActionButton */}
    <div className="flex items-center gap-2.5 shrink-0">
      {onPrev && <PreviousButton onClick={onPrev} label={prevLabel} />}
      <ActionButton label={actionLabel} onClick={onAction} disabled={actionDisabled} />
    </div>
  </div>
);

export const OpenIntroCanvas: React.FC<{
  mood?: MascotMood;
  kicker?: string;
  headline: React.ReactNode;
  body: React.ReactNode;
  visual?: React.ReactNode;
  onMascotClick?: () => void;
}> = ({ mood = 'wave', kicker, headline, body, visual, onMascotClick }) => (
  <div className="flex-1 min-h-0 flex items-center justify-center gap-10 px-3">
    <div className="shrink-0 flex items-center justify-center">
      <Mascot3D
        mood={mood}
        width={230}
        height={250}
        onClick={onMascotClick}
      />
    </div>

    <div className="flex-1 max-w-2xl flex flex-col gap-4">
      {kicker && (
        <div className="text-sm font-semibold text-blue-700">{kicker}</div>
      )}
      <h1 className="text-5xl font-bold text-slate-900 tracking-tight leading-tight text-balance">
        {headline}
      </h1>
      <p className="text-lg text-slate-700 leading-relaxed font-normal max-w-xl">
        {body}
      </p>
      {visual && <div className="mt-1">{visual}</div>}
    </div>
  </div>
);

import React, { useEffect, useRef, useState } from 'react';
import {
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAppContext } from '../../context/AppContext';
import { MascotMood } from '../mascot/mascotTypes';
import {
  LessonStage,
  LessonTopBar,
  QuestionHeader,
  StepDots,
  BottomActionDock,
  OpenIntroCanvas,
} from '../lesson/LessonUI';
import { MAP_ART, playMapSound } from './MapSceneShared';

type SpeakerId = 'meera' | 'aarav' | 'manu';

interface DialogueBeat {
  id: number;
  speakerId: SpeakerId;
  name: string;
  accentText: string;
  side: 'left' | 'right';
  text: string;
}

const CRANE_DIALOGUE: DialogueBeat[] = [
  {
    id: 1,
    speakerId: 'meera',
    name: 'Meera',
    accentText: 'text-emerald-700',
    side: 'left',
    text: 'I visited the Bharatpur Bird Sanctuary in Rajasthan and saw an amazing bird called the Siberian Crane!',
  },
  {
    id: 2,
    speakerId: 'aarav',
    name: 'Aarav',
    accentText: 'text-orange-700',
    side: 'right',
    text: 'Wow! Do you know that these birds fly all the way from Siberia, a very cold place, to India?',
  },
  {
    id: 3,
    speakerId: 'meera',
    name: 'Meera',
    accentText: 'text-sky-700',
    side: 'left',
    text: 'I wonder how they find their path.',
  },
  {
    id: 4,
    speakerId: 'manu',
    name: 'Manu',
    accentText: 'text-blue-700',
    side: 'right',
    text: 'Human beings also keep track of directions. One of the ways we figure out directions is by facing the rising Sun. Let’s try!',
  },
];

interface PoemLineSpec {
  text: string;
  start: number;
  end: number;
  accent: string;
  highlightDir: 'None' | 'East' | 'East-West' | 'North-South' | 'Home';
}

const POEM_LINES: PoemLineSpec[] = [
  {
    text: 'Four Little Chicks of a bird set out to fly,',
    start: 0.0,
    end: 0.12,
    accent: 'text-amber-700',
    highlightDir: 'East',
  },
  {
    text: 'Spreading their wings they all flew high.',
    start: 0.12,
    end: 0.24,
    accent: 'text-amber-700',
    highlightDir: 'East',
  },
  {
    text: 'They flew away from East to West,',
    start: 0.24,
    end: 0.44,
    accent: 'text-amber-800',
    highlightDir: 'East-West',
  },
  {
    text: 'flew North to South, without any rest.',
    start: 0.44,
    end: 0.64,
    accent: 'text-blue-700',
    highlightDir: 'North-South',
  },
  {
    text: 'As they flew and explored the land,',
    start: 0.64,
    end: 0.74,
    accent: 'text-emerald-700',
    highlightDir: 'Home',
  },
  {
    text: 'finally, they returned home, hand in hand.',
    start: 0.74,
    end: 0.84,
    accent: 'text-emerald-700',
    highlightDir: 'Home',
  },
  {
    text: 'With their mother, they had so much to share,',
    start: 0.84,
    end: 0.92,
    accent: 'text-rose-700',
    highlightDir: 'Home',
  },
  {
    text: '“Our home is the best, beyond compare!”',
    start: 0.92,
    end: 1.0,
    accent: 'text-rose-700',
    highlightDir: 'Home',
  },
];

interface Vec2 {
  x: number;
  y: number;
}

function quadPoint(p0: Vec2, p1: Vec2, p2: Vec2, u: number): Vec2 {
  const c = Math.max(0, Math.min(1, u));
  const inv = 1 - c;
  return {
    x: inv * inv * p0.x + 2 * inv * c * p1.x + c * c * p2.x,
    y: inv * inv * p0.y + 2 * inv * c * p1.y + c * c * p2.y,
  };
}

/**
 * Continuous 4-part storybook flight path over a 600x360 scenic canvas:
 * Center nest is (300, 188).
 * 0.00..0.24: Set out & fly high from nest -> East (506, 188)
 * 0.24..0.44: Fly East (506, 188) -> West (94, 188)
 * 0.44..0.51: Bank from West (94, 188) -> North (300, 56)
 * 0.51..0.64: Fly North (300, 56) -> South (300, 318)
 * 0.64..0.84: Explore land South (300, 318) -> Home Nest (300, 188)
 * 0.84..1.00: Cozy nest reunion with Mother Bird
 */
function getPoemFlightPoint(progress: number): Vec2 {
  const t = Math.max(0, Math.min(1, progress));
  if (t <= 0.24) {
    return quadPoint({ x: 300, y: 188 }, { x: 405, y: 66 }, { x: 506, y: 188 }, t / 0.24);
  }
  if (t <= 0.44) {
    return quadPoint({ x: 506, y: 188 }, { x: 300, y: 146 }, { x: 94, y: 188 }, (t - 0.24) / 0.2);
  }
  if (t <= 0.51) {
    return quadPoint({ x: 94, y: 188 }, { x: 120, y: 60 }, { x: 300, y: 56 }, (t - 0.44) / 0.07);
  }
  if (t <= 0.64) {
    return quadPoint({ x: 300, y: 56 }, { x: 328, y: 188 }, { x: 300, y: 318 }, (t - 0.51) / 0.13);
  }
  if (t <= 0.84) {
    return quadPoint({ x: 300, y: 318 }, { x: 145, y: 256 }, { x: 300, y: 188 }, (t - 0.64) / 0.2);
  }
  return { x: 300, y: 188 };
}

export const Page1: React.FC = () => {
  const { markCompleted, nextTopic } = useAppContext();

  const [slide, setSlide] = useState(1); // 1: Intro, 2: Finding Directions, 3: Four Little Chicks
  const [visitedSlide2, setVisitedSlide2] = useState(false);
  const [visitedSlide3, setVisitedSlide3] = useState(false);
  const [heroDance, setHeroDance] = useState(false);

  // Slide 2 & Slide 3 proportional stage scaler (identical look on small & big screens)
  const [dialogueIdx, setDialogueIdx] = useState(0);
  const [typedLen, setTypedLen] = useState(0);
  const [failedAssets, setFailedAssets] = useState<Record<string, boolean>>({});
  const stageHostRef = useRef<HTMLDivElement | null>(null);
  const [stageScale, setStageScale] = useState(1);

  // Slide 3: Two-phase poem ("line" line-by-line on top -> "full" entire poem + animation on right)
  const [poemStage, setPoemStage] = useState<'line' | 'full'>('line');
  const [poemLineIdx, setPoemLineIdx] = useState(0);
  const [flightProgress, setFlightProgress] = useState(0);
  const flightProgressRef = useRef(0);
  flightProgressRef.current = flightProgress;
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (slide !== 2 && slide !== 3) return;
    const el = stageHostRef.current;
    if (!el) return;

    const baseW = 1120;
    const baseH = slide === 2 ? 520 : 510;

    const update = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w <= 0 || h <= 0) return;
      const next = Math.max(0.42, Math.min(w / baseW, h / baseH, 1.68));
      setStageScale(next);
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener('resize', update);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [slide, poemStage]);

  const [feedback, setFeedback] = useState<{
    mood: MascotMood;
    tone: 'neutral' | 'success' | 'error';
    text: string;
  }>({
    mood: 'wave',
    tone: 'neutral',
    text: 'Tap Start Activity to meet Meera, Aarav, and Manu!',
  });

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  // Typing animation for Slide 2 active dialogue line
  useEffect(() => {
    if (slide !== 2) return;

    const beat = CRANE_DIALOGUE[dialogueIdx];
    if (prefersReducedMotion) {
      setTypedLen(beat.text.length);
      return;
    }

    setTypedLen(0);
    let count = 0;
    const interval = window.setInterval(() => {
      count += 1;
      setTypedLen(count);
      if (count >= beat.text.length) {
        window.clearInterval(interval);
      }
    }, 22);

    return () => window.clearInterval(interval);
  }, [slide, dialogueIdx, prefersReducedMotion]);

  // Slide 3 Line-by-line segment animation
  useEffect(() => {
    if (slide !== 3 || poemStage !== 'line') return;

    const spec = POEM_LINES[poemLineIdx];
    if (prefersReducedMotion) {
      setFlightProgress(spec.end);
      return;
    }

    let rafId = 0;
    const startVal = spec.start;
    const endVal = spec.end;
    const durationMs = Math.max(950, (endVal - startVal) * 7600);
    const startTime = performance.now();
    setFlightProgress(startVal);

    const step = (now: number) => {
      const frac = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - frac, 2);
      setFlightProgress(startVal + (endVal - startVal) * eased);
      if (frac < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setFlightProgress(endVal);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [slide, poemStage, poemLineIdx, prefersReducedMotion]);

  // Slide 3 Full Poem continuous animation
  useEffect(() => {
    if (slide !== 3 || poemStage !== 'full' || !isPlaying) return;

    if (prefersReducedMotion) {
      setFlightProgress(1);
      setIsPlaying(false);
      return;
    }

    let rafId = 0;
    const totalMs = 10400;
    const startVal = flightProgressRef.current >= 0.99 ? 0 : flightProgressRef.current;
    const remainingMs = Math.max(250, totalMs * (1 - startVal));
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const frac = Math.min(1, elapsed / remainingMs);
      const next = startVal + (1 - startVal) * frac;
      setFlightProgress(next);
      if (frac < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setFlightProgress(1);
        setIsPlaying(false);
        playMapSound('match');
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [slide, poemStage, isPlaying, prefersReducedMotion]);

  const completedSlides: number[] = [];
  if (slide > 1) completedSlides.push(1);
  if (visitedSlide2 && slide !== 2) completedSlides.push(2);
  if (visitedSlide3 && slide !== 3) completedSlides.push(3);

  useEffect(() => {
    if (visitedSlide2 && visitedSlide3) {
      markCompleted('page-1');
    }
  }, [visitedSlide2, visitedSlide3, markCompleted]);

  const selectDialogueBeat = (idx: number) => {
    const clamped = Math.max(0, Math.min(CRANE_DIALOGUE.length - 1, idx));
    setDialogueIdx(clamped);
    playMapSound('click', clamped);
    const beat = CRANE_DIALOGUE[clamped];
    setFeedback({
      mood: clamped === CRANE_DIALOGUE.length - 1 ? 'dance' : 'happy',
      tone: clamped === CRANE_DIALOGUE.length - 1 ? 'success' : 'neutral',
      text:
        clamped === CRANE_DIALOGUE.length - 1
          ? `${beat.name} points toward the rising Sun! Click Next Slide to continue.`
          : `${beat.name} is speaking — click Next to continue the conversation.`,
    });
  };

  const handleCharacterClick = (speaker: SpeakerId) => {
    if (speaker === 'meera') {
      selectDialogueBeat(dialogueIdx === 0 ? 2 : 0);
    } else if (speaker === 'aarav') {
      selectDialogueBeat(1);
    } else {
      selectDialogueBeat(3);
    }
  };

  const selectPoemLine = (idx: number) => {
    const clamped = Math.max(0, Math.min(POEM_LINES.length - 1, idx));
    setPoemStage('line');
    setIsPlaying(false);
    setPoemLineIdx(clamped);
    playMapSound('hop', clamped);
    setFeedback({
      mood: clamped === POEM_LINES.length - 1 ? 'dance' : 'happy',
      tone: clamped === POEM_LINES.length - 1 ? 'success' : 'neutral',
      text:
        clamped === POEM_LINES.length - 1
          ? 'Click Full Poem to see the entire poem and flight together!'
          : `Line ${clamped + 1} of ${POEM_LINES.length} — click Next to read the next line.`,
    });
  };

  const openFullPoem = () => {
    setPoemStage('full');
    setFlightProgress(0);
    setIsPlaying(true);
    playMapSound('match');
    setFeedback({
      mood: 'dance',
      tone: 'success',
      text: 'Read the full poem as the four little chicks fly in all four directions!',
    });
  };

  const goToSlide = (target: number) => {
    setSlide(target);
    playMapSound('click');
    if (target === 1) {
      setIsPlaying(false);
      setFeedback({
        mood: 'wave',
        tone: 'neutral',
        text: 'Tap Start Activity to meet Meera, Aarav, and Manu!',
      });
    } else if (target === 2) {
      setVisitedSlide2(true);
      setIsPlaying(false);
      setDialogueIdx(0);
      setFeedback({
        mood: 'happy',
        tone: 'neutral',
        text: 'Meera is speaking — click Next to continue the conversation.',
      });
    } else {
      setVisitedSlide2(true);
      setVisitedSlide3(true);
      setPoemStage('line');
      setPoemLineIdx(0);
      setIsPlaying(false);
      setFeedback({
        mood: 'happy',
        tone: 'neutral',
        text: 'Read the poem line by line — click Next to follow the chicks’ flight!',
      });
    }
  };

  const handleReset = () => {
    if (slide === 1) {
      setVisitedSlide2(false);
      setVisitedSlide3(false);
      setDialogueIdx(0);
      setPoemStage('line');
      setPoemLineIdx(0);
      setFlightProgress(0);
      setIsPlaying(false);
      setFeedback({
        mood: 'wave',
        tone: 'neutral',
        text: 'Page reset! Ready to explore Chapter 14: Maps And Locations.',
      });
    } else if (slide === 2) {
      setDialogueIdx(0);
      setTypedLen(0);
      playMapSound('hop');
      setFeedback({
        mood: 'happy',
        tone: 'neutral',
        text: 'Meera is speaking — click Next to continue the conversation.',
      });
    } else if (poemStage === 'line') {
      setPoemLineIdx(0);
      playMapSound('hop');
      setFeedback({
        mood: 'happy',
        tone: 'neutral',
        text: 'Back to Line 1 — click Next to watch the chicks fly!',
      });
    } else {
      setFlightProgress(0);
      setIsPlaying(true);
      playMapSound('hop');
      setFeedback({
        mood: 'happy',
        tone: 'neutral',
        text: 'Replaying the four little chicks’ flight!',
      });
    }
  };

  const dockAction =
    slide === 1
      ? { label: 'Start Activity', onClick: () => goToSlide(2) }
      : slide === 2
      ? dialogueIdx < CRANE_DIALOGUE.length - 1
        ? { label: 'Next', onClick: () => selectDialogueBeat(dialogueIdx + 1) }
        : { label: 'Next Slide', onClick: () => goToSlide(3) }
      : poemStage === 'line'
      ? poemLineIdx < POEM_LINES.length - 1
        ? { label: 'Next', onClick: () => selectPoemLine(poemLineIdx + 1) }
        : { label: 'Full Poem', onClick: openFullPoem }
      : { label: 'Next Page', onClick: nextTopic };

  const dockPrev =
    slide === 2
      ? dialogueIdx > 0
        ? () => selectDialogueBeat(dialogueIdx - 1)
        : () => goToSlide(1)
      : slide === 3
      ? poemStage === 'full'
        ? () => selectPoemLine(POEM_LINES.length - 1)
        : poemLineIdx > 0
        ? () => selectPoemLine(poemLineIdx - 1)
        : () => goToSlide(2)
      : undefined;

  const activeFullLine = Math.max(
    0,
    POEM_LINES.findIndex((l, i) =>
      i === POEM_LINES.length - 1 ? flightProgress >= l.start : flightProgress < l.end
    )
  );

  return (
    <LessonStage>
      <LessonTopBar
        sectionLabel="Chapter 14"
        partLabel="Intro"
        subtitle="Maps And Locations"
        totalSlides={3}
        currentSlide={slide}
        completedSlides={completedSlides}
        onSelectSlide={goToSlide}
        onReset={handleReset}
      />

      {slide === 1 && (
        <OpenIntroCanvas
          mood={heroDance ? 'dance' : 'wave'}
          onMascotClick={() => {
            setHeroDance(true);
            playMapSound('hop');
            window.setTimeout(() => setHeroDance(false), 1200);
          }}
          kicker="NCERT Class 5 · Book p. 171"
          headline={
            <>
              Let&apos;s explore <span className="text-blue-600">Maps And Locations</span>
            </>
          }
          body="Discover how Siberian Cranes find their path from frozen Siberia to Bharatpur Bird Sanctuary in Rajasthan, read street maps, ride the Delhi Metro, and locate animals on a zoo grid."
          visual={
            <div className="flex items-center gap-4 pt-1">
              <div className="w-48 h-28 rounded-2xl overflow-hidden border border-slate-200 bg-sky-100 shrink-0">
                <img
                  src={MAP_ART.bharatpurCranes}
                  alt="Siberian cranes flying over Bharatpur Bird Sanctuary"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="w-48 h-28 rounded-2xl overflow-hidden border border-slate-200 bg-amber-100 shrink-0">
                <img
                  src={MAP_ART.delhiZooBus}
                  alt="School bus heading to the zoo"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          }
        />
      )}

      {slide === 2 && (() => {
        const activeBeat = CRANE_DIALOGUE[dialogueIdx];
        const isTyping = typedLen < activeBeat.text.length;
        const visibleText = activeBeat.text.slice(0, typedLen);

        const charMeta: Record<
          SpeakerId,
          { name: string; src: string; alt: string; accent: string; fallbackBg: string }
        > = {
          meera: {
            name: 'Meera',
            src: MAP_ART.girlExplorer,
            alt: '3D cartoon character Meera speaking',
            accent: 'text-emerald-700',
            fallbackBg: 'from-emerald-100 to-teal-200 text-emerald-900',
          },
          aarav: {
            name: 'Aarav',
            src: MAP_ART.boyCurious,
            alt: '3D cartoon character Aarav speaking',
            accent: 'text-orange-700',
            fallbackBg: 'from-orange-100 to-amber-200 text-orange-900',
          },
          manu: {
            name: 'Manu',
            src: MAP_ART.manuGuide,
            alt: '3D cartoon character Manu speaking and pointing toward the Sun',
            accent: 'text-blue-700',
            fallbackBg: 'from-sky-100 to-blue-200 text-sky-900',
          },
        };

        const activeChar = charMeta[activeBeat.speakerId];
        const listeners = (['meera', 'aarav', 'manu'] as SpeakerId[]).filter(
          (id) => id !== activeBeat.speakerId
        );
        const isLeftSpeaker = activeBeat.side === 'left';

        const speakerSpotlight = (
          <div
            className={`col-span-7 flex flex-col justify-end h-full min-h-0 ${
              isLeftSpeaker ? 'items-start pl-6' : 'items-end pr-6'
            }`}
          >
            {/* Speech bubble directly connected above the speaking character */}
            <motion.div
              key={activeBeat.id}
              initial={{ opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              onClick={() => {
                if (isTyping) setTypedLen(activeBeat.text.length);
              }}
              className={`relative w-[560px] max-w-full rounded-3xl bg-white/95 border border-slate-200/90 px-7 py-5 shadow-[0_14px_34px_rgba(15,23,42,0.08)] mb-4 ${
                isTyping ? 'cursor-pointer' : ''
              }`}
            >
              <div className={`text-sm font-bold mb-1 ${activeBeat.accentText}`}>
                {activeBeat.name}
              </div>
              <p className="text-[22px] font-semibold text-slate-900 leading-snug m-0 min-h-[3.4rem]">
                {visibleText}
                {isTyping && (
                  <motion.span
                    aria-hidden="true"
                    animate={prefersReducedMotion ? undefined : { opacity: [1, 0, 1] }}
                    transition={
                      prefersReducedMotion
                        ? undefined
                        : { repeat: Infinity, duration: 0.9, ease: 'linear' }
                    }
                    className="inline-block w-0.5 h-5 bg-blue-600 ml-1 align-middle"
                  />
                )}
              </p>

              {/* Speech pointer tail pointing straight down to the speaking character */}
              <div
                aria-hidden="true"
                className={`absolute -bottom-2.5 w-5 h-5 bg-white border-r border-b border-slate-200/90 rotate-45 ${
                  isLeftSpeaker ? 'left-28' : 'right-28'
                }`}
              />
            </motion.div>

            {/* Large hero cutout of the active speaker */}
            <motion.div
              key={`hero-${activeBeat.speakerId}`}
              initial={{ opacity: 0.6, scale: 0.94, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className={`relative flex flex-col items-center ${
                isLeftSpeaker ? 'ml-14' : 'mr-14'
              }`}
            >
              <motion.div
                animate={prefersReducedMotion ? undefined : { y: [0, -4, 0] }}
                transition={
                  prefersReducedMotion
                    ? undefined
                    : { repeat: Infinity, duration: 2.2, ease: 'easeInOut' }
                }
              >
                {!failedAssets[activeBeat.speakerId] ? (
                  <img
                    src={activeChar.src}
                    alt={activeChar.alt}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedAssets((p) => ({ ...p, [activeBeat.speakerId]: true }))
                    }
                    className="h-[310px] w-auto object-contain select-none drop-shadow-[0_22px_28px_rgba(15,23,42,0.16)]"
                  />
                ) : (
                  <div
                    className={`w-44 h-64 rounded-3xl bg-gradient-to-b ${activeChar.fallbackBg} flex items-center justify-center font-bold text-lg`}
                  >
                    {activeChar.name}
                  </div>
                )}
              </motion.div>
              <div
                aria-hidden="true"
                className="-mt-1.5 w-36 h-3 rounded-full bg-slate-900/12 blur-[4px]"
              />
            </motion.div>
          </div>
        );

        const listeningCast = (
          <div className="col-span-5 flex flex-col items-center justify-end gap-5 h-full min-h-0 pb-2">
            {/* Open floating story subject (Crane for lines 1-3, Sun for Manu's line 4) */}
            <AnimatePresence mode="wait">
              {dialogueIdx < 3 ? (
                <motion.div
                  key="story-crane"
                  initial={{ opacity: 0, y: 6 }}
                  animate={
                    prefersReducedMotion
                      ? { opacity: 1, y: 0 }
                      : { opacity: 1, y: [0, -8, 0] }
                  }
                  exit={{ opacity: 0, y: -6 }}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0.2 }
                      : {
                          opacity: { duration: 0.2 },
                          y: { repeat: Infinity, duration: 3.4, ease: 'easeInOut' },
                        }
                  }
                  className="flex flex-col items-center select-none pointer-events-none"
                >
                  {!failedAssets.crane && (
                    <img
                      src={MAP_ART.siberianCrane}
                      alt="3D Siberian Crane in flight"
                      referrerPolicy="no-referrer"
                      onError={() => setFailedAssets((p) => ({ ...p, crane: true }))}
                      className="w-44 h-auto object-contain drop-shadow-[0_14px_20px_rgba(15,23,42,0.14)]"
                    />
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key="story-sun"
                  initial={{ opacity: 0, scale: 0.9, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: -6 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className="flex flex-col items-center gap-1 select-none pointer-events-none"
                >
                  <svg
                    viewBox="0 0 220 190"
                    className="w-48 h-40 overflow-visible drop-shadow-[0_12px_24px_rgba(245,158,11,0.22)]"
                    aria-label="Glowing rising Sun in the East"
                  >
                    <defs>
                      <radialGradient id="slide2SunHalo" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="#FDE047" stopOpacity="0.68" />
                        <stop offset="52%" stopColor="#FBBF24" stopOpacity="0.24" />
                        <stop offset="100%" stopColor="#FBBF24" stopOpacity="0" />
                      </radialGradient>
                      <radialGradient id="slide2SunOrb" cx="38%" cy="34%" r="68%">
                        <stop offset="0%" stopColor="#FEF9C3" />
                        <stop offset="32%" stopColor="#FDE047" />
                        <stop offset="74%" stopColor="#F59E0B" />
                        <stop offset="100%" stopColor="#EA580C" />
                      </radialGradient>
                      <linearGradient id="slide2SunRay" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#FDE047" stopOpacity="0.15" />
                        <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.9" />
                      </linearGradient>
                    </defs>

                    {/* Soft ambient morning glow */}
                    <circle cx="110" cy="94" r="88" fill="url(#slide2SunHalo)" />

                    {/* Gently rotating golden sunbeams */}
                    <motion.g
                      style={{ transformOrigin: '110px 94px' }}
                      animate={prefersReducedMotion ? undefined : { rotate: 360 }}
                      transition={
                        prefersReducedMotion
                          ? undefined
                          : { repeat: Infinity, duration: 28, ease: 'linear' }
                      }
                    >
                      {Array.from({ length: 12 }).map((_, idx) => (
                        <polygon
                          key={idx}
                          points="105,14 115,14 111.5,32 108.5,32"
                          fill="url(#slide2SunRay)"
                          transform={`rotate(${idx * 30} 110 94)`}
                        />
                      ))}
                    </motion.g>

                    {/* Warm 3D-shaded rising sun orb */}
                    <circle cx="110" cy="94" r="46" fill="url(#slide2SunOrb)" />
                    <ellipse
                      cx="95"
                      cy="76"
                      rx="14"
                      ry="9"
                      transform="rotate(-25 95 76)"
                      fill="#FFFFFF"
                      fillOpacity="0.34"
                    />

                    {/* Soft morning horizon clouds */}
                    <g fill="#FFFFFF" fillOpacity="0.92">
                      <ellipse cx="70" cy="134" rx="28" ry="12" />
                      <ellipse cx="88" cy="128" rx="18" ry="11" />
                      <ellipse cx="52" cy="135" rx="16" ry="9" />

                      <ellipse cx="152" cy="136" rx="26" ry="11" />
                      <ellipse cx="136" cy="130" rx="16" ry="10" />
                      <ellipse cx="168" cy="138" rx="14" ry="8.5" />
                    </g>
                  </svg>
                  <span className="-mt-2 text-base font-bold text-amber-800">
                    Rising Sun · East
                  </span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Smaller clickable listening friends */}
            <div className="flex items-end justify-center gap-10">
              {listeners.map((lid) => {
                const lChar = charMeta[lid];
                return (
                  <button
                    key={lid}
                    type="button"
                    onClick={() => handleCharacterClick(lid)}
                    aria-label={`Hear ${lChar.name}`}
                    className="group flex flex-col items-center bg-transparent border-0 p-0 cursor-pointer opacity-75 hover:opacity-100 transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-2xl"
                  >
                    {!failedAssets[lid] ? (
                      <img
                        src={lChar.src}
                        alt={lChar.name}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedAssets((p) => ({ ...p, [lid]: true }))
                        }
                        className="h-[185px] w-auto object-contain select-none drop-shadow-[0_10px_14px_rgba(15,23,42,0.12)] group-hover:scale-105 transition-transform duration-150"
                      />
                    ) : (
                      <div
                        className={`w-24 h-36 rounded-2xl bg-gradient-to-b ${lChar.fallbackBg} flex items-center justify-center font-bold text-sm`}
                      >
                        {lChar.name}
                      </div>
                    )}
                    <div
                      aria-hidden="true"
                      className="-mt-1 w-20 h-2.5 rounded-full bg-slate-900/10 blur-[3px]"
                    />
                    <span className="mt-1 text-sm font-semibold text-slate-600 group-hover:text-slate-900">
                      {lChar.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );

        return (
          <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
            <div className="shrink-0 flex items-center justify-between gap-4">
              <QuestionHeader>Finding Directions</QuestionHeader>
            </div>

            {/* Proportionally Scaled Open Talking Stage (identical look on small & big screens) */}
            <div
              ref={stageHostRef}
              className="flex-1 min-h-0 w-full flex items-center justify-center overflow-hidden"
            >
              <div
                style={{
                  width: 1120 * stageScale,
                  height: 520 * stageScale,
                }}
                className="relative shrink-0"
              >
                <div
                  style={{
                    width: 1120,
                    height: 520,
                    transform: `scale(${stageScale})`,
                    transformOrigin: 'top left',
                  }}
                  className="absolute top-0 left-0 grid grid-cols-12 gap-4 items-end"
                >
                  {isLeftSpeaker ? (
                    <>
                      {speakerSpotlight}
                      {listeningCast}
                    </>
                  ) : (
                    <>
                      {listeningCast}
                      {speakerSpotlight}
                    </>
                  )}
                </div>
              </div>
            </div>

            <StepDots
              total={CRANE_DIALOGUE.length}
              current={dialogueIdx}
              completed={CRANE_DIALOGUE.map((_, idx) => idx < dialogueIdx)}
              onSelect={selectDialogueBeat}
            />
          </div>
        );
      })()}

      {slide === 3 && (() => {
        const curLineSpec =
          poemStage === 'line'
            ? POEM_LINES[poemLineIdx]
            : POEM_LINES[activeFullLine] ?? POEM_LINES[0];

        const highlightEW = curLineSpec.highlightDir === 'East-West' || curLineSpec.highlightDir === 'East';
        const highlightNS = curLineSpec.highlightDir === 'North-South';
        const isReunited = flightProgress >= 0.835;
        const reunionWave = isReunited
          ? Math.sin(((flightProgress - 0.835) / 0.165) * Math.PI * 5)
          : 0;
        const chickBodies = ['#FACC15', '#FDE047', '#FBBF24', '#FDBA74'];
        const chickHeads = ['#FEF08A', '#FEF9C3', '#FDE68A', '#FED7AA'];

        const renderFlightScene = () => (
          <svg
            viewBox="0 0 600 360"
            preserveAspectRatio="xMidYMid meet"
            className="w-full h-full block select-none"
            aria-label="Storybook illustration showing the four little chicks flying East to West, North to South, and returning home to their nest"
          >
            <defs>
              <linearGradient id="chickSkyGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#D8F0FE" />
                <stop offset="56%" stopColor="#FEF9E7" />
                <stop offset="100%" stopColor="#DCFCE7" />
              </linearGradient>
              <radialGradient id="chickSunGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FDE047" stopOpacity="0.95" />
                <stop offset="55%" stopColor="#FBBF24" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#FBBF24" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="chickHillBack" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#BBF7D0" />
                <stop offset="100%" stopColor="#86EFAC" />
              </linearGradient>
              <linearGradient id="chickHillFront" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#86EFAC" />
                <stop offset="100%" stopColor="#4ADE80" />
              </linearGradient>
            </defs>

            {/* Scenic morning sky */}
            <rect x="0" y="0" width="600" height="360" fill="url(#chickSkyGrad)" />

            {/* Soft morning Sun + gentle rays in the East */}
            <g transform="translate(534, 76)">
              <circle cx="0" cy="0" r="60" fill="url(#chickSunGlow)" />
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                <line
                  key={deg}
                  x1="0"
                  y1="-28"
                  x2="0"
                  y2="-36"
                  stroke="#FBBF24"
                  strokeOpacity="0.65"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  transform={`rotate(${deg + flightProgress * 28})`}
                />
              ))}
              <circle cx="0" cy="0" r="21" fill="#FDE047" stroke="#F59E0B" strokeOpacity="0.35" strokeWidth="1.5" />
            </g>

            {/* Soft drifting clouds */}
            <g
              fill="#FFFFFF"
              fillOpacity="0.86"
              transform={`translate(${(flightProgress * 18 - 6).toFixed(1)}, 0)`}
            >
              <ellipse cx="106" cy="56" rx="34" ry="13" />
              <ellipse cx="126" cy="48" rx="22" ry="12" />
              <ellipse cx="90" cy="54" rx="18" ry="10" />

              <ellipse cx="438" cy="48" rx="28" ry="11" />
              <ellipse cx="456" cy="42" rx="18" ry="10" />
            </g>

            {/* Rolling green hills & wildflowers */}
            <path
              d="M 0 282 Q 140 232 300 268 T 600 256 L 600 360 L 0 360 Z"
              fill="url(#chickHillBack)"
              fillOpacity="0.68"
            />
            <path
              d="M 0 310 Q 190 272 370 302 T 600 288 L 600 360 L 0 360 Z"
              fill="url(#chickHillFront)"
              fillOpacity="0.58"
            />

            {/* Small scenic trees & blossom dots */}
            <g transform="translate(82, 274)">
              <rect x="-3" y="4" width="6" height="16" rx="2" fill="#92400E" />
              <circle cx="0" cy="-2" r="14" fill="#22C55E" />
              <circle cx="-8" cy="2" r="9" fill="#16A34A" />
              <circle cx="8" cy="3" r="9" fill="#4ADE80" />
            </g>
            <g transform="translate(510, 266)">
              <rect x="-3" y="4" width="6" height="16" rx="2" fill="#92400E" />
              <circle cx="0" cy="-2" r="13" fill="#22C55E" />
              <circle cx="-7" cy="3" r="8" fill="#16A34A" />
            </g>
            <g fillOpacity="0.85">
              <circle cx="146" cy="316" r="2.6" fill="#FB7185" />
              <circle cx="164" cy="322" r="2.2" fill="#FACC15" />
              <circle cx="436" cy="318" r="2.6" fill="#F472B6" />
              <circle cx="456" cy="312" r="2.2" fill="#FBBF24" />
            </g>

            {/* Clean dashed cardinal cross */}
            <g stroke="#94A3B8" strokeOpacity="0.42" strokeWidth="1.5" strokeDasharray="5 5">
              <line x1="300" y1="42" x2="300" y2="332" />
              <line x1="78" y1="188" x2="522" y2="188" />
            </g>

            {/* Cardinal direction badges */}
            <g fontSize="14.5" fontWeight="700" textAnchor="middle">
              <rect
                x="266"
                y="9"
                width="68"
                height="24"
                rx="12"
                fill={highlightNS ? '#DBEAFE' : '#FFFFFF'}
                fillOpacity={highlightNS ? 0.95 : 0.72}
              />
              <text x="300" y="26" fill={highlightNS ? '#1D4ED8' : '#475569'}>
                North
              </text>

              <rect
                x="266"
                y="330"
                width="68"
                height="24"
                rx="12"
                fill={highlightNS ? '#DBEAFE' : '#FFFFFF'}
                fillOpacity={highlightNS ? 0.95 : 0.72}
              />
              <text x="300" y="347" fill={highlightNS ? '#1D4ED8' : '#475569'}>
                South
              </text>

              <rect
                x="12"
                y="176"
                width="64"
                height="24"
                rx="12"
                fill={highlightEW ? '#FEF3C7' : '#FFFFFF'}
                fillOpacity={highlightEW ? 0.95 : 0.72}
              />
              <text x="44" y="193" fill={highlightEW ? '#B45309' : '#475569'}>
                West
              </text>

              <rect
                x="524"
                y="176"
                width="64"
                height="24"
                rx="12"
                fill={highlightEW ? '#FEF3C7' : '#FFFFFF'}
                fillOpacity={highlightEW ? 0.95 : 0.72}
              />
              <text x="556" y="193" fill={highlightEW ? '#B45309' : '#475569'}>
                East
              </text>
            </g>

            {/* Progressive glowing flight trails */}
            {flightProgress > 0.01 && (
              <path
                d="M 300 188 Q 405 66 506 188"
                fill="none"
                stroke="#F59E0B"
                strokeOpacity="0.46"
                strokeWidth="3.5"
                strokeDasharray="6 5"
                strokeLinecap="round"
                pathLength={100}
                strokeDashoffset={100 - Math.min(1, flightProgress / 0.24) * 100}
              />
            )}
            {flightProgress > 0.24 && (
              <g>
                <path
                  d="M 506 188 Q 300 146 94 188"
                  fill="none"
                  stroke="#FBBF24"
                  strokeOpacity="0.3"
                  strokeWidth="9"
                  strokeLinecap="round"
                  pathLength={100}
                  strokeDashoffset={100 - Math.min(1, (flightProgress - 0.24) / 0.2) * 100}
                />
                <path
                  d="M 506 188 Q 300 146 94 188"
                  fill="none"
                  stroke="#D97706"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  pathLength={100}
                  strokeDashoffset={100 - Math.min(1, (flightProgress - 0.24) / 0.2) * 100}
                />
              </g>
            )}
            {flightProgress > 0.51 && (
              <g>
                <path
                  d="M 300 56 Q 328 188 300 318"
                  fill="none"
                  stroke="#60A5FA"
                  strokeOpacity="0.3"
                  strokeWidth="9"
                  strokeLinecap="round"
                  pathLength={100}
                  strokeDashoffset={100 - Math.min(1, (flightProgress - 0.51) / 0.13) * 100}
                />
                <path
                  d="M 300 56 Q 328 188 300 318"
                  fill="none"
                  stroke="#2563EB"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  pathLength={100}
                  strokeDashoffset={100 - Math.min(1, (flightProgress - 0.51) / 0.13) * 100}
                />
              </g>
            )}
            {flightProgress > 0.64 && (
              <g>
                <path
                  d="M 300 318 Q 145 256 300 188"
                  fill="none"
                  stroke="#34D399"
                  strokeOpacity="0.3"
                  strokeWidth="9"
                  strokeLinecap="round"
                  pathLength={100}
                  strokeDashoffset={100 - Math.min(1, (flightProgress - 0.64) / 0.2) * 100}
                />
                <path
                  d="M 300 318 Q 145 256 300 188"
                  fill="none"
                  stroke="#059669"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  pathLength={100}
                  strokeDashoffset={100 - Math.min(1, (flightProgress - 0.64) / 0.2) * 100}
                />
              </g>
            )}

            {/* Center Branch, Woven Home Nest & Mother Bird */}
            <g transform="translate(300, 188)">
              <path
                d="M -42 14 Q 0 9 46 15"
                fill="none"
                stroke="#78350F"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <ellipse cx="-35" cy="8" rx="6.5" ry="3" fill="#4ADE80" transform="rotate(-24 -35 8)" />
              <ellipse cx="38" cy="9" rx="6.5" ry="3" fill="#22C55E" transform="rotate(20 38 9)" />
              <ellipse cx="0" cy="6" rx="30" ry="12.5" fill="#B45309" stroke="#78350F" strokeWidth="1.5" />
              <ellipse cx="0" cy="3" rx="23" ry="8.5" fill="#FEF3C7" />
              {/* Mother bird */}
              <g transform={`translate(0, ${isReunited ? (-1.5 * Math.abs(reunionWave)).toFixed(2) : 0})`}>
                <ellipse cx="0" cy="-3" rx="9.5" ry="11" fill="#F59E0B" stroke="#92400E" strokeWidth="1.2" />
                <circle cx="-2" cy="-12.5" r="5.6" fill="#FBBF24" stroke="#92400E" strokeWidth="1.1" />
                <circle cx="-3.8" cy="-13.5" r="1.1" fill="#0F172A" />
                <polygon points="-7,-13 -12.5,-11.5 -7,-10" fill="#EA580C" />
              </g>
              <text x="0" y="32" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#166534">
                Home
              </text>

              {/* Warm reunion hearts & chirping sparkles when chicks return home */}
              {isReunited && (
                <g transform={`translate(0, ${(-33 - Math.abs(reunionWave) * 4).toFixed(2)})`}>
                  <path
                    d="M 0 6 C -6 0 -10 -5 -6 -9 C -3 -11 0 -8 0 -6 C 0 -8 3 -11 6 -9 C 10 -5 6 0 0 6 Z"
                    fill="#F43F5E"
                    fillOpacity="0.92"
                  />
                  <path
                    d="M -20 -4 C -23 -7 -25 -10 -23 -12 C -21.5 -13 -20 -11.5 -20 -10.5 C -20 -11.5 -18.5 -13 -17 -12 C -15 -10 -17 -7 -20 -4 Z"
                    fill="#FB7185"
                    fillOpacity="0.85"
                  />
                  <circle cx="19" cy="-6" r="2.6" fill="#F59E0B" />
                  <circle cx="-13" cy="3" r="2" fill="#3B82F6" />
                  <circle cx="15" cy="4" r="2" fill="#10B981" />
                </g>
              )}
            </g>

            {/* Four stylized flying chicks */}
            {(() => {
              const dt = 0.008;
              const pCenter = getPoemFlightPoint(flightProgress);
              const pPrev = getPoemFlightPoint(Math.max(0, flightProgress - dt));
              const pNext = getPoemFlightPoint(Math.min(1, flightProgress + dt));
              const dx = pNext.x - pPrev.x;
              const dy = pNext.y - pPrev.y;
              const dist = Math.hypot(dx, dy) || 1;
              const ux = dx / dist;
              const uy = dy / dist;
              const nx = -uy;
              const ny = ux;
              const headingDeg = (Math.atan2(dy, dx) * 180) / Math.PI - 90;
              const settled = flightProgress >= 0.835;
              const blend = settled ? Math.min(1, (flightProgress - 0.835) / 0.05) : 0;

              const specs = [
                { lat: -22, back: 10, hx: 274, hy: 190, phase: 0 },
                { lat: -8, back: 0, hx: 287, hy: 194, phase: 1.3 },
                { lat: 8, back: 0, hx: 313, hy: 194, phase: 2.5 },
                { lat: 22, back: 10, hx: 326, hy: 190, phase: 0.7 },
              ];

              return specs.map((sp, i) => {
                const env = Math.sin(flightProgress * Math.PI) * 0.55 + 0.45;
                const fx = pCenter.x + nx * sp.lat * env - ux * sp.back * env;
                const fy = pCenter.y + ny * sp.lat * env - uy * sp.back * env;
                const nestHop = settled
                  ? -Math.abs(Math.sin(flightProgress * Math.PI * 16 + sp.phase)) * 3.5
                  : 0;
                const cx = fx * (1 - blend) + sp.hx * blend;
                const cy = fy * (1 - blend) + (sp.hy + nestHop) * blend;
                const rot = settled ? 0 : headingDeg;
                const wing = settled
                  ? 0.72 + 0.16 * Math.sin(flightProgress * Math.PI * 18 + sp.phase)
                  : 0.6 + 0.4 * Math.sin(flightProgress * Math.PI * 26 + sp.phase);

                return (
                  <g key={i} transform={`translate(${cx}, ${cy}) rotate(${rot})`}>
                    <g transform={`scale(${wing}, 1)`}>
                      <path
                        d="M -2 2 C -10 5 -17 0 -20 -6 C -12 -6 -5 -2 -2 -1 Z"
                        fill="#FEF9C3"
                        stroke="#CA8A04"
                        strokeWidth="1"
                      />
                      <path
                        d="M 2 2 C 10 5 17 0 20 -6 C 12 -6 5 -2 2 -1 Z"
                        fill="#FEF9C3"
                        stroke="#CA8A04"
                        strokeWidth="1"
                      />
                    </g>
                    <ellipse
                      cx="0"
                      cy="0"
                      rx="5.4"
                      ry="7.2"
                      fill={chickBodies[i]}
                      stroke="#A16207"
                      strokeWidth="1"
                    />
                    <circle
                      cx="0"
                      cy="6.5"
                      r="4.2"
                      fill={chickHeads[i]}
                      stroke="#A16207"
                      strokeWidth="1"
                    />
                    <circle cx="-1.5" cy="7.3" r="0.85" fill="#0F172A" />
                    <circle cx="1.5" cy="7.3" r="0.85" fill="#0F172A" />
                    <circle cx="-2.4" cy="8.2" r="0.85" fill="#FDA4AF" />
                    <circle cx="2.4" cy="8.2" r="0.85" fill="#FDA4AF" />
                    <polygon points="-1.4,9.9 1.4,9.9 0,13.7" fill="#F97316" />
                  </g>
                );
              });
            })()}
          </svg>
        );

        return (
          <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
            <div className="shrink-0 flex items-center justify-between gap-4">
              <QuestionHeader>Four Little Chicks</QuestionHeader>

              <div className="flex items-center gap-1 p-1 bg-slate-100/90 rounded-xl border border-slate-200/70 shrink-0">
                <button
                  type="button"
                  onClick={() => selectPoemLine(poemLineIdx)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    poemStage === 'line'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Line by Line
                </button>
                <button
                  type="button"
                  onClick={openFullPoem}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    poemStage === 'full'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Entire Poem
                </button>
              </div>
            </div>

            {/* Proportionally scaled Slide 3 stage so Line-by-Line and Entire Poem stay balanced on small & big screens */}
            <div
              ref={stageHostRef}
              className="flex-1 min-h-0 w-full flex items-center justify-center overflow-hidden"
            >
              <div
                style={{
                  width: 1120 * stageScale,
                  height: 510 * stageScale,
                }}
                className="relative shrink-0"
              >
                <div
                  style={{
                    width: 1120,
                    height: 510,
                    transform: `scale(${stageScale})`,
                    transformOrigin: 'top left',
                  }}
                  className="absolute top-0 left-0 flex flex-col"
                >
                  {poemStage === 'line' ? (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-5 px-4">
                      {/* Top: Large Active Poem Line */}
                      <div className="shrink-0 h-[56px] flex items-center justify-center">
                        <AnimatePresence mode="wait">
                          <motion.p
                            key={poemLineIdx}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                            className="text-[30px] font-bold text-slate-900 text-center text-balance leading-snug m-0"
                          >
                            <span className={curLineSpec.accent}>{curLineSpec.text}</span>
                          </motion.p>
                        </AnimatePresence>
                      </div>

                      {/* Center: Crisp 600x360 Scenic Flight Animation */}
                      <div className="w-[690px] h-[414px] rounded-3xl overflow-hidden border border-sky-200/80 shadow-xs shrink-0">
                        {renderFlightScene()}
                      </div>
                    </div>
                  ) : (
                    <div className="w-full h-full grid grid-cols-12 gap-8 items-center px-4">
                      {/* Left: Entire Poem (clickable lines, synced with flight) */}
                      <div className="col-span-6 flex items-center justify-center">
                        <div className="w-full max-w-[500px] rounded-3xl bg-white/88 border border-indigo-200/80 px-7 py-6 shadow-xs flex flex-col gap-3.5">
                          <h3 className="text-[22px] font-bold text-slate-900 text-center m-0">
                            Four Little Chicks
                          </h3>

                          <div className="space-y-1.5 text-center text-[17px] leading-relaxed">
                            {POEM_LINES.map((line, idx) => {
                              const isActive = activeFullLine === idx;
                              return (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => {
                                    setFlightProgress(line.start);
                                    setIsPlaying(true);
                                    playMapSound('hop', idx);
                                  }}
                                  className={`block w-full rounded-xl px-3.5 py-1.5 transition-colors cursor-pointer text-center ${
                                    isActive
                                      ? `bg-sky-50/95 font-bold ${line.accent}`
                                      : 'text-slate-700 hover:bg-slate-50 font-medium'
                                  }`}
                                >
                                  {line.text}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      {/* Right: Updated Pretty Animation + Play/Pause */}
                      <div className="col-span-6 flex flex-col items-center justify-center gap-4">
                        <div className="w-[510px] h-[306px] rounded-3xl border border-sky-200/80 overflow-hidden shadow-xs shrink-0">
                          {renderFlightScene()}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            if (isPlaying) {
                              setIsPlaying(false);
                            } else {
                              if (flightProgress >= 0.98) setFlightProgress(0);
                              setIsPlaying(true);
                              playMapSound('hop');
                            }
                          }}
                          className="min-h-[40px] px-5 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                        >
                          {isPlaying ? (
                            <>
                              <Pause size={15} />
                              <span>Pause</span>
                            </>
                          ) : flightProgress >= 0.98 ? (
                            <>
                              <RotateCcw size={15} />
                              <span>Fly Again</span>
                            </>
                          ) : (
                            <>
                              <Play size={15} />
                              <span>Watch Flight</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {poemStage === 'line' && (
              <StepDots
                total={POEM_LINES.length}
                current={poemLineIdx}
                completed={POEM_LINES.map((_, idx) => idx < poemLineIdx)}
                onSelect={selectPoemLine}
              />
            )}
          </div>
        );
      })()}

      <BottomActionDock
        mood={feedback.mood}
        showMascot={slide > 1}
        tone={feedback.tone}
        message={feedback.text}
        onPrev={dockPrev}
        actionLabel={dockAction.label}
        onAction={dockAction.onClick}
      />
    </LessonStage>
  );
};

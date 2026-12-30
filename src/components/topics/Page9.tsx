import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Pause, Play } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { MascotMood } from '../mascot/mascotTypes';
import {
  LessonStage,
  LessonTopBar,
  QuestionHeader,
  BottomActionDock,
  OpenIntroCanvas,
} from '../lesson/LessonUI';
import { playMapSound } from './MapSceneShared';
import { DelhiMetroGoogleMap } from './DelhiMetroGoogleMap';

interface MetroRouteOption {
  id: 'yellow-blue' | 'magenta-blue' | 'pink-blue' | 'magenta-violet';
  label: string;
  summary: string;
  stationCount: number;
  points: Array<[number, number]>;
}

const ROUTES: MetroRouteOption[] = [
  {
    id: 'yellow-blue',
    label: 'Route 1: Yellow → Blue',
    summary: 'Qutb Minar → Saket → Hauz Khas → INA → Central Secretariat → Rajiv Chowk → Supreme Court',
    stationCount: 12,
    points: [
      [478, 488],
      [510, 456],
      [536, 422],
      [536, 392],
      [536, 308],
      [536, 206],
      [556, 162],
      [578, 178],
      [636, 178],
    ],
  },
  {
    id: 'pink-blue',
    label: 'Route 2: Pink Line',
    summary: 'Qutb Minar → Saket → Hauz Khas → INA (Pink) → Mayur Vihar (Blue) → Yamuna Bank → Supreme Court',
    stationCount: 16,
    points: [
      [478, 488],
      [510, 456],
      [536, 422],
      [536, 392],
      [536, 308],
      [584, 308],
      [628, 308],
      [682, 292],
      [722, 268],
      [758, 244],
      [732, 210],
      [704, 178],
      [636, 178],
    ],
  },
  {
    id: 'magenta-blue',
    label: 'Route 3: Magenta → Blue',
    summary: 'Qutb Minar → Hauz Khas (Magenta) → Kalkaji Mandir → Botanical Garden (Blue) → Supreme Court',
    stationCount: 22,
    points: [
      [478, 488],
      [510, 456],
      [536, 422],
      [536, 392],
      [582, 392],
      [626, 392],
      [684, 362],
      [738, 356],
      [792, 350],
      [832, 346],
      [864, 344],
      [824, 316],
      [784, 274],
      [758, 244],
      [732, 210],
      [704, 178],
      [636, 178],
    ],
  },
  {
    id: 'magenta-violet',
    label: 'Route 4: Magenta → Violet',
    summary: 'Qutb Minar → Hauz Khas (Magenta) → Kalkaji Mandir (Violet) → Central Secretariat → Rajiv Chowk → Supreme Court',
    stationCount: 20,
    points: [
      [478, 488],
      [510, 456],
      [536, 422],
      [536, 392],
      [582, 392],
      [626, 392],
      [684, 362],
      [648, 344],
      [628, 308],
      [622, 266],
      [602, 238],
      [562, 238],
      [536, 206],
      [556, 162],
      [578, 178],
      [636, 178],
    ],
  },
];

interface PlannerStep {
  id: string;
  question: string;
  options: string[];
  correct: string;
  clue: string;
  defaultRoute: MetroRouteOption['id'];
  isBonus?: boolean;
}

const PLANNER_STEPS: PlannerStep[] = [
  {
    id: 'a',
    question: '(a) Trace routes from Qutb Minar to Supreme Court. Which interchange connects Yellow Line directly to Blue Line?',
    options: ['Mundka', 'Rajiv Chowk', 'Badarpur', 'Dilshad Garden'],
    correct: 'Rajiv Chowk',
    clue: 'Look at the center of the map where the vertical Yellow Line crosses the horizontal Blue Line!',
    defaultRoute: 'yellow-blue',
  },
  {
    id: 'b',
    question: '(b) Lali takes the Yellow Line and changes at Hauz Khas to the Magenta Line. At which station(s) must they change again?',
    options: [
      'Dwarka Sec 21 (to Airport Express)',
      'Ashok Park (to Green Line)',
      'Botanical Garden (to Blue Line) or Kalkaji Mandir (to Violet Line)',
    ],
    correct: 'Botanical Garden (to Blue Line) or Kalkaji Mandir (to Violet Line)',
    clue: 'Trace the Magenta Line East from Hauz Khas — it crosses Violet at Kalkaji Mandir and Blue at Botanical Garden!',
    defaultRoute: 'magenta-blue',
  },
  {
    id: 'c',
    question: '(c) Which route has the least number of stations between Qutb Minar and Supreme Court?',
    options: [
      'Yellow → Pink Line via INA & Mayur Vihar → Blue Line (16 stops)',
      'Yellow Line to Rajiv Chowk → Blue Line to Supreme Court (12 stops)',
      'Yellow → Magenta Line via Botanical Garden → Blue Line (22 stops)',
    ],
    correct: 'Yellow Line to Rajiv Chowk → Blue Line to Supreme Court (12 stops)',
    clue: 'Route 1 has only 12 stops and just one interchange at Rajiv Chowk!',
    defaultRoute: 'yellow-blue',
  },
  {
    id: 'd',
    question: '(d) Which metro route(s), do you think, is/are the best way to reach the zoo from Qutb Minar?',
    options: [
      'Take 3 separate interchanges around Botanical Garden and Vaishali',
      'Take Green Line to Mundka and walk back East',
      'Take Yellow Line to Rajiv Chowk, change once to Blue Line, get off at Supreme Court',
    ],
    correct: 'Take Yellow Line to Rajiv Chowk, change once to Blue Line, get off at Supreme Court',
    clue: 'The best route has the shortest ride and only 1 train change!',
    defaultRoute: 'yellow-blue',
  },
  {
    id: 'bonus-kashmeri-south',
    question: 'If you ride the Yellow Line from Kashmeri Gate to Rajiv Chowk, which direction are you travelling?',
    options: ['North', 'East', 'South', 'West'],
    correct: 'South',
    clue: 'Kashmeri Gate is at the top (North) and Rajiv Chowk is below it (South)!',
    defaultRoute: 'yellow-blue',
    isBonus: true,
  },
  {
    id: 'bonus-stop-diff',
    question: 'How many fewer stops does Route 1 (12 stops) take compared to Route 3 via Botanical Garden (22 stops)?',
    options: ['4 fewer stops', '6 fewer stops', '10 fewer stops', '14 fewer stops'],
    correct: '10 fewer stops',
    clue: 'Subtract the stop counts shown on the route tabs: 22 − 12 = 10 stops!',
    defaultRoute: 'magenta-blue',
    isBonus: true,
  },
  {
    id: 'bonus-blue-east',
    question: 'After changing at Rajiv Chowk, which direction does the Blue Line travel to reach Supreme Court?',
    options: ['North', 'East', 'South', 'West'],
    correct: 'East',
    clue: 'Supreme Court lies to the right (East) of Rajiv Chowk along the Blue Line!',
    defaultRoute: 'yellow-blue',
    isBonus: true,
  },
];

export const Page9: React.FC = () => {
  const { markCompleted, revealAnswers, nextTopic, prevTopic } = useAppContext();

  const [slide, setSlide] = useState(1); // 1: Intro, 2..8: steps
  const [previewRouteId, setPreviewRouteId] = useState<MetroRouteOption['id']>('yellow-blue');
  const [routeResetNonce, setRouteResetNonce] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [coachMood, setCoachMood] = useState<MascotMood>('wave');
  const [coachTone, setCoachTone] = useState<'neutral' | 'success' | 'error'>('neutral');
  const [coachMsg, setCoachMsg] = useState(
    'Tap Start Activity to compare Metro routes from Qutb Minar to Supreme Court!'
  );

  const topChromeRef = useRef<HTMLDivElement | null>(null);
  const bottomChromeRef = useRef<HTMLDivElement | null>(null);
  const [safeZones, setSafeZones] = useState({ top: 155, bottom: 135 });

  useEffect(() => {
    if (slide <= 1) return;
    const measure = () => {
      const topH = topChromeRef.current?.offsetHeight ?? 145;
      const bottomH = bottomChromeRef.current?.offsetHeight ?? 125;
      setSafeZones({ top: Math.max(98, topH - 12), bottom: Math.max(90, bottomH - 10) });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (topChromeRef.current) ro.observe(topChromeRef.current);
    if (bottomChromeRef.current) ro.observe(bottomChromeRef.current);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [slide, previewRouteId, showClue, showAnswer]);

  const curStep = slide > 1 ? PLANNER_STEPS[slide - 2] : PLANNER_STEPS[0];
  const effectiveAnswer = revealAnswers || showAnswer;

  const completedSlides: number[] = [];
  if (slide > 1) completedSlides.push(1);
  PLANNER_STEPS.forEach((s, idx) => {
    if (answers[s.id] === s.correct) completedSlides.push(idx + 2);
  });

  const allDone = PLANNER_STEPS.filter((s) => !s.isBonus).every((s) => answers[s.id] === s.correct);
  useEffect(() => {
    if (allDone) markCompleted('page-9');
  }, [allDone, markCompleted]);

  const activeRoute = ROUTES.find((r) => r.id === previewRouteId) ?? ROUTES[0];

  const goToSlide = (target: number) => {
    setSlide(target);
    setShowClue(false);
    setShowAnswer(false);
    playMapSound('click');
    if (target === 1) {
      setCoachMood('wave');
      setCoachTone('neutral');
      setCoachMsg('Tap Start Activity to compare Metro routes from Qutb Minar to Supreme Court!');
    } else {
      const s = PLANNER_STEPS[target - 2];
      setPreviewRouteId(s.defaultRoute);
      setRouteResetNonce((n) => n + 1);
      const solved = answers[s.id] === s.correct;
      setCoachMood(solved ? 'dance' : 'curious');
      setCoachTone(solved ? 'success' : 'neutral');
      setCoachMsg(solved ? `Question (${s.id}) solved!` : 'Switch routes in the top-right panel to compare stops and interchanges.');
    }
  };

  const handlePickOption = (opt: string) => {
    setAnswers((prev) => ({ ...prev, [curStep.id]: opt }));
    if (opt === curStep.correct) {
      playMapSound('win');
      setCoachMood('dance');
      setCoachTone('success');
      setCoachMsg(`Awesome! Question (${curStep.id}) solved!`);
    } else {
      playMapSound('error');
      setCoachMood('sad');
      setCoachTone('error');
      setCoachMsg(`Not quite! Clue: ${curStep.clue}`);
    }
  };

  const handleReset = () => {
    setShowClue(false);
    setShowAnswer(false);
    setRouteResetNonce((n) => n + 1);
    if (slide === 1) {
      setAnswers({});
      setPreviewRouteId('yellow-blue');
      setCoachMood('wave');
      setCoachTone('neutral');
      setCoachMsg('Route planner reset!');
    } else {
      setAnswers((prev) => {
        const copy = { ...prev };
        delete copy[curStep.id];
        return copy;
      });
      setPreviewRouteId(curStep.defaultRoute);
      setCoachMood('curious');
      setCoachTone('neutral');
      setCoachMsg(`Slide reset! Solve question (${curStep.id}).`);
    }
  };

  const totalSlides = PLANNER_STEPS.length + 1;
  const currentPick = effectiveAnswer ? curStep.correct : answers[curStep.id];
  const dockAction =
    slide === 1
      ? { label: 'Start Activity', onClick: () => goToSlide(2) }
      : slide < totalSlides
      ? { label: 'Next Slide', onClick: () => goToSlide(slide + 1) }
      : { label: 'Next Page', onClick: nextTopic };

  return (
    <LessonStage className={slide > 1 ? 'relative !overflow-visible' : ''}>
      {slide === 1 ? (
        <>
          <LessonTopBar
            sectionLabel="Delhi Metro"
            partLabel="Q (a–d)"
            subtitle="Compare & Plan Routes"
            totalSlides={totalSlides}
            currentSlide={slide}
            completedSlides={completedSlides}
            bonusFromSlide={6}
            onSelectSlide={goToSlide}
            showClue={showClue}
            onToggleClue={() => {
              setShowClue((s) => !s);
              setShowAnswer(false);
            }}
            clueText={curStep.clue}
            showAnswer={effectiveAnswer}
            onToggleAnswer={() => {
              setShowAnswer((s) => !s);
              setShowClue(false);
            }}
            answerText={curStep.correct}
            onReset={handleReset}
          />

          <OpenIntroCanvas
            mood="wave"
            kicker="Delhi Metro Train Stations · Book p. 176"
            headline={
              <>
                Find the <span className="text-blue-600">best metro route</span> to the zoo
              </>
            }
            body="Compare routes from Qutb Minar to Supreme Court metro station, count stops, check interchanges, and choose the fastest trip for the whole class."
          />

          <BottomActionDock
            mood={coachMood}
            showMascot={false}
            tone={coachTone}
            message={coachMsg}
            onPrev={prevTopic}
            prevLabel="Prev Page"
            actionLabel={dockAction.label}
            onAction={dockAction.onClick}
          />
        </>
      ) : (
        <>
          {/* Full-Page Edge-to-Edge Google Maps Canvas */}
          <div className="absolute -inset-x-2.5 -top-1.5 -bottom-1 z-0">
            <DelhiMetroGoogleMap
              activeRoutePoints={activeRoute.points}
              animateTrain={isPlaying && slide > 1}
              routeResetKey={`${slide}-${previewRouteId}-${routeResetNonce}`}
              safeTopPx={safeZones.top}
              safeBottomPx={safeZones.bottom}
            />
          </div>

          {/* Floating Top Header & Route Switcher over Smooth White Gradient Scrim */}
          <div
            ref={topChromeRef}
            style={{
              background:
                'linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(255,255,255,0.88) 64%, rgba(255,255,255,0.42) 86%, rgba(255,255,255,0) 100%)',
            }}
            className="relative z-20 -mx-2.5 -mt-1.5 px-4 pt-2.5 pb-6 flex flex-col gap-2 pointer-events-none"
          >
            <div className="pointer-events-auto">
              <LessonTopBar
                sectionLabel="Delhi Metro"
                partLabel="Q (a–d)"
                subtitle="Compare & Plan Routes"
                totalSlides={totalSlides}
                currentSlide={slide}
                completedSlides={completedSlides}
                bonusFromSlide={6}
                onSelectSlide={goToSlide}
                showClue={showClue}
                onToggleClue={() => {
                  setShowClue((s) => !s);
                  setShowAnswer(false);
                }}
                clueText={curStep.clue}
                showAnswer={effectiveAnswer}
                onToggleAnswer={() => {
                  setShowAnswer((s) => !s);
                  setShowClue(false);
                }}
                answerText={curStep.correct}
                onReset={handleReset}
              />
            </div>

            <div className="pointer-events-auto flex flex-col gap-1.5 pt-0.5">
              <QuestionHeader isBonus={curStep.isBonus} className="text-[18px] sm:text-[20px]">
                {curStep.question}
              </QuestionHeader>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {ROUTES.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        setPreviewRouteId(r.id);
                        setRouteResetNonce((n) => n + 1);
                        setIsPlaying(true);
                        playMapSound('hop');
                      }}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold tabular-nums cursor-pointer whitespace-nowrap transition-colors border ${
                        previewRouteId === r.id
                          ? 'bg-[#1A73E8] border-[#1A73E8] text-white shadow-xs'
                          : 'bg-white/90 hover:bg-white border-slate-200/80 text-slate-700 shadow-2xs'
                      }`}
                    >
                      {r.label.split(':')[0]} ({r.stationCount} stops)
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 border border-amber-500/50 text-slate-950 text-xs font-bold cursor-pointer shrink-0 transition-colors shadow-2xs"
                  >
                    {isPlaying ? <Pause size={12} /> : <Play size={12} />}
                    <span>{isPlaying ? 'Pause' : 'Play'}</span>
                  </button>
                </div>
                <p className="text-xs font-medium text-slate-700 leading-snug truncate max-w-full m-0">
                  {activeRoute.summary}
                </p>
              </div>
            </div>
          </div>

          {/* Floating Bottom Answer Choices & Dock over Smooth White Gradient Scrim */}
          <div
            ref={bottomChromeRef}
            style={{
              background:
                'linear-gradient(0deg, rgba(255,255,255,0.96) 0%, rgba(255,255,255,0.88) 65%, rgba(255,255,255,0.38) 86%, rgba(255,255,255,0) 100%)',
            }}
            className="relative z-20 mt-auto -mx-2.5 -mb-1 px-4 pt-5 pb-2 flex flex-col gap-2 pointer-events-none"
          >
            <div
              className={`pointer-events-auto grid gap-2.5 w-full ${
                curStep.options.length === 4
                  ? 'grid-cols-2 sm:grid-cols-4'
                  : 'grid-cols-1 sm:grid-cols-3'
              }`}
            >
              {curStep.options.map((opt) => {
                const picked = currentPick === opt;
                const ok = opt === curStep.correct;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handlePickOption(opt)}
                    className={`min-h-[46px] px-3.5 py-2 rounded-xl border text-left text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer shadow-sm backdrop-blur-md ${
                      picked && ok
                        ? 'bg-emerald-600 border-emerald-700 text-white'
                        : picked
                        ? 'bg-rose-500 border-rose-600 text-white'
                        : 'bg-white/95 hover:bg-blue-50/95 hover:border-blue-300 border-slate-200/90 text-slate-800'
                    }`}
                  >
                    {picked &&
                      (ok ? (
                        <CheckCircle2 size={16} className="shrink-0" />
                      ) : (
                        <AlertCircle size={16} className="shrink-0" />
                      ))}
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>

            <div className="pointer-events-auto">
              <BottomActionDock
                mood={coachMood}
                showMascot
                tone={coachTone}
                message={coachMsg}
                onPrev={() => goToSlide(slide - 1)}
                prevLabel="Previous"
                actionLabel={dockAction.label}
                onAction={dockAction.onClick}
              />
            </div>
          </div>
        </>
      )}
    </LessonStage>
  );
};

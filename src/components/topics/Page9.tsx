import React, { useEffect, useState } from 'react';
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
import { DelhiMetro3DMap } from './DelhiMetro3DMap';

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
      [268, 269],
      [268, 230],
      [268, 196],
      [268, 162],
      [268, 126],
      [356, 126],
    ],
  },
  {
    id: 'pink-blue',
    label: 'Route 2: Pink Line',
    summary: 'Qutb Minar → Saket → Hauz Khas → INA (Pink) → Mayur Vihar (Blue) → Yamuna Bank → Supreme Court',
    stationCount: 16,
    points: [
      [268, 269],
      [268, 196],
      [422, 174],
      [416, 126],
      [356, 126],
    ],
  },
  {
    id: 'magenta-blue',
    label: 'Route 3: Magenta → Blue',
    summary: 'Qutb Minar → Hauz Khas (Magenta) → Kalkaji Mandir → Botanical Garden (Blue) → Supreme Court',
    stationCount: 22,
    points: [
      [268, 269],
      [268, 230],
      [364, 230],
      [438, 224],
      [416, 126],
      [356, 126],
    ],
  },
  {
    id: 'magenta-violet',
    label: 'Route 4: Magenta → Violet',
    summary: 'Qutb Minar → Hauz Khas (Magenta) → Kalkaji Mandir (Violet) → Central Secretariat → Rajiv Chowk → Supreme Court',
    stationCount: 20,
    points: [
      [268, 269],
      [268, 230],
      [364, 230],
      [268, 162],
      [268, 126],
      [356, 126],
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
    options: ['Rajiv Chowk', 'Mundka', 'Badarpur', 'Dilshad Garden'],
    correct: 'Rajiv Chowk',
    clue: 'Look at the center of the map where the vertical Yellow Line crosses the horizontal Blue Line!',
    defaultRoute: 'yellow-blue',
  },
  {
    id: 'b',
    question: '(b) Lali takes the Yellow Line and changes at Hauz Khas to the Magenta Line. At which station(s) must they change again?',
    options: [
      'Botanical Garden (to Blue Line) or Kalkaji Mandir (to Violet Line)',
      'Dwarka Sec 21 (to Airport Express)',
      'Ashok Park (to Green Line)',
    ],
    correct: 'Botanical Garden (to Blue Line) or Kalkaji Mandir (to Violet Line)',
    clue: 'Trace the Magenta Line East from Hauz Khas — it crosses Violet at Kalkaji Mandir and Blue at Botanical Garden!',
    defaultRoute: 'magenta-blue',
  },
  {
    id: 'c',
    question: '(c) Which route has the least number of stations between Qutb Minar and Supreme Court?',
    options: [
      'Yellow Line to Rajiv Chowk → Blue Line to Supreme Court (12 stops)',
      'Yellow → Pink Line via INA & Mayur Vihar → Blue Line (16 stops)',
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
      'Take Yellow Line to Rajiv Chowk, change once to Blue Line, get off at Supreme Court',
      'Take 3 separate interchanges around Botanical Garden and Vaishali',
      'Take Green Line to Mundka and walk back East',
    ],
    correct: 'Take Yellow Line to Rajiv Chowk, change once to Blue Line, get off at Supreme Court',
    clue: 'The best route has the shortest ride and only 1 train change!',
    defaultRoute: 'yellow-blue',
  },
  {
    id: 'bonus-kashmeri-south',
    question: 'If you ride the Yellow Line from Kashmeri Gate to Rajiv Chowk, which direction are you travelling?',
    options: ['South', 'North', 'East', 'West'],
    correct: 'South',
    clue: 'Kashmeri Gate is at the top (North) and Rajiv Chowk is below it (South)!',
    defaultRoute: 'yellow-blue',
    isBonus: true,
  },
  {
    id: 'bonus-stop-diff',
    question: 'How many fewer stops does Route 1 (12 stops) take compared to Route 3 via Botanical Garden (22 stops)?',
    options: ['10 fewer stops', '6 fewer stops', '4 fewer stops', '14 fewer stops'],
    correct: '10 fewer stops',
    clue: 'Subtract the stop counts shown in the top-right panel: 22 − 12 = 10 stops!',
    defaultRoute: 'magenta-blue',
    isBonus: true,
  },
  {
    id: 'bonus-blue-east',
    question: 'After changing at Rajiv Chowk, which direction does the Blue Line travel to reach Supreme Court?',
    options: ['East', 'West', 'North', 'South'],
    correct: 'East',
    clue: 'Supreme Court lies to the right (East) of Rajiv Chowk along the Blue Line!',
    defaultRoute: 'yellow-blue',
    isBonus: true,
  },
];

export const Page9: React.FC = () => {
  const { markCompleted, revealAnswers, nextTopic, prevTopic } = useAppContext();

  const [slide, setSlide] = useState(1); // 1: Intro, 2..5: (a)..(d)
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
    <LessonStage>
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

      {slide === 1 ? (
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
      ) : (
        <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
          <QuestionHeader isBonus={curStep.isBonus} className="text-[19px] sm:text-[21px]">
            {curStep.question}
          </QuestionHeader>

          <div className="flex-1 min-h-0 w-full overflow-hidden">
            <DelhiMetro3DMap
              activeRoutePoints={activeRoute.points}
              animateTrain={isPlaying && slide > 1}
              routeResetKey={`${slide}-${previewRouteId}-${routeResetNonce}`}
              overlayTopRight={
                <div className="max-w-[430px] rounded-xl bg-white/95 border border-slate-200/90 p-2 shadow-sm flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-1.5 flex-wrap">
                    <div className="flex items-center gap-1 flex-wrap">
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
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold tabular-nums cursor-pointer whitespace-nowrap transition-colors ${
                            previewRouteId === r.id
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                          }`}
                        >
                          {r.label.split(':')[0]} ({r.stationCount})
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsPlaying((p) => !p)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-semibold cursor-pointer shrink-0 transition-colors"
                    >
                      {isPlaying ? <Pause size={11} /> : <Play size={11} />}
                      <span>{isPlaying ? 'Pause' : 'Play'}</span>
                    </button>
                  </div>
                  <p className="text-[11px] font-medium text-slate-600 leading-snug">
                    {activeRoute.summary}
                  </p>
                </div>
              }
            />
          </div>

          <div
            className={`shrink-0 grid gap-2.5 w-full ${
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
                  className={`min-h-[48px] px-3.5 py-2 rounded-xl border text-left text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                    picked && ok
                      ? 'bg-emerald-600 border-emerald-700 text-white'
                      : picked
                      ? 'bg-rose-500 border-rose-600 text-white'
                      : 'bg-white hover:bg-blue-50/90 hover:border-blue-300 border-slate-200 text-slate-800'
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
        </div>
      )}

      <BottomActionDock
        mood={coachMood}
        showMascot={slide > 1}
        tone={coachTone}
        message={coachMsg}
        onPrev={slide > 1 ? () => goToSlide(slide - 1) : prevTopic}
        prevLabel={slide > 1 ? 'Previous' : 'Prev Page'}
        actionLabel={dockAction.label}
        onAction={dockAction.onClick}
      />
    </LessonStage>
  );
};

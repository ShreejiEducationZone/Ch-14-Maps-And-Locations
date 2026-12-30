import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, ChevronDown, ChevronUp, TrainFront } from 'lucide-react';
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
import {
  METRO_LINE_META,
  MetroLineId,
  MetroStation,
} from './DelhiMetroMapSVG';
import { DelhiMetro3DMap } from './DelhiMetro3DMap';

interface MetroExploreStep {
  id: string;
  question: string;
  type: 'choice' | 'tap-station';
  options?: string[];
  correct: string;
  clue: string;
  answerLabel: string;
  isBonus?: boolean;
}

const EXPLORE_STEPS: MetroExploreStep[] = [
  {
    id: 'coloured-lines',
    question: 'What do the different coloured lines represent?',
    type: 'choice',
    options: [
      'Different metro train routes so passengers can identify and follow paths easily',
      'Different speed limits for buses and cars',
      'Rivers and parks inside Delhi',
    ],
    correct: 'Different metro train routes so passengers can identify and follow paths easily',
    clue: 'Tap any coloured line in the Key to watch that route light up!',
    answerLabel: 'Different metro train routes',
  },
  {
    id: 'key-symbol',
    question: 'Read item 10 in the Metro Key (double ring). What does an Interchange symbol mean?',
    type: 'choice',
    options: [
      'A station where two or more metro lines meet so you can change trains',
      'A train garage where trains park at night',
      'A river bridge over the Yamuna',
    ],
    correct: 'A station where two or more metro lines meet so you can change trains',
    clue: 'Tap item 10 (Interchange) in the Key to spotlight Rajiv Chowk and Hauz Khas!',
    answerLabel: 'Where two or more metro lines meet',
  },
  {
    id: 'line-color',
    question: 'Which Metro line connects Qutb Minar, Hauz Khas, INA, Rajiv Chowk, and Kashmeri Gate?',
    type: 'choice',
    options: ['Yellow Line', 'Blue Line', 'Magenta Line', 'Green Line'],
    correct: 'Yellow Line',
    clue: 'Follow the straight vertical north–south line through Qutb Minar!',
    answerLabel: 'Yellow Line',
  },
  {
    id: 'find-qutb',
    question: 'Mark the Qutb Minar station on the Yellow Line.',
    type: 'tap-station',
    correct: 'qutb_minar',
    clue: 'Look along the vertical Yellow Line near Saket and Hauz Khas!',
    answerLabel: 'Qutb Minar (Yellow Line)',
  },
  {
    id: 'find-sc',
    question: 'Mark the Supreme Court station on the Blue Line.',
    type: 'tap-station',
    correct: 'supreme_court',
    clue: 'Follow the horizontal Blue Line East (right) from Rajiv Chowk!',
    answerLabel: 'Supreme Court (Blue Line)',
  },
  {
    id: 'bonus-east-blue',
    question: 'Which Blue Line station sits at the far East end near Botanical Garden?',
    type: 'choice',
    options: ['Noida City Centre', 'Dwarka Sec 21', 'Mundka', 'Millenium City Centre'],
    correct: 'Noida City Centre',
    clue: 'Look at the far right (East) branch of the Blue Line below Yamuna Bank!',
    answerLabel: 'Noida City Centre',
    isBonus: true,
  },
  {
    id: 'bonus-airport-line',
    question: 'Which dashed orange Metro line connects Dwarka Sec 21 directly to New Delhi Stn.?',
    type: 'choice',
    options: ['Airport Express Line', 'Red Line', 'Green Line', 'Pink Line'],
    correct: 'Airport Express Line',
    clue: 'Check item 4 in the Metro Key and follow the dashed orange line past Delhi Aerocity!',
    answerLabel: 'Airport Express Line',
    isBonus: true,
  },
  {
    id: 'bonus-tap-rajiv',
    question: 'Tap Rajiv Chowk — the central interchange where the Yellow Line and Blue Line meet!',
    type: 'tap-station',
    correct: 'rajiv_chowk',
    clue: 'Look right at the centre where the vertical Yellow Line crosses the horizontal Blue Line!',
    answerLabel: 'Rajiv Chowk (Interchange)',
    isBonus: true,
  },
];

export const Page8: React.FC = () => {
  const { markCompleted, revealAnswers, nextTopic, prevTopic } = useAppContext();

  const [slide, setSlide] = useState(1); // 1: Intro, 2..6: 5 tasks
  const [highlightLine, setHighlightLine] = useState<MetroLineId | null>(null);
  const [highlightInterchanges, setHighlightInterchanges] = useState(false);
  const [keyOpen, setKeyOpen] = useState(true);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [coachMood, setCoachMood] = useState<MascotMood>('wave');
  const [coachTone, setCoachTone] = useState<'neutral' | 'success' | 'error'>('neutral');
  const [coachMsg, setCoachMsg] = useState(
    'Tap Start Activity to explore the Delhi Metro map and key!'
  );

  const curStep = slide > 1 ? EXPLORE_STEPS[slide - 2] : EXPLORE_STEPS[0];
  const effectiveAnswer = revealAnswers || showAnswer;

  const completedSlides: number[] = [];
  if (slide > 1) completedSlides.push(1);
  EXPLORE_STEPS.forEach((s, idx) => {
    if (answers[s.id] === s.correct) completedSlides.push(idx + 2);
  });

  const allDone = EXPLORE_STEPS.filter((s) => !s.isBonus).every((s) => answers[s.id] === s.correct);
  useEffect(() => {
    if (allDone) markCompleted('page-8');
  }, [allDone, markCompleted]);

  const goToSlide = (target: number) => {
    setSlide(target);
    setShowClue(false);
    setShowAnswer(false);
    playMapSound('click');
    if (target === 1) {
      setCoachMood('wave');
      setCoachTone('neutral');
      setCoachMsg('Tap Start Activity to explore the Delhi Metro map and key!');
    } else {
      const s = EXPLORE_STEPS[target - 2];
      const solved = answers[s.id] === s.correct;
      setKeyOpen(s.type === 'choice');
      setCoachMood(solved ? 'dance' : 'curious');
      setCoachTone(solved ? 'success' : 'neutral');
      setCoachMsg(
        solved
          ? `Solved! ${s.answerLabel}.`
          : s.type === 'tap-station'
          ? 'Tap the station circle directly on the metro map!'
          : 'Tap any symbol in the Key to spotlight lines across Delhi.'
      );
    }
  };

  const handleStationClick = (st: MetroStation) => {
    playMapSound('click');
    if (slide > 1 && curStep.type === 'tap-station') {
      setAnswers((prev) => ({ ...prev, [curStep.id]: st.id }));
      if (st.id === curStep.correct) {
        playMapSound('win');
        setCoachMood('dance');
        setCoachTone('success');
        setCoachMsg(`Found it! ${st.name} marked on the map!`);
      } else {
        playMapSound('error');
        setCoachMood('thinking');
        setCoachTone('error');
        setCoachMsg(`That is ${st.name}. Clue: ${curStep.clue}`);
      }
    } else {
      setCoachMood('happy');
      setCoachTone('neutral');
      setCoachMsg(
        `${st.name}: ${st.lines.map((l) => METRO_LINE_META[l].name).join(' + ')}${
          st.interchange ? ' (Interchange)' : ''
        }`
      );
    }
  };

  const handlePickChoice = (opt: string) => {
    setAnswers((prev) => ({ ...prev, [curStep.id]: opt }));
    if (opt === curStep.correct) {
      playMapSound('win');
      setCoachMood('dance');
      setCoachTone('success');
      setCoachMsg(`Correct! ${curStep.answerLabel}.`);
    } else {
      playMapSound('error');
      setCoachMood('sad');
      setCoachTone('error');
      setCoachMsg(`Not quite! ${curStep.clue}`);
    }
  };

  const handleReset = () => {
    setShowClue(false);
    setShowAnswer(false);
    setHighlightLine(null);
    setHighlightInterchanges(false);
    if (slide === 1) {
      setAnswers({});
      setCoachMood('wave');
      setCoachTone('neutral');
      setCoachMsg('Map Key explorer reset!');
    } else {
      setAnswers((prev) => {
        const copy = { ...prev };
        delete copy[curStep.id];
        return copy;
      });
      setCoachMood('curious');
      setCoachTone('neutral');
      setCoachMsg('Slide reset! Try this task again.');
    }
  };

  const selectedStationForMap =
    slide > 1 && curStep.type === 'tap-station'
      ? effectiveAnswer
        ? curStep.correct
        : answers[curStep.id] ?? null
      : null;

  const isTapSolved =
    curStep.type === 'tap-station' &&
    (answers[curStep.id] === curStep.correct || effectiveAnswer);

  const totalSlides = EXPLORE_STEPS.length + 1;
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
        partLabel="Map Key"
        subtitle="Coloured Lines & Symbols"
        totalSlides={totalSlides}
        currentSlide={slide}
        completedSlides={completedSlides}
        bonusFromSlide={7}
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
        answerText={curStep.answerLabel}
        onReset={handleReset}
      />

      {slide === 1 ? (
        <OpenIntroCanvas
          mood="wave"
          kicker="Delhi Metro Train Stations · Book p. 175"
          headline={
            <>
              Read the <span className="text-blue-600">Delhi Metro Map</span> & Key
            </>
          }
          body="Children will get off the bus at the Qutb Minar metro station. To reach the zoo, they need to get off the metro at the Supreme Court metro station."
        />
      ) : (
        <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
          <QuestionHeader isBonus={curStep.isBonus} className="text-[19px] sm:text-[21px]">
            {curStep.question}
          </QuestionHeader>

          <div className="flex-1 min-h-0 w-full overflow-hidden">
            <DelhiMetro3DMap
              highlightLine={highlightLine}
              highlightInterchanges={highlightInterchanges}
              selectedStationId={selectedStationForMap}
              onClickStation={handleStationClick}
              overlayTopRight={
                <div className="w-[260px] sm:w-[280px] rounded-xl bg-white/95 border border-slate-200/90 p-2 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setKeyOpen((o) => !o)}
                      className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 cursor-pointer"
                    >
                      <TrainFront size={14} className="text-blue-600" />
                      <span>Metro Key</span>
                      {keyOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                    </button>
                    {(highlightLine || highlightInterchanges) && (
                      <button
                        type="button"
                        onClick={() => {
                          setHighlightLine(null);
                          setHighlightInterchanges(false);
                        }}
                        className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
                      >
                        Show All
                      </button>
                    )}
                  </div>

                  {keyOpen && (
                    <div className="grid grid-cols-2 gap-1 mt-1.5">
                      {(Object.keys(METRO_LINE_META) as MetroLineId[]).map((lineId) => {
                        const meta = METRO_LINE_META[lineId];
                        const active = highlightLine === lineId;
                        return (
                          <button
                            key={lineId}
                            type="button"
                            onClick={() => {
                              setHighlightLine(active ? null : lineId);
                              setHighlightInterchanges(false);
                              playMapSound('click');
                            }}
                            className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                              active
                                ? 'bg-slate-900 text-white'
                                : 'bg-slate-50 hover:bg-slate-100 text-slate-800'
                            }`}
                          >
                            <span
                              className="w-2.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: meta.color }}
                            />
                            <span className="truncate tabular-nums">
                              {meta.num}. {meta.name}
                            </span>
                          </button>
                        );
                      })}

                      <button
                        type="button"
                        onClick={() => {
                          setHighlightLine(null);
                          setHighlightInterchanges(false);
                        }}
                        className="px-2 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <span className="w-2 h-2 rounded-full border-2 border-slate-700 bg-white shrink-0" />
                        <span className="tabular-nums">9. Station</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setHighlightInterchanges((h) => !h);
                          setHighlightLine(null);
                          playMapSound('click');
                        }}
                        className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                          highlightInterchanges
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-50 hover:bg-amber-50 text-slate-800'
                        }`}
                      >
                        <span className="w-2.5 h-2.5 rounded-full border-2 border-slate-900 ring-1 ring-amber-500 bg-white shrink-0" />
                        <span className="truncate tabular-nums">10. Interchange</span>
                      </button>
                    </div>
                  )}
                </div>
              }
            />
          </div>

          <div className="shrink-0 w-full">
            {curStep.type === 'choice' && curStep.options ? (
              <div
                className={`grid gap-2.5 w-full ${
                  curStep.options.length === 4
                    ? 'grid-cols-2 sm:grid-cols-4'
                    : 'grid-cols-1 sm:grid-cols-3'
                }`}
              >
                {curStep.options.map((opt) => {
                  const picked = (effectiveAnswer ? curStep.correct : answers[curStep.id]) === opt;
                  const ok = opt === curStep.correct;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handlePickChoice(opt)}
                      className={`min-h-[48px] px-3.5 py-2 rounded-xl border text-left text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors ${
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
            ) : (
              <div
                className={`min-h-[48px] px-4 py-2 rounded-xl border text-sm font-semibold flex items-center justify-center gap-2 ${
                  isTapSolved
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                {isTapSolved && <CheckCircle2 size={17} className="text-emerald-600 shrink-0" />}
                <span>
                  {isTapSolved
                    ? `Station marked — ${curStep.answerLabel}`
                    : 'Tap the station pin or hub directly on the 3D Metro map above.'}
                </span>
              </div>
            )}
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

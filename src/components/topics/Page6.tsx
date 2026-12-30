import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { AlertCircle, Bus, CheckCircle2 } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { MascotMood } from '../mascot/mascotTypes';
import {
  LessonStage,
  LessonTopBar,
  QuestionHeader,
  BottomActionDock,
  OpenIntroCanvas,
} from '../lesson/LessonUI';
import { CompassRoseBadge, MAP_ART, playMapSound } from './MapSceneShared';
import { ThreeWorldCanvas } from './ThreeWorldCanvas';
import { buildNeighborhood3D, NEIGHBORHOOD_PIN_LABELS } from './Neighborhood3DData';

interface BusBlankStep {
  id: string;
  sentence?: string;
  question: string;
  options: string[];
  correct: string;
  targetProgress: number;
  clue: string;
  isBonus?: boolean;
}

const BUS_STEPS: BusBlankStep[] = [
  {
    id: 'road1',
    sentence:
      'The bus will start from the parking area. It will go north and then it will take a right turn onto _____ to reach Stop 1(S1).',
    question: 'The bus starts from the parking area, goes north, and takes a right turn onto which road?',
    options: ['Hospital Road', 'Market Road', 'Park Road'],
    correct: 'Hospital Road',
    targetProgress: 0.34,
    clue: 'Look along the top road — the Hospital sits right beside it!',
  },
  {
    id: 'dir1',
    sentence:
      'On Hospital Road, it drives in the _____ direction to reach Stop 1(S1).',
    question: 'Driving along Hospital Road toward Stop 1(S1), which direction does the bus go?',
    options: ['North', 'South', 'East', 'West'],
    correct: 'East',
    targetProgress: 0.52,
    clue: 'Moving from West to East along Hospital Road goes East!',
  },
  {
    id: 'turn-s2',
    sentence:
      'To reach Stop 2(S2), it will turn _____ (right/left) onto Park Road.',
    question: 'To reach Stop 2(S2) from Hospital Road, which way does the bus turn?',
    options: ['Right', 'Left'],
    correct: 'Right',
    targetProgress: 0.72,
    clue: 'Facing East then turning South down Park Road is a Right turn!',
  },
  {
    id: 'road-s2',
    sentence:
      'After heading down Park Road, it turns right onto _____ to reach Stop 2(S2).',
    question: 'Which road runs past the Shopping Centre where Stop 2(S2) is located?',
    options: ['Market Road', 'Hospital Road', 'Park Road'],
    correct: 'Market Road',
    targetProgress: 0.88,
    clue: 'The Shopping Centre sits right beside Market Road at the bottom!',
  },
  {
    id: 'dir-s2',
    sentence:
      'On Market Road, it drives in the _____ direction to reach Stop 2(S2).',
    question: 'Which direction does the bus drive along Market Road to reach Stop 2(S2)?',
    options: ['North', 'South', 'East', 'West'],
    correct: 'West',
    targetProgress: 1.0,
    clue: 'Moving from Park Road toward the Shopping Centre goes West (left)!',
  },
  {
    id: 'bonus-park-west',
    question: 'When the bus drives South down Park Road, whose house sits right on the West side of Park Road?',
    options: ['Jaideep’s House', 'Prem’s House', 'Lali’s House', 'Tinku’s House'],
    correct: 'Jaideep’s House',
    targetProgress: 1.0,
    clue: 'Look just West (left) of Park Road between Hospital Road and Market Road!',
    isBonus: true,
  },
  {
    id: 'bonus-ew-roads',
    question: 'Which two roads run horizontally from West to East across the map?',
    options: [
      'Hospital Road & Market Road',
      'Park Road & Hospital Road',
      'Market Road & Park Road',
    ],
    correct: 'Hospital Road & Market Road',
    targetProgress: 1.0,
    clue: 'Hospital Road is along the top and Market Road is along the bottom — both go West–East!',
    isBonus: true,
  },
  {
    id: 'bonus-s2-s1',
    question: 'Looking at the whole map, Stop 1 (S1) is in which direction from Stop 2 (S2)?',
    options: ['North-East', 'South-West', 'North-West', 'South-East'],
    correct: 'North-East',
    targetProgress: 1.0,
    clue: 'From S2 at the bottom-left, S1 is up (North) and to the right (East) = North-East!',
    isBonus: true,
  },
];

const INITIAL_CAMERA = {
  position: [0, 14.2, 15.6] as [number, number, number],
  target: [0, 0, -0.4] as [number, number, number],
};

export const Page6: React.FC = () => {
  const { markCompleted, revealAnswers, nextTopic, prevTopic } = useAppContext();

  const [slide, setSlide] = useState(1); // 1: Intro, 2..6: 5 blanks
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [coachMood, setCoachMood] = useState<MascotMood>('wave');
  const [coachTone, setCoachTone] = useState<'neutral' | 'success' | 'error'>('neutral');
  const [coachMsg, setCoachMsg] = useState(
    'Tap Start Activity to drive the school bus through the street map!'
  );

  const targetProgressRef = useRef(0.18);
  const curProgressRef = useRef(0);

  const curStep = slide > 1 ? BUS_STEPS[slide - 2] : BUS_STEPS[0];
  const effectiveAnswer = revealAnswers || showAnswer;

  const completedSlides: number[] = [];
  if (slide > 1) completedSlides.push(1);
  BUS_STEPS.forEach((s, idx) => {
    if (answers[s.id] === s.correct) completedSlides.push(idx + 2);
  });

  const allDone = BUS_STEPS.filter((s) => !s.isBonus).every((s) => answers[s.id] === s.correct);
  useEffect(() => {
    if (allDone) markCompleted('page-6');
  }, [allDone, markCompleted]);

  useEffect(() => {
    const coreSteps = BUS_STEPS.filter((s) => !s.isBonus);
    const highestDone = coreSteps.reduce(
      (acc, s, idx) => (answers[s.id] === s.correct ? idx : acc),
      -1
    );
    targetProgressRef.current = highestDone >= 0 ? coreSteps[highestDone].targetProgress : 0.22;
  }, [answers]);

  const goToSlide = (target: number) => {
    setSlide(target);
    setShowClue(false);
    setShowAnswer(false);
    playMapSound('click');
    if (target === 1) {
      setCoachMood('wave');
      setCoachTone('neutral');
      setCoachMsg('Tap Start Activity to drive the school bus through the street map!');
    } else {
      const s = BUS_STEPS[target - 2];
      const solved = answers[s.id] === s.correct;
      setCoachMood(solved ? 'dance' : 'curious');
      setCoachTone(solved ? 'success' : 'neutral');
      setCoachMsg(
        solved
          ? `Solved! ${s.correct} unlocked.`
          : s.isBonus
          ? 'Inspect the 3D street map and pick the correct answer!'
          : 'Fill in the blank to move the yellow school bus forward!'
      );
    }
  };

  const handlePick = (opt: string) => {
    setAnswers((prev) => ({ ...prev, [curStep.id]: opt }));
    if (opt === curStep.correct) {
      playMapSound('win');
      setCoachMood('dance');
      setCoachTone('success');
      setCoachMsg(`All aboard! ${curStep.correct} unlocked — watch the bus roll forward!`);
    } else {
      playMapSound('error');
      setCoachMood('sad');
      setCoachTone('error');
      setCoachMsg(`Not ${opt}. Hint: ${curStep.clue}`);
    }
  };

  const handleReset = () => {
    setShowClue(false);
    setShowAnswer(false);
    if (slide === 1) {
      setAnswers({});
      curProgressRef.current = 0;
      targetProgressRef.current = 0.22;
      setCoachMood('wave');
      setCoachTone('neutral');
      setCoachMsg('Bus reset to Parking! Fill in the blanks from Slide 2.');
    } else {
      setAnswers((prev) => {
        const copy = { ...prev };
        delete copy[curStep.id];
        return copy;
      });
      setCoachMood('curious');
      setCoachTone('neutral');
      setCoachMsg('Slide reset! Pick the right answer for this blank.');
    }
  };

  const initThreeScene = ({
    scene,
    maxAnisotropy,
  }: {
    scene: THREE.Scene;
    maxAnisotropy: number;
  }) => {
    const refs = buildNeighborhood3D(scene, maxAnisotropy);
    const pts = refs.routePoints;
    const segLens: number[] = [];
    let totalLen = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const d = pts[i].distanceTo(pts[i + 1]);
      segLens.push(d);
      totalLen += d;
    }

    const posAtProgress = (u: number, outPos: THREE.Vector3, outYaw: { y: number }) => {
      const targetD = THREE.MathUtils.clamp(u, 0, 1) * totalLen;
      let acc = 0;
      for (let i = 0; i < segLens.length; i++) {
        const len = segLens[i];
        if (targetD <= acc + len || i === segLens.length - 1) {
          const localT = len > 0 ? THREE.MathUtils.clamp((targetD - acc) / len, 0, 1) : 0;
          outPos.lerpVectors(pts[i], pts[i + 1], localT);
          outYaw.y = Math.atan2(pts[i + 1].x - pts[i].x, pts[i + 1].z - pts[i].z);
          return;
        }
        acc += len;
      }
    };

    const tmpPos = new THREE.Vector3();
    const tmpYaw = { y: 0 };

    return {
      update: (_elapsed: number, delta: number) => {
        const diff = targetProgressRef.current - curProgressRef.current;
        const moving = Math.abs(diff) > 0.0008;
        if (moving) {
          curProgressRef.current = THREE.MathUtils.damp(
            curProgressRef.current,
            targetProgressRef.current,
            2.6,
            delta
          );
        } else {
          curProgressRef.current = targetProgressRef.current;
        }
        posAtProgress(curProgressRef.current, tmpPos, tmpYaw);
        refs.busGroup.position.set(tmpPos.x, 0.08, tmpPos.z);
        refs.busGroup.rotation.y = tmpYaw.y;
        return moving;
      },
    };
  };

  const totalSlides = BUS_STEPS.length + 1;
  const currentPick = effectiveAnswer ? curStep.correct : answers[curStep.id];
  const sentenceParts = curStep.sentence ? curStep.sentence.split('_____') : [];
  const dockAction =
    slide === 1
      ? { label: 'Start Activity', onClick: () => goToSlide(2) }
      : slide < totalSlides
      ? { label: 'Next Slide', onClick: () => goToSlide(slide + 1) }
      : { label: 'Next Page', onClick: nextTopic };

  return (
    <LessonStage>
      <LessonTopBar
        sectionLabel="Zoo Trip"
        partLabel="Bus Route"
        subtitle="Fill in the Blanks"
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
        answerText={curStep.correct}
        onReset={handleReset}
      />

      {slide === 1 ? (
        <OpenIntroCanvas
          mood="wave"
          kicker="Zoo Trip · Book p. 173–174"
          headline={
            <>
              Help the children board the <span className="text-blue-600">school bus</span>
            </>
          }
          body="Children! Be ready at your nearby bus stop by 8:00 a.m. The school bus will take you to the Qutb Minar in Delhi. After that, we will visit the zoo by a metro train."
          visual={
            <div className="w-72 h-36 rounded-2xl overflow-hidden border border-slate-200 bg-amber-100">
              <img
                src={MAP_ART.delhiZooBus}
                alt="School bus trip to the zoo"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          }
        />
      ) : (
        <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
          <QuestionHeader isBonus={curStep.isBonus} className="text-[19px] sm:text-[21px]">
            {curStep.question}
          </QuestionHeader>

          <div className="flex-1 min-h-0 w-full overflow-hidden">
            <ThreeWorldCanvas
              onInit={initThreeScene}
              initialCamera={INITIAL_CAMERA}
              fov={43}
              rotateTopLeftCompass
              renderTrigger={`${slide}-${JSON.stringify(answers)}`}
              skyColor={0xbae6fd}
              minDistance={8}
              maxDistance={36}
              labels={NEIGHBORHOOD_PIN_LABELS}
              overlayTopLeft={
                <div className="rounded-full bg-white/95 p-1 shadow-sm border border-slate-200/90">
                  <CompassRoseBadge size={54} />
                </div>
              }
              overlayTopRight={
                curStep.sentence ? (
                  <div className="max-w-xs sm:max-w-sm rounded-xl bg-white/95 border border-slate-200/90 px-3.5 py-2 shadow-sm">
                    <div className="flex items-center gap-1.5 text-amber-700 font-semibold text-xs mb-1">
                      <Bus size={13} />
                      <span>Bus Route Note</span>
                    </div>
                    <p className="text-xs font-medium text-slate-700 leading-relaxed">
                      {sentenceParts[0]}
                      <span
                        className={`inline-block px-1.5 py-0.5 rounded font-semibold ${
                          currentPick === curStep.correct
                            ? 'bg-emerald-100 text-emerald-900'
                            : currentPick
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {currentPick ?? '_____'}
                      </span>
                      {sentenceParts[1]}
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl bg-white/95 border border-slate-200/90 px-3 py-1.5 shadow-sm text-xs font-semibold text-slate-700">
                    Use the compass and street labels
                  </div>
                )
              }
            />
          </div>

          <div
            className={`shrink-0 grid gap-2.5 w-full ${
              curStep.options.length === 2
                ? 'grid-cols-2'
                : curStep.options.length === 3
                ? 'grid-cols-1 sm:grid-cols-3'
                : 'grid-cols-2 sm:grid-cols-4'
            }`}
          >
            {curStep.options.map((opt) => {
              const picked = currentPick === opt;
              const ok = opt === curStep.correct;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handlePick(opt)}
                  className={`min-h-[48px] px-4 py-2 rounded-xl border font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    picked && ok
                      ? 'bg-emerald-600 border-emerald-700 text-white'
                      : picked
                      ? 'bg-rose-500 border-rose-600 text-white'
                      : 'bg-white hover:bg-blue-50/90 hover:border-blue-300 border-slate-200 text-slate-800'
                  }`}
                >
                  {picked &&
                    (ok ? (
                      <CheckCircle2 size={17} className="shrink-0" />
                    ) : (
                      <AlertCircle size={17} className="shrink-0" />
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

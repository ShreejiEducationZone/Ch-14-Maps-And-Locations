import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { MascotMood } from '../mascot/mascotTypes';
import {
  LessonStage,
  LessonTopBar,
  QuestionHeader,
  BottomActionDock,
  OpenIntroCanvas,
} from '../lesson/LessonUI';
import { CompassRoseBadge, playMapSound } from './MapSceneShared';
import { ThreeWorldCanvas } from './ThreeWorldCanvas';
import { buildNeighborhood3D, NEIGHBORHOOD_PIN_LABELS } from './Neighborhood3DData';

interface NeighborhoodMission {
  id: string;
  question: string;
  options: string[];
  correct: string;
  focusLandmark: string;
  routePath?: Array<[number, number]>;
  clue: string;
  isBonus?: boolean;
}

const MISSIONS: NeighborhoodMission[] = [
  {
    id: 'a',
    question: "(a) Whose houses are situated to the east of Jaideep's house?",
    options: [
      "Prem's House & Raju's House",
      "Ravi's House & Rohan's House",
      "Tinku's House & Golu's House",
      "Lali's House only",
    ],
    correct: "Prem's House & Raju's House",
    focusLandmark: 'jaideep',
    clue: 'East is right on the compass — look across Park Road from Jaideep’s house!',
  },
  {
    id: 'b',
    question: "(b) Mark the route from Ravi's house to the children's park.",
    options: [
      "North on West street → Right (East) on Hospital Road → Children's Park",
      "South to Market Road → West past Shopping Centre → North past Raju's House",
      'Straight West through the trees directly into the park',
    ],
    correct: "North on West street → Right (East) on Hospital Road → Children's Park",
    focusLandmark: 'ravi',
    routePath: [
      [-8.6, 3.3],
      [-6.2, 3.3],
      [-6.2, -6.2],
      [7.8, -6.2],
    ],
    clue: 'Start at Ravi’s House, head North past Rohan’s & Lali’s, then turn East onto Hospital Road!',
  },
  {
    id: 'c',
    question: "(c) Which stop is closer to Lali's house?",
    options: ['Stop 1 (S1)', 'Stop 2 (S2)'],
    correct: 'Stop 1 (S1)',
    focusLandmark: 'lali',
    routePath: [
      [-8.6, -3.1],
      [-6.2, -3.1],
      [-6.2, -6.2],
      [4.1, -6.2],
    ],
    clue: 'Lali walks North to the corner and straight East along Hospital Road to Stop 1!',
  },
  {
    id: 'd',
    question: '(d) Golu is running late. Trace the route to help him reach the nearest bus stop.',
    options: [
      'Walk North onto Hospital Road, then East to Stop 1 (S1)',
      'Walk South past Jaideep’s house to Stop 2 (S2)',
      'Walk West past Lali’s house and South to Parking',
    ],
    correct: 'Walk North onto Hospital Road, then East to Stop 1 (S1)',
    focusLandmark: 'golu',
    routePath: [
      [-0.2, -3.6],
      [-0.2, -6.2],
      [4.1, -6.2],
    ],
    clue: 'Golu is right beside Hospital Road — walk North then East to S1!',
  },
  {
    id: 'e',
    question: '(e) In which direction would Prem have to move to reach Stop 2?',
    options: [
      'South on Park Road, then West on Market Road (South-West)',
      'North on Park Road, then East to Children’s Park',
      'Straight West through Jaideep’s house',
    ],
    correct: 'South on Park Road, then West on Market Road (South-West)',
    focusLandmark: 'prem',
    routePath: [
      [7.6, -1.4],
      [5.2, -1.4],
      [5.2, 5.6],
      [-2.8, 5.6],
    ],
    clue: 'Prem goes South on Park Road past Raju’s house, then West on Market Road to S2!',
  },
  {
    id: 'bonus-west-golu',
    question: 'Which house sits directly West of Golu’s House along Hospital Road?',
    options: ["Tinku's House", "Jaideep's House", "Prem's House", "Raju's House"],
    correct: "Tinku's House",
    focusLandmark: 'golu',
    clue: 'Look immediately to the left (West) of Golu’s House!',
    isBonus: true,
  },
  {
    id: 'bonus-north-hospital',
    question: 'Which important building sits on the North side of Hospital Road?',
    options: ['Hospital', 'Shopping Centre', 'Parking', 'Basketball Court'],
    correct: 'Hospital',
    focusLandmark: 'hospital',
    clue: 'Look above (North of) Hospital Road on the 3D map!',
    isBonus: true,
  },
  {
    id: 'bonus-ravi-south',
    question: 'Among Lali’s, Rohan’s, and Ravi’s houses on the West road, whose house is furthest South?',
    options: ["Ravi's House", "Lali's House", "Rohan's House"],
    correct: "Ravi's House",
    focusLandmark: 'ravi',
    clue: 'Lali is furthest North, Rohan is in the middle, and Ravi is closest to Market Road in the South!',
    isBonus: true,
  },
];

const INITIAL_CAMERA = {
  position: [0, 14.2, 15.6] as [number, number, number],
  target: [0, 0, -0.4] as [number, number, number],
};

export const Page7: React.FC = () => {
  const { markCompleted, revealAnswers, nextTopic, prevTopic } = useAppContext();

  const [slide, setSlide] = useState(1); // 1: Intro, 2..6: (a)..(e)
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [coachMood, setCoachMood] = useState<MascotMood>('wave');
  const [coachTone, setCoachTone] = useState<'neutral' | 'success' | 'error'>('neutral');
  const [coachMsg, setCoachMsg] = useState(
    'Tap Start Activity to solve neighborhood route questions (a) to (e).'
  );

  const curMission = slide > 1 ? MISSIONS[slide - 2] : MISSIONS[0];
  const effectiveAnswer = revealAnswers || showAnswer;
  const isSolved = answers[curMission.id] === curMission.correct || effectiveAnswer;

  const missionRef = useRef<NeighborhoodMission>(MISSIONS[0]);
  missionRef.current = curMission;
  const showRouteRef = useRef(false);
  showRouteRef.current = isSolved;

  const completedSlides: number[] = [];
  if (slide > 1) completedSlides.push(1);
  MISSIONS.forEach((m, idx) => {
    if (answers[m.id] === m.correct) completedSlides.push(idx + 2);
  });

  const allDone = MISSIONS.filter((m) => !m.isBonus).every((m) => answers[m.id] === m.correct);
  useEffect(() => {
    if (allDone) markCompleted('page-7');
  }, [allDone, markCompleted]);

  const goToSlide = (target: number) => {
    setSlide(target);
    setShowClue(false);
    setShowAnswer(false);
    playMapSound('click');
    if (target === 1) {
      setCoachMood('wave');
      setCoachTone('neutral');
      setCoachMsg('Tap Start Activity to solve neighborhood route questions (a) to (e).');
    } else {
      const m = MISSIONS[target - 2];
      const solved = answers[m.id] === m.correct;
      setCoachMood(solved ? 'dance' : 'curious');
      setCoachTone(solved ? 'success' : 'neutral');
      setCoachMsg(solved ? `Question (${m.id}) solved!` : 'Inspect the 3D neighborhood map and pick the right route.');
    }
  };

  const handlePick = (opt: string) => {
    setAnswers((prev) => ({ ...prev, [curMission.id]: opt }));
    if (opt === curMission.correct) {
      playMapSound('win');
      setCoachMood('dance');
      setCoachTone('success');
      setCoachMsg(`Spot on! Question (${curMission.id}) solved!`);
    } else {
      playMapSound('error');
      setCoachMood('sad');
      setCoachTone('error');
      setCoachMsg(`Not quite! Clue: ${curMission.clue}`);
    }
  };

  const handleReset = () => {
    setShowClue(false);
    setShowAnswer(false);
    if (slide === 1) {
      setAnswers({});
      setCoachMood('wave');
      setCoachTone('neutral');
      setCoachMsg('Missions reset! Solve (a) through (e) one slide at a time.');
    } else {
      setAnswers((prev) => {
        const copy = { ...prev };
        delete copy[curMission.id];
        return copy;
      });
      setCoachMood('curious');
      setCoachTone('neutral');
      setCoachMsg(`Slide reset! Solve question (${curMission.id}).`);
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
    refs.busGroup.visible = false;

    let lastDrawnSig = '';
    const dotMat = new THREE.MeshBasicMaterial({ color: 0x2563eb });
    const dotGeo = new THREE.SphereGeometry(0.18, 10, 10);

    return {
      update: () => {
        const cur = missionRef.current;
        const shouldDraw = showRouteRef.current;
        const coord = refs.landmarkCoords[cur.focusLandmark];
        if (coord) {
          refs.highlightRing.visible = true;
          refs.highlightRing.position.set(coord[0], 0.12, coord[1]);
        }
        const sig = `${cur.id}-${shouldDraw}`;
        if (lastDrawnSig !== sig) {
          lastDrawnSig = sig;
          while (refs.customRouteTube.children.length > 0) {
            refs.customRouteTube.remove(refs.customRouteTube.children[0]);
          }
          if (shouldDraw && cur.routePath && cur.routePath.length >= 2) {
            for (let i = 0; i < cur.routePath.length - 1; i++) {
              const p1 = new THREE.Vector3(cur.routePath[i][0], 0.16, cur.routePath[i][1]);
              const p2 = new THREE.Vector3(cur.routePath[i + 1][0], 0.16, cur.routePath[i + 1][1]);
              const steps = Math.max(3, Math.round(p1.distanceTo(p2) * 1.3));
              for (let s = 0; s <= steps; s++) {
                const pt = new THREE.Mesh(dotGeo, dotMat);
                pt.position.lerpVectors(p1, p2, s / steps);
                refs.customRouteTube.add(pt);
              }
            }
          }
        }
      },
      dispose: () => {
        dotGeo.dispose();
        dotMat.dispose();
      },
    };
  };

  const totalSlides = MISSIONS.length + 1;
  const currentPick = effectiveAnswer ? curMission.correct : answers[curMission.id];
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
        partLabel="Q (a–e)"
        subtitle="Street Map Reading"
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
        clueText={curMission.clue}
        showAnswer={effectiveAnswer}
        onToggleAnswer={() => {
          setShowAnswer((s) => !s);
          setShowClue(false);
        }}
        answerText={curMission.correct}
        onReset={handleReset}
      />

      {slide === 1 ? (
        <OpenIntroCanvas
          mood="wave"
          kicker="Zoo Trip · Book p. 174"
          headline={
            <>
              Read the <span className="text-blue-600">neighborhood street map</span>
            </>
          }
          body="Observe the houses, roads, hospital, shopping centre, and bus stops carefully to answer questions (a) through (e)."
          visual={<CompassRoseBadge size={115} />}
        />
      ) : (
        <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
          <QuestionHeader isBonus={curMission.isBonus} className="text-[19px] sm:text-[21px]">
            {curMission.question}
          </QuestionHeader>

          <div className="flex-1 min-h-0 w-full overflow-hidden">
            <ThreeWorldCanvas
              onInit={initThreeScene}
              initialCamera={INITIAL_CAMERA}
              fov={43}
              rotateTopLeftCompass
              renderTrigger={`${slide}-${curMission.id}-${isSolved}`}
              skyColor={0xbae6fd}
              minDistance={8}
              maxDistance={36}
              labels={NEIGHBORHOOD_PIN_LABELS.map((l) => ({
                ...l,
                active: l.id === `lbl-${curMission.focusLandmark}`,
              }))}
              overlayTopLeft={
                <div className="rounded-full bg-white/95 p-1 shadow-sm border border-slate-200/90">
                  <CompassRoseBadge size={54} />
                </div>
              }
            />
          </div>

          <div
            className={`shrink-0 grid gap-2.5 w-full ${
              curMission.options.length === 2
                ? 'grid-cols-2'
                : curMission.options.length === 3
                ? 'grid-cols-1 sm:grid-cols-3'
                : 'grid-cols-2 sm:grid-cols-4'
            }`}
          >
            {curMission.options.map((opt) => {
              const picked = currentPick === opt;
              const ok = opt === curMission.correct;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handlePick(opt)}
                  className={`min-h-[48px] px-3.5 py-2 rounded-xl border font-semibold text-xs sm:text-sm text-left inline-flex items-center gap-2 transition-colors cursor-pointer ${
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

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { AlertCircle, CheckCircle2, RotateCw } from 'lucide-react';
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
import {
  ThreeWorldCanvas,
  createGroundCompassDisc,
  createStylizedTree,
} from './ThreeWorldCanvas';

interface CompassStep {
  id: string;
  question: string;
  options: string[];
  correct: string;
  clue: string;
  highlightDir: 'North' | 'South' | 'East' | 'West';
  requiresTurn?: boolean;
  defaultFacing?: 'East' | 'North' | 'West' | 'South';
  isBonus?: boolean;
}

const STEPS: CompassStep[] = [
  {
    id: 'facing',
    question: 'Manu is facing the rising Sun. That direction is ________.',
    options: ['North', 'South', 'East', 'West'],
    correct: 'East',
    clue: 'The Sun always rises in the East!',
    highlightDir: 'East',
  },
  {
    id: 'left',
    question: 'His left hand is pointing in the ________ direction.',
    options: ['North', 'South', 'East', 'West'],
    correct: 'North',
    clue: 'When you face East, North is always to your left (red wristband)!',
    highlightDir: 'North',
  },
  {
    id: 'right',
    question: 'His right hand is pointing in the ________ direction.',
    options: ['North', 'South', 'East', 'West'],
    correct: 'South',
    clue: 'Opposite to North (left hand) is South (right hand with orange wristband)!',
    highlightDir: 'South',
  },
  {
    id: 'west',
    question: 'Which way is West?',
    options: ['In front of Manu', 'Behind Manu', 'To Manu’s left', 'To Manu’s right'],
    correct: 'Behind Manu',
    clue: 'East and West are directly opposite each other!',
    highlightDir: 'West',
  },
  {
    id: 'fixed',
    question: 'Turn Manu to face North! Does the Sun still rise in the East even when Manu turns?',
    options: ['Yes — directions never move', 'No — East moves with Manu'],
    correct: 'Yes — directions never move',
    clue: 'Cardinal directions (N, S, E, W) are fixed to the Earth, not to our body!',
    highlightDir: 'East',
    requiresTurn: true,
  },
  {
    id: 'bonus-west-face',
    question: 'If Manu turns to face West (away from the rising Sun), which direction is behind him?',
    options: ['North', 'South', 'East', 'West'],
    correct: 'East',
    clue: 'When Manu faces West, the rising Sun in the East is directly behind him!',
    highlightDir: 'East',
    defaultFacing: 'West',
    isBonus: true,
  },
  {
    id: 'bonus-north-right',
    question: 'Manu is now facing North. Which direction is to his right hand?',
    options: ['North', 'South', 'East', 'West'],
    correct: 'East',
    clue: 'Check Manu’s right arm (orange wristband) while he faces North — it points East!',
    highlightDir: 'East',
    defaultFacing: 'North',
    isBonus: true,
  },
  {
    id: 'bonus-cloudy',
    question: 'On a cloudy morning when you cannot see the Sun, which tool helps you find North?',
    options: ['Magnetic Compass', 'Weighing Scale', 'Thermometer', 'Ruler'],
    correct: 'Magnetic Compass',
    clue: 'A magnetic compass needle always points North–South even on cloudy days!',
    highlightDir: 'North',
    defaultFacing: 'East',
    isBonus: true,
  },
];

type FacingDir = 'East' | 'North' | 'West' | 'South';
const FACING_YAW: Record<FacingDir, number> = {
  East: Math.PI / 2,
  North: Math.PI,
  West: -Math.PI / 2,
  South: 0,
};

const DIR_BEACON_POS: Record<'East' | 'West' | 'North' | 'South', [number, number, number]> = {
  East: [5.8, 0.09, 0],
  West: [-5.6, 0.09, 0],
  North: [0, 0.09, -5.8],
  South: [0, 0.09, 5.8],
};

const INITIAL_CAMERA = {
  position: [-5.2, 6.4, 9.8] as [number, number, number],
  target: [1.6, 0.9, 0] as [number, number, number],
};

export const Page2: React.FC = () => {
  const { markCompleted, revealAnswers, nextTopic, prevTopic } = useAppContext();

  const [slide, setSlide] = useState(1); // 1: Intro, 2..6: 5 steps
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [manuFacing, setManuFacing] = useState<FacingDir>('East');
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [coachMood, setCoachMood] = useState<MascotMood>('wave');
  const [coachTone, setCoachTone] = useState<'neutral' | 'success' | 'error'>('neutral');
  const [coachMsg, setCoachMsg] = useState(
    'Tap Start Activity to explore cardinal directions with Manu in 3D!'
  );

  const curStep = slide > 1 ? STEPS[slide - 2] : STEPS[0];
  const effectiveAnswer = revealAnswers || showAnswer;
  const isSolved = answers[curStep.id] === curStep.correct || effectiveAnswer;

  const facingRef = useRef<FacingDir>('East');
  facingRef.current = manuFacing;
  const highlightRef = useRef<string | null>(null);
  highlightRef.current = isSolved ? curStep.highlightDir : null;

  const completedSlides: number[] = [];
  if (slide > 1) completedSlides.push(1);
  STEPS.forEach((s, idx) => {
    if (answers[s.id] === s.correct) completedSlides.push(idx + 2);
  });

  const allDone = STEPS.filter((s) => !s.isBonus).every((s) => answers[s.id] === s.correct);
  useEffect(() => {
    if (allDone) markCompleted('page-2');
  }, [allDone, markCompleted]);

  const goToSlide = (target: number) => {
    setSlide(target);
    setShowClue(false);
    setShowAnswer(false);
    playMapSound('click');
    if (target === 1) {
      setCoachMood('wave');
      setCoachTone('neutral');
      setCoachMsg('Tap Start Activity to explore cardinal directions with Manu in 3D!');
    } else {
      const s = STEPS[target - 2];
      if (s.defaultFacing) {
        setManuFacing(s.defaultFacing);
      } else if (!s.requiresTurn) {
        setManuFacing('East');
      }
      const solved = answers[s.id] === s.correct;
      setCoachMood(solved ? 'dance' : 'curious');
      setCoachTone(solved ? 'success' : 'neutral');
      setCoachMsg(solved ? `Solved! ${s.clue}` : 'Observe Manu and the rising Sun to pick the right direction.');
    }
  };

  const handleTurnManu = (dir: FacingDir) => {
    setManuFacing(dir);
    playMapSound('hop');
    setCoachMood('happy');
    setCoachTone('neutral');
    setCoachMsg(`Manu turned to face ${dir}! Notice the Sun and ground compass stay fixed.`);
  };

  const handlePickOption = (opt: string) => {
    if (curStep.requiresTurn && manuFacing !== 'North') {
      playMapSound('error');
      setCoachMood('thinking');
      setCoachTone('error');
      setCoachMsg('First tap "North" under Turn Manu to turn him in 3D!');
      return;
    }

    setAnswers((prev) => ({ ...prev, [curStep.id]: opt }));
    if (opt === curStep.correct) {
      playMapSound('win');
      setCoachMood('dance');
      setCoachTone('success');
      setCoachMsg(`Correct! ${curStep.clue}`);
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
      setManuFacing('East');
      setCoachMood('wave');
      setCoachTone('neutral');
      setCoachMsg('Page reset! Ready to explore directions with Manu.');
    } else {
      const id = curStep.id;
      setAnswers((prev) => {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      });
      setManuFacing('East');
      setCoachMood('curious');
      setCoachTone('neutral');
      setCoachMsg('Slide reset! Try answering this question again.');
    }
  };

  const initThreeScene = ({
    scene,
    maxAnisotropy,
  }: {
    scene: THREE.Scene;
    maxAnisotropy: number;
  }) => {
    const ground = new THREE.Mesh(
      new THREE.CylinderGeometry(36, 36, 0.4, 48),
      new THREE.MeshStandardMaterial({ color: 0x5cc45a, roughness: 0.9 })
    );
    ground.position.y = -0.2;
    ground.receiveShadow = true;
    scene.add(ground);

    const hilltop = new THREE.Mesh(
      new THREE.CylinderGeometry(3.4, 4.4, 0.35, 36),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.85 })
    );
    hilltop.position.y = 0.17;
    hilltop.receiveShadow = true;
    scene.add(hilltop);

    const compassDisc = createGroundCompassDisc(maxAnisotropy);
    compassDisc.position.set(0, 0.35, 0);
    compassDisc.scale.setScalar(2.2);
    scene.add(compassDisc);

    const distantHillMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.9 });
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const mound = new THREE.Mesh(new THREE.SphereGeometry(5.5, 20, 14), distantHillMat);
      mound.scale.set(1.5, 0.48, 1.3);
      mound.position.set(Math.cos(angle) * 21, -0.4, Math.sin(angle) * 21);
      scene.add(mound);
    }

    const treePositions: Array<[number, number, number]> = [
      [-8.5, -7.5, 1.1],
      [-9.5, 6.5, 0.95],
      [7.5, -9.5, 1.15],
      [8.5, 8.5, 1.05],
      [-5.5, -11.5, 1.0],
      [2.5, 10.5, 0.9],
    ];
    for (const [tx, tz, sc] of treePositions) {
      const tree = createStylizedTree(sc, 0x15803d, 'round');
      tree.position.set(tx, 0, tz);
      scene.add(tree);
    }

    const sunGroup = new THREE.Group();
    sunGroup.position.set(12.5, 3.2, 0);
    const sunCore = new THREE.Mesh(
      new THREE.SphereGeometry(1.55, 28, 28),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    const sunHalo = new THREE.Mesh(
      new THREE.SphereGeometry(2.1, 24, 24),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.35 })
    );
    sunGroup.add(sunCore, sunHalo);
    scene.add(sunGroup);

    const manuGroup = new THREE.Group();
    manuGroup.position.set(0, 0.35, 0);
    manuGroup.rotation.y = FACING_YAW.East;
    scene.add(manuGroup);

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.65 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.55 });
    const shortsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 });
    const leftBandMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 });
    const rightBandMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 });

    const legGeo = new THREE.CylinderGeometry(0.11, 0.1, 0.75, 14);
    const legL = new THREE.Mesh(legGeo, shortsMat);
    legL.position.set(-0.17, 0.42, 0);
    const legR = new THREE.Mesh(legGeo, shortsMat);
    legR.position.set(0.17, 0.42, 0);
    const shoeGeo = new THREE.BoxGeometry(0.2, 0.14, 0.32);
    const shoeL = new THREE.Mesh(shoeGeo, shoeMat);
    shoeL.position.set(-0.17, 0.07, 0.05);
    const shoeR = new THREE.Mesh(shoeGeo, shoeMat);
    shoeR.position.set(0.17, 0.07, 0.05);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.85, 18), shirtMat);
    torso.position.y = 1.18;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 24, 24), skinMat);
    head.position.y = 1.88;
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.305, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hairMat
    );
    hair.position.set(0, 1.9, -0.02);
    hair.rotation.x = -0.15;
    const eyeGeo = new THREE.SphereGeometry(0.036, 12, 12);
    const eyeL = new THREE.Mesh(eyeGeo, hairMat);
    eyeL.position.set(-0.1, 1.9, 0.26);
    const eyeR = new THREE.Mesh(eyeGeo, hairMat);
    eyeR.position.set(0.1, 1.9, 0.26);
    const armGeo = new THREE.CapsuleGeometry(0.09, 0.68, 8, 12);
    const armL = new THREE.Mesh(armGeo, skinMat);
    armL.rotation.z = Math.PI / 2;
    armL.position.set(0.68, 1.44, 0);
    const armR = new THREE.Mesh(armGeo, skinMat);
    armR.rotation.z = Math.PI / 2;
    armR.position.set(-0.68, 1.44, 0);
    const bandL = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.04, 10, 20), leftBandMat);
    bandL.rotation.y = Math.PI / 2;
    bandL.position.set(0.95, 1.44, 0);
    const bandR = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.04, 10, 20), rightBandMat);
    bandR.rotation.y = Math.PI / 2;
    bandR.position.set(-0.95, 1.44, 0);

    manuGroup.add(legL, legR, shoeL, shoeR, torso, head, hair, eyeL, eyeR, armL, armR, bandL, bandR);

    const beacon = new THREE.Mesh(
      new THREE.RingGeometry(0.68, 0.94, 32),
      new THREE.MeshBasicMaterial({ color: 0x2563eb, side: THREE.DoubleSide })
    );
    beacon.rotation.x = -Math.PI / 2;
    beacon.position.set(...DIR_BEACON_POS.East);
    scene.add(beacon);

    const beaconDot = new THREE.Mesh(
      new THREE.CircleGeometry(0.32, 24),
      new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
    );
    beaconDot.rotation.x = -Math.PI / 2;
    beaconDot.position.set(DIR_BEACON_POS.East[0], 0.08, DIR_BEACON_POS.East[2]);
    scene.add(beaconDot);

    return {
      update: (_elapsed: number, delta: number) => {
        const targetYaw = FACING_YAW[facingRef.current];
        const diff = targetYaw - manuGroup.rotation.y;
        const turning = Math.abs(diff) > 0.002;
        if (turning) {
          manuGroup.rotation.y = THREE.MathUtils.damp(
            manuGroup.rotation.y,
            targetYaw,
            7,
            delta
          );
        } else {
          manuGroup.rotation.y = targetYaw;
        }
        const hi = highlightRef.current as FacingDir | null;
        beacon.visible = Boolean(hi);
        beaconDot.visible = Boolean(hi);
        if (hi && DIR_BEACON_POS[hi]) {
          const [bx, by, bz] = DIR_BEACON_POS[hi];
          beacon.position.set(bx, by, bz);
          beaconDot.position.set(bx, 0.08, bz);
        }
        return turning;
      },
    };
  };

  const currentPick = effectiveAnswer ? curStep.correct : answers[curStep.id];

  const totalSlides = STEPS.length + 1;
  const dockAction =
    slide === 1
      ? { label: 'Start Activity', onClick: () => goToSlide(2) }
      : slide < totalSlides
      ? { label: 'Next Slide', onClick: () => goToSlide(slide + 1) }
      : { label: 'Next Page', onClick: nextTopic };

  return (
    <LessonStage>
      <LessonTopBar
        sectionLabel="Finding Directions"
        partLabel="Activity 1"
        subtitle="Manu's Morning Sun"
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
          kicker="Finding Directions · Book p. 171"
          headline={
            <>
              Face the rising Sun with <span className="text-blue-600">Manu in 3D</span>
            </>
          }
          body="Human beings also keep track of directions. One of the ways we figure out directions is by facing the rising Sun. Let's try!"
          visual={<CompassRoseBadge size={120} highlight="East" />}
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
              renderTrigger={`${slide}-${manuFacing}-${isSolved}`}
              skyColor={0xfde68a}
              fogNear={25}
              fogFar={64}
              fov={43}
              rotateTopLeftCompass
              labels={[
                { id: 'dir-e', text: 'East', position: [5.8, 0.35, 0], dotColor: '#d97706', active: isSolved && curStep.highlightDir === 'East', variant: 'compass' },
                { id: 'dir-w', text: 'West', position: [-5.6, 0.35, 0], dotColor: '#475569', active: isSolved && curStep.highlightDir === 'West', variant: 'compass' },
                { id: 'dir-n', text: 'North', position: [0, 0.35, -5.8], dotColor: '#dc2626', active: isSolved && curStep.highlightDir === 'North', variant: 'compass' },
                { id: 'dir-s', text: 'South', position: [0, 0.35, 5.8], dotColor: '#2563eb', active: isSolved && curStep.highlightDir === 'South', variant: 'compass' },
                { id: 'sun', text: 'Rising Sun', position: [12.5, 5.3, 0], dotColor: '#f59e0b', variant: 'muted' },
              ]}
              overlayTopLeft={
                <div className="rounded-full bg-white/95 p-1 shadow-sm border border-slate-200/90">
                  <CompassRoseBadge size={54} highlight={isSolved ? curStep.highlightDir : null} />
                </div>
              }
              overlayTopRight={
                curStep.requiresTurn ? (
                  <div className="rounded-xl bg-white/95 border border-slate-200/90 px-3 py-2 shadow-sm flex flex-col gap-1.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                      <RotateCw size={13} className="text-amber-600" />
                      Turn Manu to face
                    </span>
                    <div className="grid grid-cols-4 gap-1.5">
                      {(['East', 'North', 'West', 'South'] as FacingDir[]).map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => handleTurnManu(d)}
                          className={`min-h-[34px] px-2.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                            manuFacing === d
                              ? 'bg-amber-400 border-amber-500 text-slate-950'
                              : 'bg-white hover:bg-amber-50 border-slate-200 text-slate-700'
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : undefined
              }
            />
          </div>

          <div
            className={`shrink-0 ${
              curStep.options.length === 2
                ? 'grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl mx-auto w-full'
                : 'grid grid-cols-2 sm:grid-cols-4 gap-2.5 w-full'
            }`}
          >
            {curStep.options.map((opt) => {
              const picked = currentPick === opt;
              const isRight = opt === curStep.correct;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handlePickOption(opt)}
                  className={`min-h-[48px] px-4 py-2.5 rounded-xl border font-semibold text-[15px] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    picked && isRight
                      ? 'bg-emerald-600 border-emerald-700 text-white'
                      : picked
                      ? 'bg-rose-500 border-rose-600 text-white'
                      : 'bg-white hover:bg-blue-50/90 hover:border-blue-300 border-slate-200 text-slate-800'
                  }`}
                >
                  {picked && (
                    isRight ? (
                      <CheckCircle2 size={17} className="shrink-0" />
                    ) : (
                      <AlertCircle size={17} className="shrink-0" />
                    )
                  )}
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

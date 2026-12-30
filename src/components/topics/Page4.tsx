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
import {
  ThreeWorldCanvas,
  createGroundCompassDisc,
} from './ThreeWorldCanvas';

type FocusKey = 'window' | 'bed' | 'cupboard' | 'table' | 'rug';

interface RoomQuestion {
  id: string;
  focusId: FocusKey;
  label: string;
  question: string;
  accepted: string[];
  preferred: string;
  options: string[];
  clue: string;
  isBonus?: boolean;
}

const ROOM_QUESTIONS: RoomQuestion[] = [
  {
    id: 'window',
    focusId: 'window',
    label: 'Window',
    question: 'Write the direction of the Window in relation to the girl.',
    accepted: ['North'],
    preferred: 'North',
    options: ['North', 'East', 'South', 'West'],
    clue: 'The window and study desk sit on the North wall behind her!',
  },
  {
    id: 'bed',
    focusId: 'bed',
    label: 'Bed',
    question: 'Write the direction of the Bed in relation to the girl.',
    accepted: ['East'],
    preferred: 'East',
    options: ['North', 'East', 'South', 'West'],
    clue: 'The green-quilt bed is along the East (right) wall!',
  },
  {
    id: 'cupboard',
    focusId: 'cupboard',
    label: 'Cupboard',
    question: 'Write the direction of the Cupboard in relation to the girl.',
    accepted: ['North-West', 'North'],
    preferred: 'North-West',
    options: ['North-West', 'North-East', 'South-West', 'South-East'],
    clue: 'Between the North and West walls is North-West!',
  },
  {
    id: 'table',
    focusId: 'table',
    label: 'Bedside table',
    question: 'Write the direction of the Bedside table in relation to the girl.',
    accepted: ['South-East', 'South'],
    preferred: 'South-East',
    options: ['North-West', 'North-East', 'South-West', 'South-East'],
    clue: 'The bottom-right corner between South and East is South-East!',
  },
  {
    id: 'bonus-rug',
    focusId: 'rug',
    label: 'Pink Rug',
    question: 'In which corner of the room is the pink round rug placed?',
    accepted: ['South-West'],
    preferred: 'South-West',
    options: ['North-West', 'North-East', 'South-West', 'South-East'],
    clue: 'Look at the highlighted pink rug in the bottom-left corner between South and West!',
    isBonus: true,
  },
  {
    id: 'bonus-cupboard-walls',
    focusId: 'cupboard',
    label: 'Corner Walls',
    question: 'The teal Cupboard stands in the corner where which two walls meet?',
    accepted: ['North and West'],
    preferred: 'North and West',
    options: ['North and East', 'North and West', 'South and East', 'South and West'],
    clue: 'Look at the top-left corner where the Cupboard sits!',
    isBonus: true,
  },
  {
    id: 'bonus-opposite-bed',
    focusId: 'bed',
    label: 'Opposite Bed',
    question: 'Which direction is directly opposite to the Bed (East wall)?',
    accepted: ['West'],
    preferred: 'West',
    options: ['North', 'East', 'South', 'West'],
    clue: 'The Bed is on the East wall — straight across from East is West!',
    isBonus: true,
  },
  {
    id: 'bonus-table-to-window',
    focusId: 'window',
    label: 'Table to Window',
    question: 'If the girl walks from the Bedside table toward the Window wall, which main direction is she moving?',
    accepted: ['North'],
    preferred: 'North',
    options: ['North', 'East', 'South', 'West'],
    clue: 'The Window sits on the top (North) wall of the room!',
    isBonus: true,
  },
];

const INITIAL_CAMERA = {
  position: [-0.4, 9.8, 9.2] as [number, number, number],
  target: [0, 0.4, -0.2] as [number, number, number],
};

export const Page4: React.FC = () => {
  const { markCompleted, revealAnswers, nextTopic, prevTopic } = useAppContext();

  const [slide, setSlide] = useState(1); // 1: Intro, 2..5: 4 room items
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [coachMood, setCoachMood] = useState<MascotMood>('wave');
  const [coachTone, setCoachTone] = useState<'neutral' | 'success' | 'error'>('neutral');
  const [coachMsg, setCoachMsg] = useState(
    'Tap Start Activity to find each room object in relation to the girl.'
  );

  const curQ = slide > 1 ? ROOM_QUESTIONS[slide - 2] : ROOM_QUESTIONS[0];
  const effectiveAnswer = revealAnswers || showAnswer;
  const isSolved = curQ.accepted.includes(answers[curQ.id] ?? '') || effectiveAnswer;

  const activeItemRef = useRef<FocusKey>('window');
  activeItemRef.current = curQ.focusId;

  const completedSlides: number[] = [];
  if (slide > 1) completedSlides.push(1);
  ROOM_QUESTIONS.forEach((q, idx) => {
    if (q.accepted.includes(answers[q.id] ?? '')) completedSlides.push(idx + 2);
  });

  const allDone = ROOM_QUESTIONS.filter((q) => !q.isBonus).every((q) =>
    q.accepted.includes(answers[q.id] ?? '')
  );
  useEffect(() => {
    if (allDone) markCompleted('page-4');
  }, [allDone, markCompleted]);

  const goToSlide = (target: number) => {
    setSlide(target);
    setShowClue(false);
    setShowAnswer(false);
    playMapSound('click');
    if (target === 1) {
      setCoachMood('wave');
      setCoachTone('neutral');
      setCoachMsg('Tap Start Activity to find each room object in relation to the girl.');
    } else {
      const q = ROOM_QUESTIONS[target - 2];
      const solved = q.accepted.includes(answers[q.id] ?? '');
      setCoachMood(solved ? 'dance' : 'curious');
      setCoachTone(solved ? 'success' : 'neutral');
      setCoachMsg(
        solved
          ? `Yes! The ${q.label} is ${answers[q.id]}.`
          : `Check the highlighted ${q.label} in the 3D room.`
      );
    }
  };

  const handlePickOption = (opt: string) => {
    setAnswers((prev) => ({ ...prev, [curQ.id]: opt }));
    if (curQ.accepted.includes(opt)) {
      playMapSound('win');
      setCoachMood('dance');
      setCoachTone('success');
      setCoachMsg(`Yes! The ${curQ.label} is in the ${opt} direction!`);
    } else {
      playMapSound('error');
      setCoachMood('sad');
      setCoachTone('error');
      setCoachMsg(`Not ${opt}. Hint: ${curQ.clue}`);
    }
  };

  const handlePick3D = (interactId: string) => {
    const idx = ROOM_QUESTIONS.findIndex((q) => q.id === interactId);
    if (idx !== -1) goToSlide(idx + 2);
  };

  const handleReset = () => {
    setShowClue(false);
    setShowAnswer(false);
    if (slide === 1) {
      setAnswers({});
      setCoachMood('wave');
      setCoachTone('neutral');
      setCoachMsg('Room map reset! Find all 4 objects in relation to the girl.');
    } else {
      setAnswers((prev) => {
        const copy = { ...prev };
        delete copy[curQ.id];
        return copy;
      });
      setCoachMood('curious');
      setCoachTone('neutral');
      setCoachMsg(`Slide reset! Pick the direction of the ${curQ.label}.`);
    }
  };

  const initThreeScene = ({
    scene,
    maxAnisotropy,
  }: {
    scene: THREE.Scene;
    maxAnisotropy: number;
  }) => {
    const outerFloor = new THREE.Mesh(
      new THREE.CylinderGeometry(32, 32, 0.3, 40),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.95 })
    );
    outerFloor.position.y = -0.18;
    outerFloor.receiveShadow = true;
    scene.add(outerFloor);

    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 0.14, 7.2),
      new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.65 })
    );
    floor.receiveShadow = true;
    scene.add(floor);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
    const northWall = new THREE.Mesh(new THREE.BoxGeometry(8.2, 2.5, 0.2), wallMat);
    northWall.position.set(0, 1.25, -3.5);
    northWall.receiveShadow = true;
    const westWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.5, 7.2), wallMat);
    westWall.position.set(-4.0, 1.25, 0);
    westWall.receiveShadow = true;
    const eastWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.5, 7.2), wallMat);
    eastWall.position.set(4.0, 1.25, 0);
    eastWall.receiveShadow = true;
    const southCurb = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 0.25, 0.2),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.7 })
    );
    southCurb.position.set(0, 0.125, 3.5);
    scene.add(northWall, westWall, eastWall, southCurb);

    const girlGroup = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.65 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
    const legGeo = new THREE.CylinderGeometry(0.08, 0.075, 0.45, 12);
    const gLegL = new THREE.Mesh(legGeo, skinMat);
    gLegL.position.set(-0.11, 0.3, 0);
    const gLegR = new THREE.Mesh(legGeo, skinMat);
    gLegR.position.set(0.11, 0.3, 0);
    const skirt = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.78, 16),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.55 })
    );
    skirt.position.y = 0.88;
    skirt.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 18), skinMat);
    head.position.y = 1.46;
    head.castShadow = true;
    const hairBun = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 14), darkMat);
    hairBun.position.set(0, 1.5, -0.05);
    const eyeGeo = new THREE.SphereGeometry(0.03, 10, 10);
    const eyeL = new THREE.Mesh(eyeGeo, darkMat);
    eyeL.position.set(-0.08, 1.48, 0.21);
    const eyeR = new THREE.Mesh(eyeGeo, darkMat);
    eyeR.position.set(0.08, 1.48, 0.21);
    girlGroup.add(gLegL, gLegR, skirt, head, hairBun, eyeL, eyeR);
    scene.add(girlGroup);

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.6 });
    const winGroup = new THREE.Group();
    winGroup.userData.interactId = 'window';
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.1, 0.14), frameMat);
    winFrame.position.set(0.2, 1.7, -3.38);
    const winPane = new THREE.Mesh(
      new THREE.BoxGeometry(1.86, 0.88, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.18, metalness: 0.05 })
    );
    winPane.position.set(0.2, 1.7, -3.36);
    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.1, 0.9), frameMat);
    deskTop.position.set(0.2, 0.85, -2.75);
    deskTop.castShadow = true;
    const deskLegL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.85, 0.78), frameMat);
    deskLegL.position.set(-0.55, 0.425, -2.75);
    const deskLegR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.85, 0.78), frameMat);
    deskLegR.position.set(0.95, 0.425, -2.75);
    winGroup.add(winFrame, winPane, deskTop, deskLegL, deskLegR);
    scene.add(winGroup);

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.68 });
    const bedGroup = new THREE.Group();
    bedGroup.position.set(2.8, 0.07, -0.35);
    bedGroup.userData.interactId = 'bed';
    const bedBase = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.46, 2.75), woodMat);
    bedBase.position.y = 0.23;
    bedBase.castShadow = true;
    const mattress = new THREE.Mesh(
      new THREE.BoxGeometry(1.64, 0.22, 2.6),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.75 })
    );
    mattress.position.y = 0.56;
    mattress.castShadow = true;
    const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.05, 0.14), woodMat);
    headboard.position.set(0, 0.52, -1.32);
    headboard.castShadow = true;
    const pillow = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.16, 0.46),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 })
    );
    pillow.position.set(0, 0.74, -0.96);
    bedGroup.add(bedBase, mattress, headboard, pillow);
    scene.add(bedGroup);

    const cupGroup = new THREE.Group();
    cupGroup.position.set(-2.95, 0.07, -2.6);
    cupGroup.userData.interactId = 'cupboard';
    const cupBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 2.1, 1.0),
      new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.52 })
    );
    cupBody.position.y = 1.05;
    cupBody.castShadow = true;
    const cupPanelMat = new THREE.MeshStandardMaterial({ color: 0x14b8a6, roughness: 0.48 });
    const cupDoorL = new THREE.Mesh(new THREE.BoxGeometry(0.64, 1.85, 0.04), cupPanelMat);
    cupDoorL.position.set(-0.36, 1.05, 0.51);
    const cupDoorR = new THREE.Mesh(new THREE.BoxGeometry(0.64, 1.85, 0.04), cupPanelMat);
    cupDoorR.position.set(0.36, 1.05, 0.51);
    const handleMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.35 });
    const handleL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.05), handleMat);
    handleL.position.set(-0.1, 1.05, 0.54);
    const handleR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.05), handleMat);
    handleR.position.set(0.1, 1.05, 0.54);
    cupGroup.add(cupBody, cupDoorL, cupDoorR, handleL, handleR);
    scene.add(cupGroup);

    const tableGroup = new THREE.Group();
    tableGroup.position.set(2.9, 0.07, 2.35);
    tableGroup.userData.interactId = 'table';
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.68, 0.95), woodMat);
    tableTop.position.y = 0.34;
    tableTop.castShadow = true;
    const bottle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.11, 0.36, 14),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.22, metalness: 0.05 })
    );
    bottle.position.set(-0.16, 0.86, 0);
    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.065, 0.2, 14),
      new THREE.MeshStandardMaterial({
        color: 0xbae6fd,
        roughness: 0.14,
        transparent: true,
        opacity: 0.82,
      })
    );
    glass.position.set(0.18, 0.78, 0.08);
    tableGroup.add(tableTop, bottle, glass);
    scene.add(tableGroup);

    const rug = new THREE.Mesh(
      new THREE.CylinderGeometry(1.0, 1.0, 0.03, 28),
      new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.9 })
    );
    rug.position.set(-2.3, 0.09, 2.0);
    rug.receiveShadow = true;
    scene.add(rug);

    const compass = createGroundCompassDisc(maxAnisotropy);
    compass.position.set(-5.7, 0.03, 3.2);
    compass.scale.setScalar(1.05);
    scene.add(compass);

    const focusRing = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.18, 32),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide })
    );
    focusRing.rotation.x = -Math.PI / 2;
    scene.add(focusRing);

    const ringPos: Record<FocusKey, [number, number]> = {
      window: [0.2, -2.75],
      bed: [2.8, -0.35],
      cupboard: [-2.95, -2.6],
      table: [2.9, 2.35],
      rug: [-2.3, 2.0],
    };

    return {
      update: () => {
        const [rx, rz] = ringPos[activeItemRef.current];
        focusRing.position.set(rx, 0.11, rz);
      },
    };
  };

  const totalSlides = ROOM_QUESTIONS.length + 1;
  const currentPick = effectiveAnswer ? curQ.preferred : answers[curQ.id];
  const dockAction =
    slide === 1
      ? { label: 'Start Activity', onClick: () => goToSlide(2) }
      : slide < totalSlides
      ? { label: 'Next Slide', onClick: () => goToSlide(slide + 1) }
      : { label: 'Next Page', onClick: nextTopic };

  const compassHighlight =
    isSolved && (curQ.preferred === 'North' || curQ.preferred === 'East')
      ? (curQ.preferred as 'North' | 'East')
      : null;

  return (
    <LessonStage>
      <LessonTopBar
        sectionLabel="Map of a Room"
        partLabel="Part 1"
        subtitle="Directions from the Girl"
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
        clueText={curQ.clue}
        showAnswer={effectiveAnswer}
        onToggleAnswer={() => {
          setShowAnswer((s) => !s);
          setShowClue(false);
        }}
        answerText={`${curQ.label} → ${curQ.preferred}`}
        onReset={handleReset}
      />

      {slide === 1 ? (
        <OpenIntroCanvas
          mood="wave"
          kicker="Map of a Room · Book p. 172"
          headline={
            <>
              Write the directions of items in <span className="text-blue-600">a 3D room</span>
            </>
          }
          body="Look at the girl standing at the centre of the room. Use the compass rose to identify the direction of the Window, Bed, Cupboard, and Bedside table."
          visual={<CompassRoseBadge size={115} />}
        />
      ) : (
        <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
          <QuestionHeader isBonus={curQ.isBonus} className="text-[19px] sm:text-[21px]">
            {curQ.question}
          </QuestionHeader>

          <div className="flex-1 min-h-0 w-full overflow-hidden">
            <ThreeWorldCanvas
              onInit={initThreeScene}
              initialCamera={INITIAL_CAMERA}
              onPickObject={handlePick3D}
              fov={43}
              rotateTopLeftCompass
              renderTrigger={`${slide}-${curQ.id}-${isSolved}`}
              skyColor={0xe2e8f0}
              labels={[
                { id: 'r-win', text: 'Window', position: [0.2, 2.35, -3.1], active: curQ.focusId === 'window', onClick: () => goToSlide(2) },
                { id: 'r-bed', text: 'Bed', position: [2.8, 1.3, -0.35], active: curQ.focusId === 'bed', onClick: () => goToSlide(3) },
                { id: 'r-cup', text: 'Cupboard', position: [-2.95, 2.45, -2.6], active: curQ.focusId === 'cupboard', onClick: () => goToSlide(4) },
                { id: 'r-tbl', text: 'Bedside table', position: [2.9, 1.4, 2.35], active: curQ.focusId === 'table', onClick: () => goToSlide(5) },
                { id: 'r-rug', text: 'Pink Rug', position: [-2.3, 0.45, 2.0], active: curQ.focusId === 'rug', variant: curQ.focusId === 'rug' ? 'default' : 'muted' },
                { id: 'r-girl', text: 'Girl', position: [0, 1.95, 0], dotColor: '#f43f5e', variant: 'muted' },
                { id: 'r-n', text: 'North', position: [0, 0.25, -4.8], dotColor: '#dc2626', active: isSolved && curQ.preferred === 'North', variant: 'compass' },
                { id: 'r-s', text: 'South', position: [0, 0.25, 4.7], dotColor: '#2563eb', active: isSolved && curQ.preferred === 'South', variant: 'compass' },
                { id: 'r-e', text: 'East', position: [5.3, 0.25, 0], dotColor: '#d97706', active: isSolved && curQ.preferred === 'East', variant: 'compass' },
                { id: 'r-w', text: 'West', position: [-5.3, 0.25, 0], dotColor: '#475569', active: isSolved && curQ.preferred === 'West', variant: 'compass' },
              ]}
              overlayTopLeft={
                <div className="rounded-full bg-white/95 p-1 shadow-sm border border-slate-200/90">
                  <CompassRoseBadge size={54} highlight={compassHighlight} />
                </div>
              }
              overlayTopRight={
                !curQ.isBonus ? (
                  <div className="rounded-xl bg-white/95 border border-slate-200/90 p-1 shadow-sm flex items-center gap-1">
                    {ROOM_QUESTIONS.slice(0, 4).map((item, idx) => {
                      const solved = item.accepted.includes(answers[item.id] ?? '');
                      const active = idx === slide - 2;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => goToSlide(idx + 2)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1 ${
                            active
                              ? 'bg-blue-600 text-white'
                              : solved
                              ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                              : 'text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <span>{item.label}</span>
                          {solved && !active && <CheckCircle2 size={12} className="text-emerald-600 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                ) : undefined
              }
            />
          </div>

          <div className="shrink-0 grid grid-cols-2 sm:grid-cols-4 gap-2.5 w-full">
            {curQ.options.map((opt) => {
              const picked = currentPick === opt;
              const ok = curQ.accepted.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handlePickOption(opt)}
                  className={`min-h-[48px] px-4 py-2.5 rounded-xl border font-semibold text-[15px] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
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

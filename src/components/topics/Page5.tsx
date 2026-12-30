import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { AlertCircle, CheckCircle2, Wand2 } from 'lucide-react';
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

type DirSlot = 'North' | 'East' | 'South' | 'West';
type FurnitureKind = 'bed' | 'desk' | 'cupboard' | 'sofa' | 'bookshelf' | 'plant';

const FURNITURE_CATALOG: Array<{ id: FurnitureKind; label: string }> = [
  { id: 'bed', label: 'Cozy Bed' },
  { id: 'desk', label: 'Study Desk' },
  { id: 'cupboard', label: 'Cupboard' },
  { id: 'sofa', label: 'Sofa Seat' },
  { id: 'bookshelf', label: 'Bookshelf' },
  { id: 'plant', label: 'Plant Pot' },
];

const SLOTS: DirSlot[] = ['East', 'West', 'North', 'South'];

interface RoomBonusStep {
  id: string;
  question: string;
  options: string[];
  correct: string;
  highlightDir: DirSlot;
  clue: string;
}

const BONUS_STEPS: RoomBonusStep[] = [
  {
    id: 'bonus-opp-east',
    question: 'You stand at the centre of your room facing East. Which wall is right behind you?',
    options: ['North wall', 'South wall', 'East wall', 'West wall'],
    correct: 'West wall',
    highlightDir: 'West',
    clue: 'West is always directly opposite East!',
  },
  {
    id: 'bonus-right-north',
    question: 'Turn to face the North wall of your room. Which wall is to your right hand?',
    options: ['North wall', 'South wall', 'East wall', 'West wall'],
    correct: 'East wall',
    highlightDir: 'East',
    clue: 'When facing North, East is on your right and West is on your left.',
  },
  {
    id: 'bonus-arrow-why',
    question: 'Why do we draw a direction arrow (compass) on a room map?',
    options: [
      'To show North, South, East, and West',
      'To count the chairs and tables',
      'To colour the walls',
      'To measure the room height',
    ],
    correct: 'To show North, South, East, and West',
    highlightDir: 'North',
    clue: 'A direction arrow tells anyone reading your map which way is North, South, East, and West!',
  },
];

const INITIAL_CAMERA = {
  position: [-0.4, 9.8, 9.4] as [number, number, number],
  target: [0, 0.4, -0.1] as [number, number, number],
};

export const Page5: React.FC = () => {
  const { markCompleted, revealAnswers, nextTopic, prevTopic, pendingSlideJump } = useAppContext();

  const [slide, setSlide] = useState(1); // 1: Intro, 2: Build room, 3..6: East, West, North, South check
  const [activeSlot, setActiveSlot] = useState<DirSlot>('East');
  const [roomLayout, setRoomLayout] = useState<Partial<Record<DirSlot, FurnitureKind>>>({
    North: 'desk',
    East: 'bed',
  });
  const [quizAnswers, setQuizAnswers] = useState<Partial<Record<DirSlot, FurnitureKind>>>({});
  const [bonusAnswers, setBonusAnswers] = useState<Record<string, string>>({});
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [coachMood, setCoachMood] = useState<MascotMood>('wave');
  const [coachTone, setCoachTone] = useState<'neutral' | 'success' | 'error'>('neutral');
  const [coachMsg, setCoachMsg] = useState(
    'Tap Start Activity to build your 3D room map and check each direction.'
  );

  const layoutRef = useRef(roomLayout);
  layoutRef.current = roomLayout;
  const activeSlotRef = useRef<DirSlot>(activeSlot);
  activeSlotRef.current = activeSlot;
  const slideRef = useRef(slide);
  slideRef.current = slide;

  const effectiveAnswer = revealAnswers || showAnswer;
  const allPlaced = SLOTS.every((s) => Boolean(roomLayout[s]));
  const currentQuizSlot = slide >= 3 && slide <= 6 ? SLOTS[slide - 3] : null;
  const currentBonus = slide >= 7 ? BONUS_STEPS[slide - 7] : null;
  const isQuizSolved = Boolean(
    (currentQuizSlot &&
      (quizAnswers[currentQuizSlot] === roomLayout[currentQuizSlot] || effectiveAnswer)) ||
      (currentBonus && (bonusAnswers[currentBonus.id] === currentBonus.correct || effectiveAnswer))
  );

  const completedSlides: number[] = [];
  if (slide > 1) completedSlides.push(1);
  if (allPlaced) completedSlides.push(2);
  SLOTS.forEach((s, idx) => {
    if (roomLayout[s] && quizAnswers[s] === roomLayout[s]) completedSlides.push(idx + 3);
  });
  BONUS_STEPS.forEach((b, idx) => {
    if (bonusAnswers[b.id] === b.correct) completedSlides.push(idx + 7);
  });

  const allDone = allPlaced && SLOTS.every((s) => quizAnswers[s] === roomLayout[s]);
  useEffect(() => {
    if (allDone) markCompleted('page-5');
  }, [allDone, markCompleted]);

  const goToSlide = (target: number) => {
    const isSlideJump =
      pendingSlideJump?.topicId === 'page-5' && pendingSlideJump.slide === target;
    if (target >= 3 && target <= 6 && !allPlaced) {
      if (isSlideJump) {
        setRoomLayout((prev) => ({
          East: prev.East ?? 'bed',
          West: prev.West ?? 'cupboard',
          North: prev.North ?? 'desk',
          South: prev.South ?? 'sofa',
        }));
      } else {
        playMapSound('error');
        setCoachMood('thinking');
        setCoachTone('error');
        setCoachMsg('First place an item on East, West, North, and South (or tap Auto-Fill).');
        return;
      }
    }
    setSlide(target);
    setShowClue(false);
    setShowAnswer(false);
    playMapSound('click');
    if (target === 1) {
      setCoachMood('wave');
      setCoachTone('neutral');
      setCoachMsg('Tap Start Activity to build your 3D room map and check each direction.');
    } else if (target === 2) {
      setCoachMood('curious');
      setCoachTone('neutral');
      setCoachMsg('Pick a wall direction and place a piece of furniture in your 3D room.');
    } else if (target >= 3 && target <= 6) {
      const slot = SLOTS[target - 3];
      setActiveSlot(slot);
      const solved = quizAnswers[slot] === roomLayout[slot];
      setCoachMood(solved ? 'dance' : 'curious');
      setCoachTone(solved ? 'success' : 'neutral');
      setCoachMsg(
        solved
          ? `${slot} side verified!`
          : `Check the compass and pick the object placed in the ${slot} direction.`
      );
    } else {
      const b = BONUS_STEPS[target - 7];
      const solved = bonusAnswers[b.id] === b.correct;
      setCoachMood(solved ? 'dance' : 'curious');
      setCoachTone(solved ? 'success' : 'neutral');
      setCoachMsg(solved ? `Solved! ${b.clue}` : 'Use the compass around the room to answer this bonus question!');
    }
  };

  const handleAssignItem = (kind: FurnitureKind) => {
    setRoomLayout((prev) => ({ ...prev, [activeSlot]: kind }));
    playMapSound('hop');
    const nextEmpty = SLOTS.find((s) => s !== activeSlot && !roomLayout[s]);
    if (nextEmpty) setActiveSlot(nextEmpty);
    setCoachMood('happy');
    setCoachTone('success');
    setCoachMsg(
      `Placed ${FURNITURE_CATALOG.find((f) => f.id === kind)?.label} on the ${activeSlot} wall!`
    );
  };

  const handleAutoFill = () => {
    setRoomLayout({
      East: 'bed',
      West: 'cupboard',
      North: 'desk',
      South: 'sofa',
    });
    playMapSound('match');
    setCoachMood('happy');
    setCoachTone('success');
    setCoachMsg('Sample 3D room filled! Press Next Slide to check East, West, North, and South.');
  };

  const handleAnswerQuiz = (kind: FurnitureKind) => {
    if (!currentQuizSlot) return;
    setQuizAnswers((prev) => ({ ...prev, [currentQuizSlot]: kind }));
    if (roomLayout[currentQuizSlot] === kind) {
      playMapSound('win');
      setCoachMood('dance');
      setCoachTone('success');
      setCoachMsg(
        `Right! Your ${FURNITURE_CATALOG.find((f) => f.id === kind)?.label} is placed to the ${currentQuizSlot}.`
      );
    } else {
      playMapSound('error');
      setCoachMood('sad');
      setCoachTone('error');
      setCoachMsg(`Look at the ${currentQuizSlot} side of your 3D room and try again.`);
    }
  };

  const handlePick3D = (interactId: string) => {
    if (
      slide === 2 &&
      (interactId === 'North' || interactId === 'East' || interactId === 'South' || interactId === 'West')
    ) {
      setActiveSlot(interactId);
      playMapSound('click');
    }
  };

  const handleAnswerBonus = (opt: string) => {
    if (!currentBonus) return;
    setBonusAnswers((prev) => ({ ...prev, [currentBonus.id]: opt }));
    if (opt === currentBonus.correct) {
      playMapSound('win');
      setCoachMood('dance');
      setCoachTone('success');
      setCoachMsg(`Correct! ${currentBonus.clue}`);
    } else {
      playMapSound('error');
      setCoachMood('sad');
      setCoachTone('error');
      setCoachMsg(`Not ${opt}. Hint: ${currentBonus.clue}`);
    }
  };

  const handleReset = () => {
    setShowClue(false);
    setShowAnswer(false);
    if (slide <= 2) {
      setRoomLayout({});
      setQuizAnswers({});
      setBonusAnswers({});
      setActiveSlot('East');
      setCoachMood('curious');
      setCoachTone('neutral');
      setCoachMsg('Room cleared! Place one item in each direction.');
    } else if (currentQuizSlot) {
      setQuizAnswers((prev) => {
        const copy = { ...prev };
        delete copy[currentQuizSlot];
        return copy;
      });
      setCoachMood('curious');
      setCoachTone('neutral');
      setCoachMsg(`Slide reset! Check the ${currentQuizSlot} side of your room.`);
    } else if (currentBonus) {
      setBonusAnswers((prev) => {
        const copy = { ...prev };
        delete copy[currentBonus.id];
        return copy;
      });
      setCoachMood('curious');
      setCoachTone('neutral');
      setCoachMsg('Slide reset! Try this bonus question again.');
    }
  };

  const initThreeScene = ({
    scene,
    maxAnisotropy,
  }: {
    scene: THREE.Scene;
    maxAnisotropy: number;
  }) => {
    const outer = new THREE.Mesh(
      new THREE.CylinderGeometry(32, 32, 0.3, 40),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.95 })
    );
    outer.position.y = -0.18;
    outer.receiveShadow = true;
    scene.add(outer);

    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 0.14, 7.6),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65 })
    );
    floor.receiveShadow = true;
    scene.add(floor);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
    const northW = new THREE.Mesh(new THREE.BoxGeometry(8.2, 2.3, 0.18), wallMat);
    northW.position.set(0, 1.15, -3.7);
    northW.receiveShadow = true;
    const westW = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.3, 7.6), wallMat);
    westW.position.set(-4.0, 1.15, 0);
    westW.receiveShadow = true;
    const eastW = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.3, 7.6), wallMat);
    eastW.position.set(4.0, 1.15, 0);
    eastW.receiveShadow = true;
    const southCurb = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 0.22, 0.18),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.7 })
    );
    southCurb.position.set(0, 0.11, 3.7);
    scene.add(northW, westW, eastW, southCurb);

    const meGroup = new THREE.Group();
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.65 });
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.28, 0.85, 16),
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.5 })
    );
    body.position.y = 0.48;
    body.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 18), skinMat);
    head.position.y = 1.12;
    head.castShadow = true;
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.25, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
      darkMat
    );
    hair.position.set(0, 1.14, -0.02);
    hair.rotation.x = -0.15;
    const eyeGeo = new THREE.SphereGeometry(0.03, 10, 10);
    const eyeL = new THREE.Mesh(eyeGeo, darkMat);
    eyeL.position.set(-0.08, 1.14, 0.21);
    const eyeR = new THREE.Mesh(eyeGeo, darkMat);
    eyeR.position.set(0.08, 1.14, 0.21);
    meGroup.add(body, head, hair, eyeL, eyeR);
    scene.add(meGroup);

    const compass = createGroundCompassDisc(maxAnisotropy);
    compass.position.set(-5.6, 0.03, 3.2);
    compass.scale.setScalar(1.05);
    scene.add(compass);

    const sharedWoodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.65 });
    const buildFurnitureGroup = (kind: FurnitureKind) => {
      const g = new THREE.Group();
      const wood = sharedWoodMat;
      if (kind === 'bed') {
        const b = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.35, 2.0), wood);
        b.position.y = 0.18;
        b.castShadow = true;
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(1.38, 0.18, 1.85),
          new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.72 })
        );
        m.position.y = 0.44;
        m.castShadow = true;
        const p = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 0.14, 0.38),
          new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 })
        );
        p.position.set(0, 0.58, -0.68);
        g.add(b, m, p);
      } else if (kind === 'desk') {
        const top = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.1, 0.85), wood);
        top.position.y = 0.78;
        top.castShadow = true;
        const l1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.78, 0.72), wood);
        l1.position.set(-0.68, 0.39, 0);
        const l2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.78, 0.72), wood);
        l2.position.set(0.68, 0.39, 0);
        const lamp = new THREE.Mesh(
          new THREE.ConeGeometry(0.16, 0.25, 12),
          new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })
        );
        lamp.position.set(0.45, 0.96, 0);
        g.add(top, l1, l2, lamp);
      } else if (kind === 'cupboard') {
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(1.4, 1.85, 0.85),
          new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.55 })
        );
        box.position.y = 0.925;
        box.castShadow = true;
        const doorMat = new THREE.MeshStandardMaterial({ color: 0x14b8a6, roughness: 0.48 });
        const d1 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.62, 0.04), doorMat);
        d1.position.set(-0.34, 0.92, 0.43);
        const d2 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.62, 0.04), doorMat);
        d2.position.set(0.34, 0.92, 0.43);
        g.add(box, d1, d2);
      } else if (kind === 'sofa') {
        const seat = new THREE.Mesh(
          new THREE.BoxGeometry(1.65, 0.42, 0.85),
          new THREE.MeshStandardMaterial({ color: 0x6366f1, roughness: 0.78 })
        );
        seat.position.y = 0.21;
        seat.castShadow = true;
        const back = new THREE.Mesh(
          new THREE.BoxGeometry(1.65, 0.55, 0.2),
          new THREE.MeshStandardMaterial({ color: 0x4f46e5, roughness: 0.78 })
        );
        back.position.set(0, 0.62, -0.32);
        back.castShadow = true;
        g.add(seat, back);
      } else if (kind === 'bookshelf') {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.65, 0.45), wood);
        frame.position.y = 0.825;
        frame.castShadow = true;
        const shelfBooks = new THREE.Mesh(
          new THREE.BoxGeometry(1.15, 0.28, 0.36),
          new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.6 })
        );
        shelfBooks.position.set(0, 1.15, 0.08);
        g.add(frame, shelfBooks);
      } else {
        const pot = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.22, 0.45, 14),
          new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.7 })
        );
        pot.position.y = 0.225;
        pot.castShadow = true;
        const leaves = new THREE.Mesh(
          new THREE.SphereGeometry(0.48, 14, 12),
          new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65 })
        );
        leaves.position.y = 0.72;
        leaves.castShadow = true;
        g.add(pot, leaves);
      }
      return g;
    };

    const slotCoords: Record<DirSlot, [number, number]> = {
      North: [0, -2.55],
      East: [2.7, 0],
      South: [0, 2.55],
      West: [-2.7, 0],
    };
    const slotMeshes: Record<DirSlot, Partial<Record<FurnitureKind, THREE.Group>>> = {
      North: {},
      East: {},
      South: {},
      West: {},
    };
    const pads: Record<DirSlot, THREE.Mesh> = {} as Record<DirSlot, THREE.Mesh>;

    SLOTS.forEach((slot) => {
      const [sx, sz] = slotCoords[slot];
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 0.95, 0.06, 24),
        new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.6 })
      );
      pad.position.set(sx, 0.08, sz);
      pad.userData.interactId = slot;
      scene.add(pad);
      pads[slot] = pad;

      FURNITURE_CATALOG.forEach((item) => {
        const fg = buildFurnitureGroup(item.id);
        fg.position.set(sx, 0.09, sz);
        fg.userData.interactId = slot;
        fg.visible = false;
        scene.add(fg);
        slotMeshes[slot][item.id] = fg;
      });
    });

    return {
      update: () => {
        const curLayout = layoutRef.current;
        const curHighlight = activeSlotRef.current;
        const inBuild = slideRef.current === 2;
        SLOTS.forEach((slot) => {
          const chosen = curLayout[slot];
          (pads[slot].material as THREE.MeshStandardMaterial).color.setHex(
            inBuild && slot === curHighlight ? 0xfbbf24 : 0xdbeafe
          );
          FURNITURE_CATALOG.forEach((item) => {
            const grp = slotMeshes[slot][item.id];
            if (grp) grp.visible = chosen === item.id;
          });
        });
      },
    };
  };

  const clueText =
    slide === 2
      ? 'Select East, West, North, or South and place a piece of furniture on that side!'
      : currentBonus
      ? currentBonus.clue
      : `Look at the ${currentQuizSlot} side of your 3D room map.`;

  const answerText = currentBonus
    ? currentBonus.correct
    : currentQuizSlot && roomLayout[currentQuizSlot]
    ? `${currentQuizSlot}: ${FURNITURE_CATALOG.find((f) => f.id === roomLayout[currentQuizSlot])?.label}`
    : 'Place furniture in all 4 directions first.';

  const totalSlides = 6 + BONUS_STEPS.length;
  const dockAction =
    slide === 1
      ? { label: 'Start Activity', onClick: () => goToSlide(2) }
      : slide < totalSlides
      ? { label: 'Next Slide', onClick: () => goToSlide(slide + 1) }
      : { label: 'Next Page', onClick: nextTopic };

  const dirPinDot: Record<DirSlot, string> = {
    North: '#dc2626',
    East: '#d97706',
    South: '#2563eb',
    West: '#475569',
  };
  const dirPinPos: Record<DirSlot, [number, number, number]> = {
    North: [0, 0.25, -4.65],
    South: [0, 0.25, 4.65],
    East: [5.1, 0.25, 0],
    West: [-5.1, 0.25, 0],
  };

  return (
    <LessonStage>
      <LessonTopBar
        sectionLabel="Map of a Room"
        partLabel="Part 2"
        subtitle="Draw Your Own Room"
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
        clueText={clueText}
        showAnswer={effectiveAnswer}
        onToggleAnswer={() => {
          setShowAnswer((s) => !s);
          setShowClue(false);
        }}
        answerText={answerText}
        onReset={handleReset}
      />

      {slide === 1 ? (
        <OpenIntroCanvas
          mood="wave"
          kicker="Map of a Room · Book p. 173"
          headline={
            <>
              Make a drawing of <span className="text-blue-600">your room</span> in 3D
            </>
          }
          body="Make a drawing of your room and locate the direction in which different things have been placed in relation to you standing at the centre of the room. Make the direction arrow for your room."
          visual={<CompassRoseBadge size={115} />}
        />
      ) : (
        <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
          <QuestionHeader isBonus={Boolean(currentBonus)} className="text-[19px] sm:text-[21px]">
            {slide === 2
              ? 'Place one object in each direction (East, West, North, South) around you at the centre of the room.'
              : currentBonus
              ? currentBonus.question
              : `Write the name of the thing placed in the ${currentQuizSlot} direction.`}
          </QuestionHeader>

          <div className="flex-1 min-h-0 w-full overflow-hidden">
            <ThreeWorldCanvas
              onInit={initThreeScene}
              initialCamera={INITIAL_CAMERA}
              onPickObject={handlePick3D}
              fov={43}
              rotateTopLeftCompass
              renderTrigger={`${slide}-${activeSlot}-${isQuizSolved}-${JSON.stringify(roomLayout)}`}
              skyColor={0xe2e8f0}
              labels={[
                ...SLOTS.map((slot) => {
                  const placedLabel = roomLayout[slot]
                    ? FURNITURE_CATALOG.find((f) => f.id === roomLayout[slot])?.label
                    : '';
                  const showItemInLabel =
                    slide === 2 || (currentQuizSlot === slot && isQuizSolved);
                  return {
                    id: `slot-${slot.toLowerCase()}`,
                    text: showItemInLabel && placedLabel ? `${slot} · ${placedLabel}` : slot,
                    position: dirPinPos[slot],
                    dotColor: dirPinDot[slot],
                    active:
                      slide === 2
                        ? activeSlot === slot
                        : currentQuizSlot === slot || (Boolean(currentBonus) && isQuizSolved && currentBonus?.highlightDir === slot),
                    variant: 'compass' as const,
                    onClick: slide === 2 ? () => setActiveSlot(slot) : undefined,
                  };
                }),
                { id: 'slot-me', text: 'You', position: [0, 1.6, 0], dotColor: '#2563eb', variant: 'muted' },
              ]}
              overlayTopLeft={
                <div className="rounded-full bg-white/95 p-1 shadow-sm border border-slate-200/90">
                  <CompassRoseBadge
                    size={54}
                    highlight={
                      slide === 2
                        ? activeSlot
                        : currentBonus
                        ? isQuizSolved
                          ? currentBonus.highlightDir
                          : null
                        : isQuizSolved
                        ? currentQuizSlot
                        : null
                    }
                  />
                </div>
              }
              overlayTopRight={
                slide === 2 ? (
                  <div className="rounded-xl bg-white/95 border border-slate-200/90 p-1.5 shadow-sm flex items-center gap-1.5">
                    {SLOTS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => {
                          setActiveSlot(s);
                          playMapSound('click');
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors inline-flex items-center gap-1 ${
                          activeSlot === s
                            ? 'bg-blue-600 text-white'
                            : roomLayout[s]
                            ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span>{s}</span>
                        {roomLayout[s] && activeSlot !== s && (
                          <CheckCircle2 size={12} className="text-emerald-600 shrink-0" />
                        )}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={handleAutoFill}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 text-xs font-semibold cursor-pointer transition-colors"
                    >
                      <Wand2 size={12} />
                      <span>Auto-Fill</span>
                    </button>
                  </div>
                ) : currentBonus ? (
                  <div className="rounded-xl bg-white/95 border border-slate-200/90 px-3 py-1.5 shadow-sm text-xs font-semibold text-slate-700">
                    Use the room compass rose
                  </div>
                ) : (
                  <div className="rounded-xl bg-white/95 border border-slate-200/90 px-3 py-1.5 shadow-sm text-xs font-semibold text-slate-700">
                    Check {currentQuizSlot} side of your room
                  </div>
                )
              }
            />
          </div>

          {currentBonus ? (
            <div className="shrink-0 grid grid-cols-2 sm:grid-cols-4 gap-2.5 w-full">
              {currentBonus.options.map((opt) => {
                const picked =
                  (effectiveAnswer ? currentBonus.correct : bonusAnswers[currentBonus.id]) === opt;
                const isRight = opt === currentBonus.correct;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleAnswerBonus(opt)}
                    className={`min-h-[48px] px-4 py-2.5 rounded-xl border text-[15px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                      picked && isRight
                        ? 'bg-emerald-600 border-emerald-700 text-white'
                        : picked
                        ? 'bg-rose-500 border-rose-600 text-white'
                        : 'bg-white hover:bg-blue-50/90 hover:border-blue-300 border-slate-200 text-slate-800'
                    }`}
                  >
                    {picked &&
                      (isRight ? (
                        <CheckCircle2 size={17} className="shrink-0" />
                      ) : (
                        <AlertCircle size={17} className="shrink-0" />
                      ))}
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="shrink-0 grid grid-cols-3 sm:grid-cols-6 gap-2.5 w-full">
              {slide === 2
                ? FURNITURE_CATALOG.map((item) => {
                    const placedHere = roomLayout[activeSlot] === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleAssignItem(item.id)}
                        className={`min-h-[48px] px-3 py-2 rounded-xl border text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                          placedHere
                            ? 'bg-emerald-600 border-emerald-700 text-white'
                            : 'bg-white hover:bg-blue-50/90 hover:border-blue-300 border-slate-200 text-slate-800'
                        }`}
                      >
                        {placedHere && <CheckCircle2 size={15} className="shrink-0" />}
                        <span>{item.label}</span>
                      </button>
                    );
                  })
                : FURNITURE_CATALOG.map((item) => {
                    const picked = effectiveAnswer
                      ? roomLayout[currentQuizSlot!] === item.id
                      : quizAnswers[currentQuizSlot!] === item.id;
                    const isRight = roomLayout[currentQuizSlot!] === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleAnswerQuiz(item.id)}
                        className={`min-h-[48px] px-3 py-2 rounded-xl border text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                          picked && isRight
                            ? 'bg-emerald-600 border-emerald-700 text-white'
                            : picked
                            ? 'bg-rose-500 border-rose-600 text-white'
                            : 'bg-white hover:bg-blue-50/90 hover:border-blue-300 border-slate-200 text-slate-800'
                        }`}
                      >
                        {picked &&
                          (isRight ? (
                            <CheckCircle2 size={15} className="shrink-0" />
                          ) : (
                            <AlertCircle size={15} className="shrink-0" />
                          ))}
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
            </div>
          )}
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

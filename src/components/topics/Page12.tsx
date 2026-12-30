import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { AlertCircle, CheckCircle2, MapPin } from 'lucide-react';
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
import { CompassRoseBadge, playMapSound } from './MapSceneShared';
import {
  ThreeWorldCanvas,
  createStylizedTree,
} from './ThreeWorldCanvas';

interface ZooAnimalSpec {
  id: string;
  name: string;
  x: number;
  y: number;
  bodyColor: number;
  accentColor: number;
  kind: 'panda' | 'tortoise' | 'snake' | 'lion' | 'elephant' | 'leopard' | 'flamingo' | 'toucan' | 'monkey' | 'zebra' | 'deer' | 'croc' | 'giraffe';
}

const ZOO_ANIMALS: ZooAnimalSpec[] = [
  { id: 'panda', name: 'Panda', x: 1, y: 1, bodyColor: 0xffffff, accentColor: 0x0f172a, kind: 'panda' },
  { id: 'tortoise', name: 'Tortoise', x: 4, y: 1, bodyColor: 0x65a30d, accentColor: 0x365314, kind: 'tortoise' },
  { id: 'snake', name: 'Snake', x: 1, y: 4, bodyColor: 0x16a34a, accentColor: 0xfde047, kind: 'snake' },
  { id: 'lion', name: 'Lion', x: 3, y: 3, bodyColor: 0xf59e0b, accentColor: 0x92400e, kind: 'lion' },
  { id: 'elephant', name: 'Elephant', x: 6, y: 4, bodyColor: 0x94a3b8, accentColor: 0x64748b, kind: 'elephant' },
  { id: 'leopard', name: 'Leopard', x: 2, y: 6, bodyColor: 0xfacc15, accentColor: 0x78350f, kind: 'leopard' },
  { id: 'flamingo', name: 'Flamingo', x: 3, y: 10, bodyColor: 0xf472b6, accentColor: 0xdb2777, kind: 'flamingo' },
  { id: 'toucan', name: 'Toucan', x: 11, y: 11, bodyColor: 0x1e293b, accentColor: 0xf97316, kind: 'toucan' },
  { id: 'monkey', name: 'Monkey', x: 11, y: 3, bodyColor: 0x92400e, accentColor: 0xfdba74, kind: 'monkey' },
  { id: 'zebra', name: 'Zebra', x: 10, y: 9, bodyColor: 0xf8fafc, accentColor: 0x0f172a, kind: 'zebra' },
  { id: 'deer', name: 'Deer', x: 10, y: 6, bodyColor: 0xd97706, accentColor: 0xfef3c7, kind: 'deer' },
  { id: 'croc', name: 'Crocodile', x: 10, y: 1, bodyColor: 0x15803d, accentColor: 0x14532d, kind: 'croc' },
  { id: 'giraffe', name: 'Giraffe', x: 8, y: 9, bodyColor: 0xfbbf24, accentColor: 0x78350f, kind: 'giraffe' },
];

type ZooQuestion = {
  id: string;
  slideGroup: 2 | 3 | 4 | 5 | 6;
  question: string;
  mode: 'pick-animal' | 'pick-coord' | 'drop-pin';
  targetCoord: [number, number];
  options?: string[];
  correctAnswer: string;
  pinColor?: { name: string; hex: number };
  clue: string;
  hideCoordUntilSolved?: boolean;
};

const ZOO_STEPS: ZooQuestion[] = [
  // Slide 2: Rule
  {
    id: 'intro-tortoise',
    slideGroup: 2,
    question: 'To reach the tortoise at (4, 1), how many steps towards east and north do you move from 0?',
    mode: 'pick-coord',
    targetCoord: [4, 1],
    options: [
      '1 step east (1st column), then 4 steps north (4th row)',
      '4 steps east (4th column), then 1 step north (1st row)',
      '4 steps north, then 1 step east',
      '3 steps east, then 2 steps north',
    ],
    correctAnswer: '4 steps east (4th column), then 1 step north (1st row)',
    clue: 'First move horizontally from 0 to 4, then vertically 1 step to row 1.',
  },
  {
    id: 'intro-snake',
    slideGroup: 2,
    question: 'The location of the tortoise is (4, 1). What is at (1, 4)?',
    mode: 'pick-animal',
    targetCoord: [1, 4],
    options: ['Lion', 'Elephant', 'Snake', 'Tortoise'],
    correctAnswer: 'Snake',
    clue: 'Move 1 step east horizontally, then 4 steps north vertically.',
  },
  // Slide 3: Q1 Locate the animal
  {
    id: 'q1-a',
    slideGroup: 3,
    question: 'Q1 (a) Locate the animal at position (11, 11) on the map.',
    mode: 'pick-animal',
    targetCoord: [11, 11],
    options: ['Flamingo', 'Zebra', 'Monkey', 'Toucan'],
    correctAnswer: 'Toucan',
    clue: 'Top-right corner at (11, 11).',
  },
  {
    id: 'q1-b',
    slideGroup: 3,
    question: 'Q1 (b) Locate the animal at position (2, 6) on the map.',
    mode: 'pick-animal',
    targetCoord: [2, 6],
    options: ['Lion', 'Leopard', 'Flamingo', 'Deer'],
    correctAnswer: 'Leopard',
    clue: 'Column 2 east, row 6 north.',
  },
  {
    id: 'q1-c',
    slideGroup: 3,
    question: 'Q1 (c) Locate the animal at position (6, 4) on the map.',
    mode: 'pick-animal',
    targetCoord: [6, 4],
    options: ['Lion', 'Tortoise', 'Elephant', 'Crocodile'],
    correctAnswer: 'Elephant',
    clue: 'Column 6 east, row 4 north.',
  },
  {
    id: 'q1-d',
    slideGroup: 3,
    question: 'Q1 (d) Locate the animal at position (3, 10) on the map.',
    mode: 'pick-animal',
    targetCoord: [3, 10],
    options: ['Giraffe', 'Toucan', 'Leopard', 'Flamingo'],
    correctAnswer: 'Flamingo',
    clue: 'Column 3 east, row 10 north.',
  },
  {
    id: 'q1-e',
    slideGroup: 3,
    question: 'Q1 (e) Locate the animal at position (11, 3) on the map.',
    mode: 'pick-animal',
    targetCoord: [11, 3],
    options: ['Crocodile', 'Monkey', 'Deer', 'Zebra'],
    correctAnswer: 'Monkey',
    clue: 'Column 11 east, row 3 north.',
  },
  {
    id: 'q1-f',
    slideGroup: 3,
    question: 'Q1 (f) Locate the animal at position (10, 9) on the map.',
    mode: 'pick-animal',
    targetCoord: [10, 9],
    options: ['Giraffe', 'Deer', 'Zebra', 'Toucan'],
    correctAnswer: 'Zebra',
    clue: 'Column 10 east, row 9 north.',
  },
  // Slide 4: Q2 Write the position
  {
    id: 'q2-a',
    slideGroup: 4,
    question: 'Q2 (a) Write the position of the Lion on the map.',
    mode: 'pick-coord',
    targetCoord: [3, 3],
    options: ['(3, 6)', '(3, 3)', '(4, 3)', '(6, 3)'],
    correctAnswer: '(3, 3)',
    clue: '3 steps east, 3 steps north → (3, 3).',
  },
  {
    id: 'q2-b',
    slideGroup: 4,
    question: 'Q2 (b) Write the position of the Elephant on the map.',
    mode: 'pick-coord',
    targetCoord: [6, 4],
    options: ['(4, 6)', '(5, 4)', '(6, 4)', '(6, 6)'],
    correctAnswer: '(6, 4)',
    clue: '6 steps east, 4 steps north → (6, 4).',
  },
  {
    id: 'q2-c',
    slideGroup: 4,
    question: 'Q2 (c) Write the position of the Tortoise on the map.',
    mode: 'pick-coord',
    targetCoord: [4, 1],
    options: ['(1, 4)', '(4, 2)', '(3, 1)', '(4, 1)'],
    correctAnswer: '(4, 1)',
    clue: '4 steps east, 1 step north → (4, 1).',
  },
  {
    id: 'q2-d',
    slideGroup: 4,
    question: 'Q2 (d) Write the position of the Deer on the map.',
    mode: 'pick-coord',
    targetCoord: [10, 6],
    options: ['(6, 10)', '(10, 6)', '(9, 6)', '(10, 9)'],
    correctAnswer: '(10, 6)',
    clue: 'Column 10 east, row 6 north → (10, 6).',
  },
  {
    id: 'q2-e',
    slideGroup: 4,
    question: 'Q2 (e) Write the position of the Panda on the map.',
    mode: 'pick-coord',
    targetCoord: [1, 1],
    options: ['(1, 2)', '(2, 1)', '(1, 1)', '(0, 1)'],
    correctAnswer: '(1, 1)',
    clue: '1 step east, 1 step north → (1, 1).',
  },
  {
    id: 'q2-f',
    slideGroup: 4,
    question: 'Q2 (f) Write the position of the Crocodile on the map.',
    mode: 'pick-coord',
    targetCoord: [10, 1],
    options: ['(1, 10)', '(11, 1)', '(10, 3)', '(10, 1)'],
    correctAnswer: '(10, 1)',
    clue: '10 steps east, 1 step north → (10, 1).',
  },
  // Slide 5: Q3 Place coloured dots
  {
    id: 'q3-a',
    slideGroup: 5,
    question: 'Q3 (a) Place a Red dot at position (8, 3).',
    mode: 'drop-pin',
    targetCoord: [8, 3],
    correctAnswer: '(8, 3)',
    pinColor: { name: 'Red', hex: 0xef4444 },
    clue: 'Move 8 steps east, then 3 steps north.',
  },
  {
    id: 'q3-b',
    slideGroup: 5,
    question: 'Q3 (b) Place a Green dot at position (2, 9).',
    mode: 'drop-pin',
    targetCoord: [2, 9],
    correctAnswer: '(2, 9)',
    pinColor: { name: 'Green', hex: 0x16a34a },
    clue: 'Move 2 steps east, then 9 steps north.',
  },
  {
    id: 'q3-c',
    slideGroup: 5,
    question: 'Q3 (c) Place a Blue dot at position (7, 3).',
    mode: 'drop-pin',
    targetCoord: [7, 3],
    correctAnswer: '(7, 3)',
    pinColor: { name: 'Blue', hex: 0x2563eb },
    clue: 'Move 7 steps east, then 3 steps north.',
  },
  {
    id: 'q3-d',
    slideGroup: 5,
    question: 'Q3 (d) Place an Orange dot at position (3, 8).',
    mode: 'drop-pin',
    targetCoord: [3, 8],
    correctAnswer: '(3, 8)',
    pinColor: { name: 'Orange', hex: 0xf97316 },
    clue: 'Move 3 steps east, then 8 steps north.',
  },
  {
    id: 'q3-e',
    slideGroup: 5,
    question: 'Q3 (e) Place a Black dot at position (8, 6).',
    mode: 'drop-pin',
    targetCoord: [8, 6],
    correctAnswer: '(8, 6)',
    pinColor: { name: 'Black', hex: 0x0f172a },
    clue: 'Move 8 steps east, then 6 steps north.',
  },
  {
    id: 'q3-f',
    slideGroup: 5,
    question: 'Q3 (f) Place a Pink dot at position (6, 6).',
    mode: 'drop-pin',
    targetCoord: [6, 6],
    correctAnswer: '(6, 6)',
    pinColor: { name: 'Pink', hex: 0xec4899 },
    clue: 'Move 6 steps east, then 6 steps north.',
  },
  // Slide 6: Bonus Zoo Coordinate Questions
  {
    id: 'bonus-giraffe',
    slideGroup: 6,
    question: 'Find the Giraffe on the map! What is its grid position?',
    mode: 'pick-coord',
    targetCoord: [8, 9],
    options: ['(9, 8)', '(8, 9)', '(10, 9)', '(8, 6)'],
    correctAnswer: '(8, 9)',
    clue: 'Move 8 columns East from 0, then go 9 rows North!',
    hideCoordUntilSolved: true,
  },
  {
    id: 'bonus-equal-xy',
    slideGroup: 6,
    question: 'Look at the Lion at (3, 3). What is true whenever both numbers in (x, y) are equal?',
    mode: 'pick-coord',
    targetCoord: [3, 3],
    options: [
      'It always sits on column 0',
      'North steps are double East steps',
      'East steps = North steps',
      'It lies outside the zoo',
    ],
    correctAnswer: 'East steps = North steps',
    clue: 'In (3, 3), you move 3 steps East and the exact same 3 steps North!',
  },
  {
    id: 'bonus-order-rule',
    slideGroup: 6,
    question: 'Why does (4, 1) Tortoise point to a different spot than (1, 4) Snake?',
    mode: 'pick-coord',
    targetCoord: [1, 4],
    options: [
      'Both coordinates mean the exact same spot',
      'First number is East, second is North',
      'First number is North, second is East',
      'Numbers can be swapped freely',
    ],
    correctAnswer: 'First number is East, second is North',
    clue: 'Order matters: first move horizontally East, then vertically North!',
  },
];

const INITIAL_CAMERA = {
  position: [0, 13.0, 13.8] as [number, number, number],
  target: [0, 0.2, 0.2] as [number, number, number],
};

function zooCoordToWorld(x: number, y: number): [number, number] {
  return [x - 6, 6 - y];
}

export const Page12: React.FC = () => {
  const { markCompleted, revealAnswers, prevTopic, completeChapter } = useAppContext();

  const [slide, setSlide] = useState(1); // 1: Intro, 2: Rule, 3: Q1, 4: Q2, 5: Q3
  const [subIdx, setSubIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [placedPins, setPlacedPins] = useState<Record<string, boolean>>({});
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [coachMood, setCoachMood] = useState<MascotMood>('wave');
  const [coachTone, setCoachTone] = useState<'neutral' | 'success' | 'error'>('neutral');
  const [coachMsg, setCoachMsg] = useState(
    'Tap Start Activity to locate animals on the Zoological Park coordinate grid!'
  );

  const slideSteps = slide >= 2 ? ZOO_STEPS.filter((s) => s.slideGroup === slide) : [];
  const curStep = slideSteps[subIdx] ?? ZOO_STEPS[0];

  const effectiveAnswer = revealAnswers || showAnswer;

  const isStepDone = (s: ZooQuestion) =>
    s.mode === 'drop-pin' ? Boolean(placedPins[s.id]) : answers[s.id] === s.correctAnswer;

  const stepSolved = isStepDone(curStep) || effectiveAnswer;
  const showGuideBeams = curStep.id === 'intro-tortoise' || stepSolved;
  const showCoordBadge =
    (curStep.slideGroup !== 4 && !curStep.hideCoordUntilSolved) || stepSolved;

  const stepRef = useRef(curStep);
  stepRef.current = curStep;
  const placedPinsRef = useRef(placedPins);
  placedPinsRef.current = placedPins;
  const revealRef = useRef(false);
  revealRef.current = effectiveAnswer;
  const showGuideBeamsRef = useRef(false);
  showGuideBeamsRef.current = showGuideBeams;

  const completedSlides: number[] = [];
  if (slide > 1) completedSlides.push(1);
  ([2, 3, 4, 5, 6] as const).forEach((sg) => {
    const grp = ZOO_STEPS.filter((s) => s.slideGroup === sg);
    if (grp.every(isStepDone)) completedSlides.push(sg);
  });

  const allDone = ZOO_STEPS.filter((s) => s.slideGroup <= 5).every(isStepDone);
  useEffect(() => {
    if (allDone) markCompleted('page-12');
  }, [allDone, markCompleted]);

  const goToSlide = (target: number, startSub = 0) => {
    setSlide(target);
    setSubIdx(startSub);
    setShowClue(false);
    setShowAnswer(false);
    playMapSound('click');
    if (target === 1) {
      setCoachMood('wave');
      setCoachTone('neutral');
      setCoachMsg('Tap Start Activity to locate animals on the Zoological Park coordinate grid!');
    } else {
      setCoachMood('curious');
      setCoachTone('neutral');
      setCoachMsg('First move horizontally from 0, then vertically.');
    }
  };

  const handleSelectOption = (opt: string) => {
    setAnswers((prev) => ({ ...prev, [curStep.id]: opt }));
    if (opt === curStep.correctAnswer) {
      playMapSound('win');
      setCoachMood('dance');
      setCoachTone('success');
      setCoachMsg(`Spot on! ${curStep.correctAnswer}!`);
    } else {
      playMapSound('error');
      setCoachMood('sad');
      setCoachTone('error');
      setCoachMsg(`Not ${opt}. First move horizontally from 0, then vertically!`);
    }
  };

  const handleDropPin = () => {
    setPlacedPins((prev) => ({ ...prev, [curStep.id]: true }));
    playMapSound('win');
    setCoachMood('dance');
    setCoachTone('success');
    setCoachMsg(`${curStep.pinColor?.name} dot placed at ${curStep.correctAnswer}!`);
  };

  const handlePick3D = (interactId: string) => {
    if (curStep.mode === 'pick-animal' && interactId.startsWith('animal-')) {
      const aId = interactId.replace('animal-', '');
      const animal = ZOO_ANIMALS.find((a) => a.id === aId);
      if (animal) handleSelectOption(animal.name);
    } else if (curStep.mode === 'drop-pin' && interactId === `pin-pad-${curStep.id}`) {
      handleDropPin();
    }
  };

  const handleReset = () => {
    setShowClue(false);
    setShowAnswer(false);
    if (slide === 1) {
      setAnswers({});
      setPlacedPins({});
      setSubIdx(0);
      setCoachMood('wave');
      setCoachTone('neutral');
      setCoachMsg('Zoological Park reset!');
    } else {
      if (curStep.mode === 'drop-pin') {
        setPlacedPins((prev) => {
          const copy = { ...prev };
          delete copy[curStep.id];
          return copy;
        });
      } else {
        setAnswers((prev) => {
          const copy = { ...prev };
          delete copy[curStep.id];
          return copy;
        });
      }
      setCoachMood('curious');
      setCoachTone('neutral');
      setCoachMsg('Step reset! Try this coordinate again.');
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
      new THREE.CylinderGeometry(34, 34, 0.3, 44),
      new THREE.MeshStandardMaterial({ color: 0x64c863, roughness: 0.9 })
    );
    outer.position.y = -0.15;
    scene.add(outer);

    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 768;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#E2FCEB';
      ctx.fillRect(0, 0, 768, 768);
      const pad = 48;
      const span = 768 - pad * 2;
      const cell = span / 12;
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 2;
      for (let i = 0; i <= 12; i++) {
        const p = pad + i * cell;
        ctx.beginPath();
        ctx.moveTo(p, pad);
        ctx.lineTo(p, pad + span);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(pad, p);
        ctx.lineTo(pad + span, p);
        ctx.stroke();
        ctx.fillStyle = '#0F172A';
        ctx.font = '700 20px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(i), p, pad + span + 24);
        ctx.fillText(String(12 - i), pad - 24, p);
      }
    }
    const gridTex = new THREE.CanvasTexture(canvas);
    gridTex.colorSpace = THREE.SRGBColorSpace;
    gridTex.anisotropy = maxAnisotropy;

    const boardMesh = new THREE.Mesh(
      new THREE.BoxGeometry(13.7, 0.14, 13.7),
      new THREE.MeshStandardMaterial({ map: gridTex, roughness: 0.82 })
    );
    boardMesh.position.set(0, 0.05, 0);
    scene.add(boardMesh);

    const [px, pz] = zooCoordToWorld(5.2, 8);
    const pond = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.25, 0.06, 24),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.18, metalness: 0.04 })
    );
    pond.position.set(px, 0.12, pz);
    scene.add(pond);

    [[-7.8, -5.5, 1.0], [7.8, -5.0, 1.1], [-7.8, 5.2, 1.05], [7.8, 5.4, 0.95]].forEach(([tx, tz, sc]) => {
      const tr = createStylizedTree(sc, 0x16a34a, 'round');
      tr.position.set(tx, 0, tz);
      scene.add(tr);
    });

    const sharedTorsoGeo = new THREE.SphereGeometry(0.28, 12, 10);
    const sharedHeadGeo = new THREE.SphereGeometry(0.18, 10, 8);
    const sharedHitGeo = new THREE.BoxGeometry(0.95, 1.1, 0.95);
    const sharedHitMat = new THREE.MeshBasicMaterial({ visible: false });

    ZOO_ANIMALS.forEach((a) => {
      const [wx, wz] = zooCoordToWorld(a.x, a.y);
      const grp = new THREE.Group();
      grp.position.set(wx, 0.13, wz);
      grp.userData.interactId = `animal-${a.id}`;

      const bodyMat = new THREE.MeshStandardMaterial({ color: a.bodyColor, roughness: 0.65 });
      const accMat = new THREE.MeshStandardMaterial({ color: a.accentColor, roughness: 0.65 });
      const torso = new THREE.Mesh(sharedTorsoGeo, bodyMat);
      torso.scale.set(
        a.kind === 'croc' || a.kind === 'snake' ? 1.5 : 1.0,
        a.kind === 'tortoise' || a.kind === 'croc' ? 0.65 : 0.95,
        1.1
      );
      torso.position.y = a.kind === 'flamingo' || a.kind === 'giraffe' ? 0.58 : 0.28;
      const head = new THREE.Mesh(sharedHeadGeo, accMat);
      head.position.set(0, a.kind === 'giraffe' ? 1.18 : a.kind === 'flamingo' ? 0.95 : a.kind === 'elephant' ? 0.56 : 0.46, 0.22);
      grp.add(torso, head);

      const hit = new THREE.Mesh(sharedHitGeo, sharedHitMat);
      hit.position.y = 0.5;
      grp.add(hit);
      scene.add(grp);
    });

    const pinMeshes: Record<string, { pad: THREE.Mesh; pin: THREE.Group }> = {};
    const sharedPadGeo = new THREE.RingGeometry(0.32, 0.48, 20);
    const sharedStickGeo = new THREE.CylinderGeometry(0.04, 0.02, 0.55, 8);
    const sharedBulbGeo = new THREE.SphereGeometry(0.22, 12, 10);

    ZOO_STEPS.filter((s) => s.mode === 'drop-pin').forEach((qs) => {
      const [px2, pz2] = zooCoordToWorld(qs.targetCoord[0], qs.targetCoord[1]);
      const pad = new THREE.Mesh(
        sharedPadGeo,
        new THREE.MeshBasicMaterial({ color: qs.pinColor?.hex ?? 0xef4444, side: THREE.DoubleSide })
      );
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(px2, 0.15, pz2);
      pad.userData.interactId = `pin-pad-${qs.id}`;
      scene.add(pad);

      const pin = new THREE.Group();
      pin.position.set(px2, 0.14, pz2);
      const pinMat = new THREE.MeshStandardMaterial({ color: qs.pinColor?.hex ?? 0xef4444, roughness: 0.3 });
      const stick = new THREE.Mesh(sharedStickGeo, pinMat);
      stick.position.y = 0.28;
      const bulb = new THREE.Mesh(sharedBulbGeo, pinMat);
      bulb.position.y = 0.65;
      pin.add(stick, bulb);
      pin.visible = false;
      scene.add(pin);
      pinMeshes[qs.id] = { pad, pin };
    });

    const beamX = new THREE.Mesh(new THREE.BoxGeometry(1, 0.08, 0.14), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
    const beamY = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 1), new THREE.MeshBasicMaterial({ color: 0x2563eb }));
    const targetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.5, 0.68, 24),
      new THREE.MeshBasicMaterial({ color: 0x2563eb, side: THREE.DoubleSide })
    );
    targetRing.rotation.x = -Math.PI / 2;
    scene.add(beamX, beamY, targetRing);

    return {
      update: () => {
        const s = stepRef.current;
        const showGuides = showGuideBeamsRef.current;
        const [ox, oz] = zooCoordToWorld(0, 0);
        const [tx, tz] = zooCoordToWorld(s.targetCoord[0], s.targetCoord[1]);

        beamX.visible = showGuides;
        beamY.visible = showGuides;
        targetRing.visible = showGuides;

        if (showGuides) {
          beamX.scale.set(Math.max(0.1, Math.abs(tx - ox)), 1, 1);
          beamX.position.set((ox + tx) / 2, 0.16, oz);
          beamY.scale.set(1, 1, Math.max(0.1, Math.abs(tz - oz)));
          beamY.position.set(tx, 0.16, (oz + tz) / 2);
          targetRing.position.set(tx, 0.17, tz);
        }

        const curPins = placedPinsRef.current;
        const rev = revealRef.current;
        Object.keys(pinMeshes).forEach((pid) => {
          const placed = Boolean(curPins[pid]) || (rev && s.id === pid);
          pinMeshes[pid].pin.visible = placed;
          pinMeshes[pid].pad.visible = s.id === pid && !placed;
        });
      },
    };
  };

  const hasNextSub = slide >= 2 && subIdx < slideSteps.length - 1;
  const hasPrevSub = slide >= 2 && subIdx > 0;

  const dockAction =
    slide === 1
      ? { label: 'Start Activity', onClick: () => goToSlide(2) }
      : hasNextSub
      ? {
          label: 'Next Step',
          onClick: () => {
            setSubIdx((i) => i + 1);
            setShowClue(false);
            setShowAnswer(false);
            playMapSound('click');
          },
        }
      : slide < 6
      ? { label: 'Next Slide', onClick: () => goToSlide(slide + 1) }
      : { label: 'Finish Chapter', onClick: completeChapter };

  const onPrev = hasPrevSub
    ? () => {
        setSubIdx((i) => i - 1);
        setShowClue(false);
        setShowAnswer(false);
      }
    : slide > 1
    ? () => goToSlide(slide - 1)
    : prevTopic;

  const currentAnswerDisplay =
    curStep.mode === 'drop-pin'
      ? placedPins[curStep.id] || effectiveAnswer
        ? `${curStep.pinColor?.name} dot placed`
        : 'Pending'
      : effectiveAnswer
      ? curStep.correctAnswer
      : answers[curStep.id];

  const isLongOptions = Boolean(curStep.options?.some((o) => o.length > 18));

  return (
    <LessonStage>
      <LessonTopBar
        sectionLabel="Zoological Park"
        partLabel="Q1–Q3"
        subtitle="Horizontal & Vertical Grid"
        totalSlides={6}
        currentSlide={slide}
        completedSlides={completedSlides}
        bonusFromSlide={6}
        onSelectSlide={(n) => goToSlide(n)}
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
        answerText={curStep.correctAnswer}
        onReset={handleReset}
      />

      {slide === 1 ? (
        <OpenIntroCanvas
          mood="wave"
          kicker="Locating the Animals in the Zoological Park · Book p. 178"
          headline={
            <>
              Locate animals using <span className="text-blue-600">grid coordinates</span>
            </>
          }
          body="Each vertical line (column) and horizontal line (row) is marked with a number. First move horizontally from 0 and then vertically."
        />
      ) : (
        <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
          <div className="flex items-center justify-between gap-4 shrink-0">
            <QuestionHeader isBonus={slide === 6} className="flex-1 text-[19px] sm:text-[21px]">
              {curStep.question}
            </QuestionHeader>
            <StepDots
              total={slideSteps.length}
              current={subIdx}
              completed={slideSteps.map(isStepDone)}
              onSelect={(idx) => {
                setSubIdx(idx);
                setShowClue(false);
                setShowAnswer(false);
                playMapSound('click');
              }}
            />
          </div>

          <div className="flex-1 min-h-0 w-full overflow-hidden">
            <ThreeWorldCanvas
              onInit={initThreeScene}
              initialCamera={INITIAL_CAMERA}
              fov={43}
              rotateTopLeftCompass
              onPickObject={handlePick3D}
              renderTrigger={`${slide}-${curStep.id}-${stepSolved}-${JSON.stringify(placedPins)}`}
              skyColor={0xbae6fd}
              minDistance={6}
              maxDistance={32}
              labels={ZOO_ANIMALS.map((a) => {
                const [ax, az] = zooCoordToWorld(a.x, a.y);
                const isTarget =
                  curStep.targetCoord[0] === a.x && curStep.targetCoord[1] === a.y;
                const highlightAnimal =
                  isTarget && (curStep.mode === 'pick-coord' || stepSolved);
                return {
                  id: `zoo-${a.id}`,
                  text: a.name,
                  position: [
                    ax,
                    a.kind === 'giraffe' ? 1.5 : a.kind === 'flamingo' ? 1.25 : 0.9,
                    az,
                  ] as [number, number, number],
                  active: highlightAnimal,
                  variant: highlightAnimal ? 'accent' : 'muted',
                  onClick:
                    curStep.mode === 'pick-animal'
                      ? () => handleSelectOption(a.name)
                      : undefined,
                };
              })}
              overlayTopLeft={
                <div className="rounded-full bg-white/95 p-1 shadow-sm border border-slate-200/90">
                  <CompassRoseBadge size={50} />
                </div>
              }
              overlayBottomLeft={
                <div className="rounded-full bg-white/95 shadow-sm border border-slate-200/90 px-3 py-1 text-xs font-semibold text-slate-900 tabular-nums">
                  {showCoordBadge
                    ? `(${curStep.targetCoord[0]}, ${curStep.targetCoord[1]})`
                    : 'Position: (?, ?)'}
                </div>
              }
            />
          </div>

          <div className="shrink-0 w-full">
            {curStep.mode !== 'drop-pin' && curStep.options ? (
              <div
                className={`grid gap-2.5 w-full ${
                  isLongOptions ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4' : 'grid-cols-2 sm:grid-cols-4'
                }`}
              >
                {curStep.options.map((opt) => {
                  const picked = currentAnswerDisplay === opt;
                  const ok = opt === curStep.correctAnswer;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleSelectOption(opt)}
                      className={`min-h-[48px] px-4 py-2 rounded-xl border font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer tabular-nums ${
                        isLongOptions ? 'text-xs sm:text-sm text-left justify-start' : 'text-sm sm:text-base'
                      } ${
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
              <div className="flex items-center justify-center gap-4">
                <p className="text-sm font-medium text-slate-600 tabular-nums">
                  Move East {curStep.targetCoord[0]} → North {curStep.targetCoord[1]}
                </p>
                <button
                  type="button"
                  onClick={handleDropPin}
                  className={`min-h-[48px] inline-flex items-center gap-2 px-6 py-2.5 rounded-full font-semibold text-sm cursor-pointer transition-colors ${
                    placedPins[curStep.id] || effectiveAnswer
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
                >
                  {placedPins[curStep.id] || effectiveAnswer ? (
                    <CheckCircle2 size={16} />
                  ) : (
                    <MapPin size={16} />
                  )}
                  <span>
                    {placedPins[curStep.id] || effectiveAnswer
                      ? `${curStep.pinColor?.name} Dot Placed`
                      : `Place ${curStep.pinColor?.name} Dot at ${curStep.correctAnswer}`}
                  </span>
                </button>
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
        onPrev={onPrev}
        prevLabel={hasPrevSub || slide > 1 ? 'Previous' : 'Prev Page'}
        actionLabel={dockAction.label}
        onAction={dockAction.onClick}
      />
    </LessonStage>
  );
};

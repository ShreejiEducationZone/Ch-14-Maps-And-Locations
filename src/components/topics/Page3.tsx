import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { AlertCircle, CheckCircle2, Tent } from 'lucide-react';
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

type TentId = 'tentW' | 'tentN' | 'tentLake' | 'tentS';
type ColorName = 'Blue' | 'Green' | 'Purple' | 'Yellow';
type PadZone = 'west' | 'north' | 'east';

const TENT_HEX: Record<ColorName, number> = {
  Blue: 0x3b82f6,
  Green: 0x22c55e,
  Purple: 0x9333ea,
  Yellow: 0xfacc15,
};

const COLOR_SWATCH: Record<ColorName, string> = {
  Blue: '#3b82f6',
  Green: '#22c55e',
  Purple: '#9333ea',
  Yellow: '#eab308',
};

const TENT_META: Array<{ id: TentId; label: string; pos: [number, number, number] }> = [
  { id: 'tentW', label: 'Tent A', pos: [-6.4, 0, 0.2] },
  { id: 'tentLake', label: 'Tent B', pos: [2.4, 0, -2.15] },
  { id: 'tentN', label: 'Tent C', pos: [2.4, 0, -5.0] },
  { id: 'tentS', label: 'Tent D', pos: [2.4, 0, 4.45] },
];

const PAD_META: Array<{ zone: PadZone; label: string; coords: [number, number] }> = [
  { zone: 'west', label: 'Spot 1', coords: [-1.0, 0.6] },
  { zone: 'north', label: 'Spot 2', coords: [2.4, -7.2] },
  { zone: 'east', label: 'Spot 3', coords: [6.6, 0.6] },
];

interface CampStep {
  id: string;
  question: string;
  mode: 'color' | 'place' | 'quiz';
  colorToAssign?: ColorName;
  correctTent?: TentId;
  options?: string[];
  correctOption?: string;
  clue: string;
  answerLabel: string;
  isBonus?: boolean;
}

const CAMP_STEPS: CampStep[] = [
  {
    id: 'blue',
    question: 'The tent to the west of the road is blue.',
    mode: 'color',
    colorToAssign: 'Blue',
    correctTent: 'tentW',
    clue: 'Check the compass: West is left of the gray North–South road!',
    answerLabel: 'Tent A (West of Road) → Blue',
  },
  {
    id: 'green',
    question: 'The tent closest to the lake is green.',
    mode: 'color',
    colorToAssign: 'Green',
    correctTent: 'tentLake',
    clue: 'Look closely at the shore just North of the duck pond!',
    answerLabel: 'Tent B (Closest to Lake) → Green',
  },
  {
    id: 'purple',
    question: 'The tent north of the green tent is purple.',
    mode: 'color',
    colorToAssign: 'Purple',
    correctTent: 'tentN',
    clue: 'Follow the North direction up from the green tent!',
    answerLabel: 'Tent C (North of Tent B) → Purple',
  },
  {
    id: 'yellow',
    question: 'The tent south of the lake is yellow.',
    mode: 'color',
    colorToAssign: 'Yellow',
    correctTent: 'tentS',
    clue: 'Find the white tent on the South shore below the duck pond!',
    answerLabel: 'Tent D (South of Lake) → Yellow',
  },
  {
    id: 'fifth',
    question: 'Now, pitch a 5th tent to the east of the lake.',
    mode: 'place',
    clue: 'Check the compass: East is to the right side of the duck lake!',
    answerLabel: 'Spot 3 (East of the Lake)',
  },
  {
    id: 'bonus-blue-green',
    question: 'To walk from the Blue tent (Tent A) across to the Green tent (Tent B), which direction do you go?',
    mode: 'quiz',
    options: ['North', 'South', 'East', 'West'],
    correctOption: 'East',
    clue: 'Tent A is West of the road, and Tent B is to the right across the road (East)!',
    answerLabel: 'East',
    isBonus: true,
  },
  {
    id: 'bonus-yellow-purple',
    question: 'If you walk straight from the Yellow tent (Tent D) to the Purple tent (Tent C), which direction are you walking?',
    mode: 'quiz',
    options: ['North', 'South', 'East', 'West'],
    correctOption: 'North',
    clue: 'Yellow is South of the lake and Purple is up at the North end of the camp.',
    answerLabel: 'North',
    isBonus: true,
  },
  {
    id: 'bonus-lake-side',
    question: 'On which side of the road is Duck Lake located?',
    mode: 'quiz',
    options: ['East of the road', 'West of the road', 'North of Tent C', 'South of Tent D'],
    correctOption: 'East of the road',
    clue: 'The road runs North–South on the left, and Duck Lake lies to its right (East).',
    answerLabel: 'East of the road',
    isBonus: true,
  },
];

const INITIAL_CAMERA = {
  position: [0.2, 9.6, 12.6] as [number, number, number],
  target: [0.2, 0.2, -0.4] as [number, number, number],
};

export const Page3: React.FC = () => {
  const { markCompleted, revealAnswers, nextTopic, prevTopic } = useAppContext();

  const [slide, setSlide] = useState(1); // 1: Intro, 2..6: 5 clues
  const [tentColors, setTentColors] = useState<Partial<Record<TentId, ColorName>>>({});
  const [fifthTentPos, setFifthTentPos] = useState<PadZone | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [wrongTent, setWrongTent] = useState<TentId | null>(null);
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [coachMood, setCoachMood] = useState<MascotMood>('wave');
  const [coachTone, setCoachTone] = useState<'neutral' | 'success' | 'error'>('neutral');
  const [coachMsg, setCoachMsg] = useState(
    'Tap Start Activity to read the clues and colour the camp tents!'
  );

  const curStep = slide > 1 ? CAMP_STEPS[slide - 2] : CAMP_STEPS[0];
  const effectiveAnswer = revealAnswers || showAnswer;

  const tentColorsRef = useRef(tentColors);
  tentColorsRef.current = tentColors;
  const fifthPosRef = useRef(fifthTentPos);
  fifthPosRef.current = fifthTentPos;
  const stepIdxRef = useRef(0);
  stepIdxRef.current = Math.max(0, slide - 2);
  const revealRef = useRef(false);
  revealRef.current = effectiveAnswer;

  const completedSlides: number[] = [];
  if (slide > 1) completedSlides.push(1);
  CAMP_STEPS.forEach((s, idx) => {
    const done =
      s.mode === 'color'
        ? tentColors[s.correctTent!] === s.colorToAssign
        : s.mode === 'place'
        ? fifthTentPos === 'east'
        : quizAnswers[s.id] === s.correctOption;
    if (done) completedSlides.push(idx + 2);
  });

  const allDone = CAMP_STEPS.filter((s) => !s.isBonus).every((s) =>
    s.mode === 'color'
      ? tentColors[s.correctTent!] === s.colorToAssign
      : fifthTentPos === 'east'
  );

  useEffect(() => {
    if (allDone) markCompleted('page-3');
  }, [allDone, markCompleted]);

  const goToSlide = (target: number) => {
    setSlide(target);
    setWrongTent(null);
    setShowClue(false);
    setShowAnswer(false);
    playMapSound('click');
    if (target === 1) {
      setCoachMood('wave');
      setCoachTone('neutral');
      setCoachMsg('Tap Start Activity to read the clues and colour the camp tents!');
    } else {
      const s = CAMP_STEPS[target - 2];
      const done =
        s.mode === 'color'
          ? tentColors[s.correctTent!] === s.colorToAssign
          : s.mode === 'place'
          ? fifthTentPos === 'east'
          : quizAnswers[s.id] === s.correctOption;
      setCoachMood(done ? 'dance' : 'curious');
      setCoachTone(done ? 'success' : 'neutral');
      setCoachMsg(
        done
          ? `Nice! ${s.answerLabel}.`
          : s.mode === 'color'
          ? 'Look at the compass and tap the matching tent in 3D or below.'
          : s.mode === 'place'
          ? 'Check the compass and pick the spot East of Duck Lake.'
          : 'Check the camp map in 3D and pick the correct answer!'
      );
    }
  };

  const handleSelectTent = (tentId: TentId) => {
    if (slide === 1 || curStep.mode !== 'color' || !curStep.colorToAssign) return;
    if (tentId === curStep.correctTent) {
      setWrongTent(null);
      setTentColors((prev) => ({ ...prev, [tentId]: curStep.colorToAssign }));
      playMapSound('win');
      setCoachMood('dance');
      setCoachTone('success');
      const meta = TENT_META.find((t) => t.id === tentId);
      setCoachMsg(`Coloured ${meta?.label ?? 'that tent'} ${curStep.colorToAssign}!`);
    } else {
      setWrongTent(tentId);
      playMapSound('error');
      setCoachMood('sad');
      setCoachTone('error');
      const meta = TENT_META.find((t) => t.id === tentId);
      setCoachMsg(`Not ${meta?.label ?? 'that tent'}. Clue: ${curStep.clue}`);
    }
  };

  const handleSelectPad = (zone: PadZone) => {
    if (slide === 1 || curStep.mode !== 'place') return;
    setFifthTentPos(zone);
    if (zone === 'east') {
      playMapSound('win');
      setCoachMood('dance');
      setCoachTone('success');
      setCoachMsg('Awesome! Spot 3 is East of Duck Lake — 5th tent pitched!');
    } else {
      playMapSound('error');
      setCoachMood('thinking');
      setCoachTone('error');
      const padLabel = PAD_META.find((p) => p.zone === zone)?.label ?? 'That spot';
      setCoachMsg(`${padLabel} is ${zone} of the lake. Pitch the tent on the East side!`);
    }
  };

  const handlePick3D = (interactId: string) => {
    if (
      interactId === 'tentW' ||
      interactId === 'tentN' ||
      interactId === 'tentLake' ||
      interactId === 'tentS'
    ) {
      handleSelectTent(interactId);
    } else if (
      interactId === 'pad-east' ||
      interactId === 'pad-west' ||
      interactId === 'pad-north'
    ) {
      handleSelectPad(interactId.replace('pad-', '') as PadZone);
    }
  };

  const handleAnswerQuiz = (opt: string) => {
    if (curStep.mode !== 'quiz') return;
    setQuizAnswers((prev) => ({ ...prev, [curStep.id]: opt }));
    if (opt === curStep.correctOption) {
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
    setWrongTent(null);
    setShowClue(false);
    setShowAnswer(false);
    if (slide === 1) {
      setTentColors({});
      setFifthTentPos(null);
      setQuizAnswers({});
      setCoachMood('wave');
      setCoachTone('neutral');
      setCoachMsg('Camp reset! All tents are back to white.');
    } else if (curStep.mode === 'color' && curStep.correctTent) {
      setTentColors((prev) => {
        const copy = { ...prev };
        delete copy[curStep.correctTent!];
        return copy;
      });
      setCoachMood('curious');
      setCoachTone('neutral');
      setCoachMsg('Slide reset! Pick the correct tent again.');
    } else if (curStep.mode === 'place') {
      setFifthTentPos(null);
      setCoachMood('curious');
      setCoachTone('neutral');
      setCoachMsg('Slide reset! Pitch the 5th tent East of the lake.');
    } else {
      setQuizAnswers((prev) => {
        const copy = { ...prev };
        delete copy[curStep.id];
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
    const ground = new THREE.Mesh(
      new THREE.CylinderGeometry(36, 36, 0.3, 48),
      new THREE.MeshStandardMaterial({ color: 0x5ec75c, roughness: 0.9 })
    );
    ground.position.y = -0.15;
    ground.receiveShadow = true;
    scene.add(ground);

    const road = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.06, 28),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 })
    );
    road.position.set(-3.8, 0.03, 0);
    road.receiveShadow = true;
    scene.add(road);

    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
    for (let z = -11; z <= 11; z += 2.2) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 1.0), stripeMat);
      dash.position.set(-3.8, 0.065, z);
      scene.add(dash);
    }

    const shore = new THREE.Mesh(
      new THREE.CylinderGeometry(3.05, 3.25, 0.06, 36),
      new THREE.MeshStandardMaterial({ color: 0xd9f99d, roughness: 0.9 })
    );
    shore.scale.set(1.12, 1, 0.88);
    shore.position.set(2.4, 0.03, 0.6);
    scene.add(shore);

    const lake = new THREE.Mesh(
      new THREE.CylinderGeometry(2.75, 2.75, 0.08, 32),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.18, metalness: 0.04 })
    );
    lake.scale.set(1.12, 1, 0.88);
    lake.position.set(2.4, 0.045, 0.6);
    scene.add(lake);

    const duckGroups: THREE.Group[] = [];
    const duckMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
    const duckBodyGeo = new THREE.SphereGeometry(0.22, 12, 10);
    const duckNeckGeo = new THREE.SphereGeometry(0.13, 10, 8);
    const duckBeakGeo = new THREE.ConeGeometry(0.055, 0.14, 8);
    for (let i = 0; i < 3; i++) {
      const d = new THREE.Group();
      const body = new THREE.Mesh(duckBodyGeo, duckMat);
      body.scale.set(1, 0.72, 1.35);
      body.position.y = 0.14;
      const neck = new THREE.Mesh(duckNeckGeo, duckMat);
      neck.position.set(0, 0.3, 0.18);
      const beak = new THREE.Mesh(duckBeakGeo, beakMat);
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 0.28, 0.33);
      d.add(body, neck, beak);
      scene.add(d);
      duckGroups.push(d);
    }

    const treeCoords: Array<[number, number, number]> = [
      [-9.2, -5.8, 1.0],
      [-9.2, 5.2, 1.1],
      [-1.5, -6.8, 0.95],
      [9.2, -5.2, 1.1],
      [9.6, 4.8, 1.05],
      [-1.5, 6.6, 0.9],
    ];
    for (const [tx, tz, s] of treeCoords) {
      const tree = createStylizedTree(s, 0x16a34a, 'pine');
      tree.position.set(tx, 0, tz);
      scene.add(tree);
    }

    const compass = createGroundCompassDisc(maxAnisotropy);
    compass.position.set(-7.4, 0.03, 5.4);
    compass.scale.setScalar(1.35);
    scene.add(compass);

    const shape = new THREE.Shape();
    shape.moveTo(-0.78, 0);
    shape.lineTo(0.78, 0);
    shape.lineTo(0, 1.05);
    shape.closePath();
    const sharedTentGeo = new THREE.ExtrudeGeometry(shape, { depth: 1.4, bevelEnabled: false });
    sharedTentGeo.translate(0, 0, -0.7);
    const sharedDoorGeo = new THREE.ConeGeometry(0.28, 0.62, 3);
    const sharedDoorMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
    const sharedRidgeGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.56, 8);
    const sharedRidgeMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5 });
    const sharedHitGeo = new THREE.BoxGeometry(1.9, 1.5, 1.9);
    const sharedHitMat = new THREE.MeshBasicMaterial({ visible: false });

    const createTentMesh = (id: TentId, x: number, z: number) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.userData.interactId = id;
      const mat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.62 });
      const tentBody = new THREE.Mesh(sharedTentGeo, mat);
      tentBody.castShadow = true;
      const door = new THREE.Mesh(sharedDoorGeo, sharedDoorMat);
      door.rotation.y = Math.PI / 6;
      door.position.set(0, 0.31, 0.72);
      const ridge = new THREE.Mesh(sharedRidgeGeo, sharedRidgeMat);
      ridge.rotation.x = Math.PI / 2;
      ridge.position.y = 1.06;
      const hitBox = new THREE.Mesh(sharedHitGeo, sharedHitMat);
      hitBox.position.y = 0.7;
      g.add(tentBody, door, ridge, hitBox);
      scene.add(g);
      return mat;
    };

    const tentMaterials: Record<TentId, THREE.MeshStandardMaterial> = {
      tentW: createTentMesh('tentW', -6.4, 0.2),
      tentLake: createTentMesh('tentLake', 2.4, -2.15),
      tentN: createTentMesh('tentN', 2.4, -5.0),
      tentS: createTentMesh('tentS', 2.4, 4.45),
    };

    const padCoords: Record<PadZone, [number, number]> = {
      west: [-1.0, 0.6],
      north: [2.4, -7.2],
      east: [6.6, 0.6],
    };
    const padGroups: Record<PadZone, THREE.Group> = {
      west: new THREE.Group(),
      north: new THREE.Group(),
      east: new THREE.Group(),
    };
    const padDiscGeo = new THREE.CylinderGeometry(0.86, 0.86, 0.06, 28);
    const padRingGeo = new THREE.RingGeometry(0.78, 0.92, 28);
    const padRingMat = new THREE.MeshBasicMaterial({ color: 0x64748b, side: THREE.DoubleSide });

    (['west', 'north', 'east'] as const).forEach((key) => {
      const [px, pz] = padCoords[key];
      const padGroup = padGroups[key];
      padGroup.position.set(px, 0.03, pz);
      padGroup.userData.interactId = `pad-${key}`;
      const disc = new THREE.Mesh(
        padDiscGeo,
        new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.75 })
      );
      const ring = new THREE.Mesh(padRingGeo, padRingMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.04;
      const hit = new THREE.Mesh(
        new THREE.CylinderGeometry(1.15, 1.15, 0.5, 16),
        sharedHitMat
      );
      hit.position.y = 0.25;
      padGroup.add(disc, ring, hit);
      scene.add(padGroup);
    });

    const fifthTent = new THREE.Group();
    const fifthBody = new THREE.Mesh(
      sharedTentGeo,
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 })
    );
    fifthBody.castShadow = true;
    const fifthDoor = new THREE.Mesh(sharedDoorGeo, sharedDoorMat);
    fifthDoor.rotation.y = Math.PI / 6;
    fifthDoor.position.set(0, 0.31, 0.72);
    const fifthRidge = new THREE.Mesh(sharedRidgeGeo, sharedRidgeMat);
    fifthRidge.rotation.x = Math.PI / 2;
    fifthRidge.position.y = 1.06;
    fifthTent.add(fifthBody, fifthDoor, fifthRidge);
    fifthTent.visible = false;
    scene.add(fifthTent);

    return {
      update: (elapsed: number) => {
        for (let i = 0; i < duckGroups.length; i++) {
          const ang = elapsed * 0.55 + (i * Math.PI * 2) / 3;
          const rad = 1.2 + i * 0.25;
          duckGroups[i].position.set(
            2.4 + Math.cos(ang) * rad,
            Math.sin(elapsed * 3 + i) * 0.025,
            0.6 + Math.sin(ang) * rad * 0.78
          );
          duckGroups[i].rotation.y = -ang;
        }
        const curColors = tentColorsRef.current;
        const curStepObj = CAMP_STEPS[stepIdxRef.current];
        const inQuizMode = curStepObj?.mode === 'quiz';
        const rev = revealRef.current || inQuizMode;
        const expectedColors: Record<TentId, ColorName> = {
          tentW: 'Blue',
          tentLake: 'Green',
          tentN: 'Purple',
          tentS: 'Yellow',
        };
        (['tentW', 'tentN', 'tentLake', 'tentS'] as TentId[]).forEach((tid) => {
          const cName = rev ? expectedColors[tid] : curColors[tid];
          tentMaterials[tid].color.setHex(cName ? TENT_HEX[cName] : 0xf8fafc);
        });
        const inPlaceMode = curStepObj?.mode === 'place';
        (['west', 'north', 'east'] as const).forEach((k) => {
          padGroups[k].visible = inPlaceMode;
        });
        const placedZone = revealRef.current || inQuizMode ? 'east' : fifthPosRef.current;
        if (placedZone && inPlaceMode) {
          fifthTent.visible = true;
          fifthTent.position.set(padCoords[placedZone][0], 0.06, padCoords[placedZone][1]);
        } else {
          fifthTent.visible = fifthPosRef.current === 'east' || revealRef.current || inQuizMode;
          if (fifthTent.visible) {
            fifthTent.position.set(padCoords.east[0], 0.06, padCoords.east[1]);
          }
        }
      },
    };
  };

  const getTentDisplayColor = (tid: TentId): ColorName | undefined => {
    if (effectiveAnswer || curStep.mode === 'quiz') {
      const expected: Record<TentId, ColorName> = {
        tentW: 'Blue',
        tentLake: 'Green',
        tentN: 'Purple',
        tentS: 'Yellow',
      };
      return expected[tid];
    }
    return tentColors[tid];
  };

  const totalSlides = CAMP_STEPS.length + 1;
  const dockAction =
    slide === 1
      ? { label: 'Start Activity', onClick: () => goToSlide(2) }
      : slide < totalSlides
      ? { label: 'Next Slide', onClick: () => goToSlide(slide + 1) }
      : { label: 'Next Page', onClick: nextTopic };

  const activeLabels = [
    { id: 'lbl-road', text: 'Road', position: [-3.8, 0.35, 5.4] as [number, number, number], variant: 'road' as const },
    { id: 'lbl-lake', text: 'Duck Lake', position: [2.4, 0.35, 0.6] as [number, number, number], dotColor: '#0284c7', variant: 'muted' as const },
    ...TENT_META.map((t) => {
      const assigned = getTentDisplayColor(t.id);
      return {
        id: `lbl-${t.id}`,
        text: assigned ? `${t.label} · ${assigned}` : t.label,
        position: [t.pos[0], 1.55, t.pos[2]] as [number, number, number],
        dotColor: assigned ? COLOR_SWATCH[assigned] : '#94a3b8',
        onClick: curStep.mode === 'color' ? () => handleSelectTent(t.id) : undefined,
      };
    }),
    ...(curStep.mode === 'place'
      ? PAD_META.map((p) => {
          const picked = (effectiveAnswer ? 'east' : fifthTentPos) === p.zone;
          return {
            id: `lbl-pad-${p.zone}`,
            text: p.label,
            position: [p.coords[0], picked ? 1.45 : 0.45, p.coords[1]] as [number, number, number],
            dotColor: picked ? '#f97316' : '#64748b',
            active: picked && p.zone === 'east',
            variant: (picked && p.zone !== 'east' ? 'danger' : 'default') as 'danger' | 'default',
            onClick: () => handleSelectPad(p.zone),
          };
        })
      : []),
  ];

  const slideSolved =
    curStep.mode === 'color'
      ? getTentDisplayColor(curStep.correctTent!) === curStep.colorToAssign
      : curStep.mode === 'place'
      ? (effectiveAnswer ? 'east' : fifthTentPos) === 'east'
      : (effectiveAnswer ? curStep.correctOption : quizAnswers[curStep.id]) === curStep.correctOption;

  return (
    <LessonStage>
      <LessonTopBar
        sectionLabel="Bird Watching!"
        partLabel="Activity"
        subtitle="Colour the Tents"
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
          kicker="Bird Watching! · Book p. 172"
          headline={
            <>
              Colour the tents in the <span className="text-blue-600">bird-watching camp</span>
            </>
          }
          body="Children are at a bird-watching camp. Read the clues and colour the tents in the camp accordingly, then pitch a fifth tent east of the lake."
          visual={<CompassRoseBadge size={115} />}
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
              onPickObject={handlePick3D}
              continuous={true}
              fov={43}
              rotateTopLeftCompass
              renderTrigger={`${slide}-${tentColors.tentW ?? ''}-${tentColors.tentN ?? ''}-${tentColors.tentLake ?? ''}-${tentColors.tentS ?? ''}-${fifthTentPos ?? ''}-${effectiveAnswer}`}
              skyColor={0xbae6fd}
              labels={activeLabels}
              overlayTopLeft={
                <div className="rounded-full bg-white/95 p-1 shadow-sm border border-slate-200/90">
                  <CompassRoseBadge size={54} />
                </div>
              }
              overlayTopRight={
                curStep.mode === 'color' && curStep.colorToAssign ? (
                  <div className="rounded-xl bg-white/95 border border-slate-200/90 px-3 py-1.5 shadow-sm flex items-center gap-2 text-xs font-semibold text-slate-800">
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/10 shrink-0"
                      style={{ backgroundColor: COLOR_SWATCH[curStep.colorToAssign] }}
                    />
                    <span>Tap the {curStep.colorToAssign} tent</span>
                  </div>
                ) : curStep.mode === 'place' ? (
                  <div className="rounded-xl bg-white/95 border border-slate-200/90 px-3 py-1.5 shadow-sm flex items-center gap-2 text-xs font-semibold text-slate-800">
                    <Tent size={14} className="text-orange-500 shrink-0" />
                    <span>Tap a spot East of Duck Lake</span>
                  </div>
                ) : (
                  <div className="rounded-xl bg-white/95 border border-slate-200/90 px-3 py-1.5 shadow-sm text-xs font-semibold text-slate-700">
                    Check the 3D camp directions
                  </div>
                )
              }
            />
          </div>

          <div
            className={`shrink-0 ${
              curStep.mode === 'place'
                ? 'grid grid-cols-3 gap-3 max-w-2xl mx-auto w-full'
                : 'grid grid-cols-2 sm:grid-cols-4 gap-2.5 w-full'
            }`}
          >
            {curStep.mode === 'color'
              ? TENT_META.map((item) => {
                  const assigned = getTentDisplayColor(item.id);
                  const isTargetSolved = slideSolved && item.id === curStep.correctTent;
                  const isWrong = wrongTent === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectTent(item.id)}
                      className={`min-h-[48px] px-3.5 py-2 rounded-xl border text-[15px] font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        isTargetSolved
                          ? 'bg-emerald-600 border-emerald-700 text-white'
                          : isWrong
                          ? 'bg-rose-500 border-rose-600 text-white'
                          : assigned
                          ? 'bg-slate-50 border-slate-300 text-slate-800 hover:bg-slate-100'
                          : 'bg-white hover:bg-blue-50/90 hover:border-blue-300 border-slate-200 text-slate-800'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                          style={{
                            backgroundColor: assigned ? COLOR_SWATCH[assigned] : '#F8FAFC',
                          }}
                        />
                        <span>{item.label}</span>
                      </span>
                      {isTargetSolved ? (
                        <CheckCircle2 size={17} className="shrink-0" />
                      ) : isWrong ? (
                        <AlertCircle size={17} className="shrink-0" />
                      ) : (
                        <span className="text-xs font-medium text-slate-500">
                          {assigned ?? 'Tap'}
                        </span>
                      )}
                    </button>
                  );
                })
              : curStep.mode === 'place'
              ? PAD_META.map((p) => {
                  const picked = (effectiveAnswer ? 'east' : fifthTentPos) === p.zone;
                  const isRight = p.zone === 'east';
                  return (
                    <button
                      key={p.zone}
                      type="button"
                      onClick={() => handleSelectPad(p.zone)}
                      className={`min-h-[48px] px-4 py-2 rounded-xl border text-[15px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                        picked && isRight
                          ? 'bg-emerald-600 border-emerald-700 text-white'
                          : picked
                          ? 'bg-rose-500 border-rose-600 text-white'
                          : 'bg-white hover:bg-amber-50 hover:border-amber-300 border-slate-200 text-slate-800'
                      }`}
                    >
                      {picked &&
                        (isRight ? (
                          <CheckCircle2 size={17} className="shrink-0" />
                        ) : (
                          <AlertCircle size={17} className="shrink-0" />
                        ))}
                      <span>{p.label}</span>
                    </button>
                  );
                })
              : (curStep.options ?? []).map((opt) => {
                  const picked = (effectiveAnswer ? curStep.correctOption : quizAnswers[curStep.id]) === opt;
                  const isRight = opt === curStep.correctOption;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleAnswerQuiz(opt)}
                      className={`min-h-[48px] px-4 py-2.5 rounded-xl border font-semibold text-[15px] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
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

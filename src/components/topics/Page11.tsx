import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Play,
} from 'lucide-react';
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
  makeGroundBadge,
} from './ThreeWorldCanvas';

const ANT_HOME: [number, number] = [5, 5];

interface AnthillStep {
  id: string;
  question: string;
  options: string[];
  correct: string;
  targetPath: Array<[number, number]>;
  clue: string;
  isBonus?: boolean;
}

const ANTHILL_STEPS: AnthillStep[] = [
  {
    id: 'a',
    question: '(a) To get to the laddoos, the ant has to crawl ___ cm towards ___.',
    options: ['1 cm towards east', '2 cm towards east', '3 cm towards east', '2 cm towards west'],
    correct: '2 cm towards east',
    targetPath: [
      [5, 5],
      [6, 5],
      [7, 5],
    ],
    clue: 'Count 1 cm squares East from the Ant at (5, 5) to the Laddoos at (7, 5): 2 cm!',
  },
  {
    id: 'b',
    question: '(b) To get to the sugar, the ant has to crawl ___ cm in the ___ direction.',
    options: ['2 cm towards north', '3 cm towards south', '3 cm towards north', '4 cm towards east'],
    correct: '3 cm towards north',
    targetPath: [
      [5, 5],
      [5, 6],
      [5, 7],
      [5, 8],
    ],
    clue: 'From row 5 up to row 8 is 8 − 5 = 3 cm straight North!',
  },
  {
    id: 'c',
    question: '(c) To get to the bread, the ant has to crawl ___ cm in the ___ direction; then ___ cm in the ___ direction.',
    options: [
      '2 cm west, then 2 cm south',
      '3 cm west, then 2 cm south',
      '3 cm east, then 2 cm north',
      '4 cm west, then 2 cm south',
    ],
    correct: '3 cm west, then 2 cm south',
    targetPath: [
      [5, 5],
      [4, 5],
      [3, 5],
      [2, 5],
      [2, 4],
      [2, 3],
    ],
    clue: 'Go 3 squares West (5→2), then 2 squares South (5→3)!',
  },
  {
    id: 'd',
    question: '(d) To get to the apple, the ant needs to crawl ___ cm towards ___, then ___ cm towards ___, and finally ___ cm towards ___.',
    options: [
      '2 cm south, 4 cm east, then 2 cm north (8 cm total)',
      '3 cm south, 2 cm east, then 1 cm north (6 cm total)',
      '4 cm south, 2 cm east, then 2 cm north (8 cm total)',
    ],
    correct: '4 cm south, 2 cm east, then 2 cm north (8 cm total)',
    targetPath: [
      [5, 5],
      [5, 4],
      [5, 3],
      [5, 2],
      [5, 1],
      [6, 1],
      [7, 1],
      [7, 2],
      [7, 3],
    ],
    clue: 'First 4 squares South (5→1), then 2 squares East (5→7), then 2 squares North (1→3)!',
  },
  {
    id: 'shortest',
    question: 'Identify other routes to reach the point where apple is located. Which one is the shortest?',
    options: ['6 cm (3 cm east + 3 cm south)', '4 cm (2 cm east + 2 cm south)', '8 cm (only 8 cm is possible)'],
    correct: '4 cm (2 cm east + 2 cm south)',
    targetPath: [
      [5, 5],
      [6, 5],
      [7, 5],
      [7, 4],
      [7, 3],
    ],
    clue: '2 steps East + 2 steps South = only 4 cm instead of 8 cm!',
  },
  {
    id: 'bonus-shorter-by',
    question: 'How much shorter is the 4 cm route to the Apple compared to the 8 cm dotted route?',
    options: ['2 cm shorter', '4 cm shorter', '6 cm shorter', '8 cm shorter'],
    correct: '4 cm shorter',
    targetPath: [
      [5, 5],
      [6, 5],
      [7, 5],
      [7, 4],
      [7, 3],
    ],
    clue: 'Subtract the two route lengths: 8 cm − 4 cm = 4 cm shorter!',
    isBonus: true,
  },
  {
    id: 'bonus-laddoos-to-apple',
    question: 'From the Laddoos at (7, 5), how far and in which direction must the ant crawl to reach the Apple?',
    options: ['2 cm towards north', '3 cm towards east', '2 cm towards south', '2 cm towards west'],
    correct: '2 cm towards south',
    targetPath: [
      [7, 5],
      [7, 4],
      [7, 3],
    ],
    clue: 'Look straight down (South) from the Laddoos to the Apple: 2 squares = 2 cm!',
    isBonus: true,
  },
  {
    id: 'bonus-farthest',
    question: 'Along the printed red dotted trails from the Anthill, which food item is farthest from home?',
    options: ['Laddoos (2 cm)', 'Sugar (3 cm)', 'Bread (5 cm)', 'Apple (8 cm)'],
    correct: 'Apple (8 cm)',
    targetPath: [
      [5, 5],
      [5, 4],
      [5, 3],
      [5, 2],
      [5, 1],
      [6, 1],
      [7, 1],
      [7, 2],
      [7, 3],
    ],
    clue: 'Compare the dotted path lengths: Laddoos 2 cm, Sugar 3 cm, Bread 5 cm, Apple 8 cm!',
    isBonus: true,
  },
];

const INITIAL_CAMERA = {
  position: [0, 11.0, 10.6] as [number, number, number],
  target: [0, 0.1, 0] as [number, number, number],
};

function gridToWorld(col: number, row: number): [number, number] {
  return [col - 5, 5 - row];
}

export const Page11: React.FC = () => {
  const { markCompleted, revealAnswers, nextTopic, prevTopic } = useAppContext();

  const [slide, setSlide] = useState(1); // 1: Intro, 2..6: 5 steps
  const [antPos, setAntPos] = useState<[number, number]>(ANT_HOME);
  const [stepCount, setStepCount] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [coachMood, setCoachMood] = useState<MascotMood>('wave');
  const [coachTone, setCoachTone] = useState<'neutral' | 'success' | 'error'>('neutral');
  const [coachMsg, setCoachMsg] = useState(
    'Tap Start Activity to crawl along the 1 cm × 1 cm grid with the ant!'
  );

  const antTargetRef = useRef<[number, number]>(ANT_HOME);
  antTargetRef.current = antPos;
  const animTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (animTimerRef.current) window.clearInterval(animTimerRef.current);
    };
  }, []);

  const curStep = slide > 1 ? ANTHILL_STEPS[slide - 2] : ANTHILL_STEPS[0];
  const effectiveAnswer = revealAnswers || showAnswer;

  const completedSlides: number[] = [];
  if (slide > 1) completedSlides.push(1);
  ANTHILL_STEPS.forEach((s, idx) => {
    if (answers[s.id] === s.correct) completedSlides.push(idx + 2);
  });

  const allDone = ANTHILL_STEPS.filter((s) => !s.isBonus).every((s) => answers[s.id] === s.correct);
  useEffect(() => {
    if (allDone) markCompleted('page-11');
  }, [allDone, markCompleted]);

  const goToSlide = (target: number) => {
    if (animTimerRef.current) window.clearInterval(animTimerRef.current);
    setSlide(target);
    setAntPos(ANT_HOME);
    setStepCount(0);
    setShowClue(false);
    setShowAnswer(false);
    playMapSound('click');
    if (target === 1) {
      setCoachMood('wave');
      setCoachTone('neutral');
      setCoachMsg('Tap Start Activity to crawl along the 1 cm × 1 cm grid with the ant!');
    } else {
      const s = ANTHILL_STEPS[target - 2];
      const solved = answers[s.id] === s.correct;
      setCoachMood(solved ? 'dance' : 'curious');
      setCoachTone(solved ? 'success' : 'neutral');
      setCoachMsg(solved ? `Spot on! ${s.correct}.` : 'Use N/S/E/W arrows or Animate Path to measure each 1 cm step.');
    }
  };

  const playTargetAnimation = () => {
    if (animTimerRef.current) window.clearInterval(animTimerRef.current);
    const path = curStep.targetPath;
    let i = 0;
    setAntPos(path[0]);
    setStepCount(0);
    animTimerRef.current = window.setInterval(() => {
      i++;
      if (i >= path.length) {
        if (animTimerRef.current) window.clearInterval(animTimerRef.current);
        playMapSound('match');
        return;
      }
      setAntPos(path[i]);
      setStepCount(i);
      playMapSound('hop', i);
    }, 340);
  };

  const nudgeAnt = (dc: number, dr: number) => {
    if (animTimerRef.current) window.clearInterval(animTimerRef.current);
    const nc = Math.max(0, Math.min(10, antPos[0] + dc));
    const nr = Math.max(0, Math.min(10, antPos[1] + dr));
    if (nc === antPos[0] && nr === antPos[1]) return;
    setAntPos([nc, nr]);
    setStepCount((c) => c + 1);
    playMapSound('hop');
  };

  const handlePickOption = (opt: string) => {
    setAnswers((prev) => ({ ...prev, [curStep.id]: opt }));
    if (opt === curStep.correct) {
      playMapSound('win');
      setCoachMood('dance');
      setCoachTone('success');
      setCoachMsg(`Spot on! ${curStep.correct}!`);
    } else {
      playMapSound('error');
      setCoachMood('sad');
      setCoachTone('error');
      setCoachMsg(`Not ${opt}. Hint: ${curStep.clue}`);
    }
  };

  const handleReset = () => {
    if (animTimerRef.current) window.clearInterval(animTimerRef.current);
    setAntPos(ANT_HOME);
    setStepCount(0);
    setShowClue(false);
    setShowAnswer(false);
    if (slide === 1) {
      setAnswers({});
      setCoachMood('wave');
      setCoachTone('neutral');
      setCoachMsg('Ant back home! Ready to measure 1 cm steps.');
    } else {
      setAnswers((prev) => {
        const copy = { ...prev };
        delete copy[curStep.id];
        return copy;
      });
      setCoachMood('curious');
      setCoachTone('neutral');
      setCoachMsg('Slide reset! Count the 1 cm squares carefully.');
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
      new THREE.CylinderGeometry(30, 30, 0.3, 40),
      new THREE.MeshStandardMaterial({ color: 0x64c863, roughness: 0.9 })
    );
    outer.position.y = -0.15;
    scene.add(outer);

    const gridCanvas = document.createElement('canvas');
    gridCanvas.width = 512;
    gridCanvas.height = 512;
    const gctx = gridCanvas.getContext('2d');
    if (gctx) {
      gctx.fillStyle = '#FEF3C7';
      gctx.fillRect(0, 0, 512, 512);
      gctx.strokeStyle = '#94A3B8';
      gctx.lineWidth = 2;
      for (let i = 0; i <= 10; i++) {
        const p = (i / 10) * 512;
        gctx.beginPath();
        gctx.moveTo(p, 0);
        gctx.lineTo(p, 512);
        gctx.stroke();
        gctx.beginPath();
        gctx.moveTo(0, p);
        gctx.lineTo(512, p);
        gctx.stroke();
      }
    }
    const gridTex = new THREE.CanvasTexture(gridCanvas);
    gridTex.colorSpace = THREE.SRGBColorSpace;
    gridTex.anisotropy = maxAnisotropy;

    const board = new THREE.Mesh(
      new THREE.BoxGeometry(10, 0.14, 10),
      new THREE.MeshStandardMaterial({ map: gridTex, roughness: 0.8 })
    );
    board.position.set(0, 0.05, 0);
    board.receiveShadow = true;
    scene.add(board);

    const scaleBadge = makeGroundBadge('1 square = 1 cm', 3.4, 0.65, {
      bg: '#FFFFFF',
      border: '#D97706',
      color: '#92400E',
      fontSize: 32,
      anisotropy: maxAnisotropy,
    });
    scaleBadge.position.set(-3.1, 0.13, -5.55);
    scene.add(scaleBadge);

    const compass = createGroundCompassDisc(maxAnisotropy);
    compass.position.set(6.4, 0.05, 3.8);
    compass.scale.setScalar(1.1);
    scene.add(compass);

    const [lx, lz] = gridToWorld(7, 5);
    const laddooGrp = new THREE.Group();
    laddooGrp.position.set(lx, 0.13, lz);
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.36, 0.06, 18),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
    );
    const ladMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5 });
    [[-0.14, 0.14, 0.08], [0.14, 0.14, 0.08], [0, 0.14, -0.14], [0, 0.3, 0]].forEach(([ox, oy, oz]) => {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), ladMat);
      ball.position.set(ox, oy, oz);
      laddooGrp.add(ball);
    });
    laddooGrp.add(plate);
    scene.add(laddooGrp);

    const [sx, sz] = gridToWorld(5, 8);
    const sugarGrp = new THREE.Group();
    sugarGrp.position.set(sx, 0.13, sz);
    const cubeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
    [[-0.15, 0.12, 0.1], [0.15, 0.12, -0.05], [0.02, 0.32, 0.02]].forEach(([cx, cy, cz]) => {
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), cubeMat);
      c.position.set(cx, cy, cz);
      sugarGrp.add(c);
    });
    scene.add(sugarGrp);

    const [bx, bz] = gridToWorld(2, 3);
    const breadGrp = new THREE.Group();
    breadGrp.position.set(bx, 0.13, bz);
    const loaf = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.32, 0.44),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.78 })
    );
    loaf.position.y = 0.16;
    breadGrp.add(loaf);
    scene.add(breadGrp);

    const [ax, az] = gridToWorld(7, 3);
    const appleGrp = new THREE.Group();
    appleGrp.position.set(ax, 0.13, az);
    const appleBody = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 16, 14),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.22, metalness: 0.15 })
    );
    appleBody.position.y = 0.32;
    appleGrp.add(appleBody);
    scene.add(appleGrp);

    const dotMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const dotGeo = new THREE.SphereGeometry(0.08, 8, 8);
    const allTrailDots: Array<[number, number]> = [
      [5.5, 5], [6, 5], [6.5, 5],
      [5, 5.5], [5, 6], [5, 6.5], [5, 7], [5, 7.5],
      [4.5, 5], [4, 5], [3.5, 5], [3, 5], [2.5, 5], [2, 5], [2, 4.5], [2, 4], [2, 3.5],
      [5, 4.5], [5, 4], [5, 3.5], [5, 3], [5, 2.5], [5, 2], [5, 1.5], [5, 1],
      [5.5, 1], [6, 1], [6.5, 1], [7, 1], [7, 1.5], [7, 2], [7, 2.5],
    ];
    for (const [dc, dr] of allTrailDots) {
      const [wx, wz] = gridToWorld(dc, dr);
      const d = new THREE.Mesh(dotGeo, dotMat);
      d.position.set(wx, 0.14, wz);
      scene.add(d);
    }

    const antGrp = new THREE.Group();
    const antMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 });
    const antAccent = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.5 });
    const abdomen = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), antAccent);
    abdomen.scale.set(0.9, 0.85, 1.35);
    abdomen.position.set(0, 0.25, -0.25);
    const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), antMat);
    thorax.position.set(0, 0.25, 0.05);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), antMat);
    head.position.set(0, 0.27, 0.28);
    antGrp.add(abdomen, thorax, head);
    const [initX, initZ] = gridToWorld(ANT_HOME[0], ANT_HOME[1]);
    antGrp.position.set(initX, 0.13, initZ);
    scene.add(antGrp);

    return {
      update: (elapsed: number, delta: number) => {
        const [tc, tr] = antTargetRef.current;
        const [wx, wz] = gridToWorld(tc, tr);
        const dx = wx - antGrp.position.x;
        const dz = wz - antGrp.position.z;
        const dist = Math.hypot(dx, dz);
        const crawling = dist > 0.015;
        if (crawling) {
          if (dist > 0.03) {
            antGrp.rotation.y = Math.atan2(dx, dz);
          }
          antGrp.position.x = THREE.MathUtils.damp(antGrp.position.x, wx, 9, delta);
          antGrp.position.z = THREE.MathUtils.damp(antGrp.position.z, wz, 9, delta);
          antGrp.position.y = 0.13 + Math.abs(Math.sin(elapsed * 8)) * 0.08;
        } else {
          antGrp.position.set(wx, 0.13, wz);
        }
        return crawling;
      },
    };
  };

  const totalSlides = ANTHILL_STEPS.length + 1;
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
        sectionLabel="Anthill in the Zoo"
        partLabel="Q (a–d)"
        subtitle="Grid Distances & Paths"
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
          kicker="Anthill in the Zoo · Book p. 177"
          headline={
            <>
              Follow the ant on a <span className="text-blue-600">1 cm grid</span>
            </>
          }
          body="To collect food, the ant can only crawl along the dotted lines on the grid. The arrows show the direction in which the ant can move."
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
              fov={43}
              rotateTopLeftCompass
              renderTrigger={`${slide}-${antPos[0]}-${antPos[1]}`}
              skyColor={0xbae6fd}
              labels={[
                { id: 'ant-laddoo', text: 'Laddoos', position: [gridToWorld(7, 5)[0], 0.85, gridToWorld(7, 5)[1]], dotColor: '#f59e0b' },
                { id: 'ant-sugar', text: 'Sugar', position: [gridToWorld(5, 8)[0], 0.85, gridToWorld(5, 8)[1]], dotColor: '#0284c7' },
                { id: 'ant-bread', text: 'Bread', position: [gridToWorld(2, 3)[0], 0.85, gridToWorld(2, 3)[1]], dotColor: '#b45309' },
                { id: 'ant-apple', text: 'Apple', position: [gridToWorld(7, 3)[0], 0.95, gridToWorld(7, 3)[1]], dotColor: '#dc2626' },
                { id: 'ant-home', text: 'Anthill (Start)', position: [gridToWorld(5, 5)[0], 0.9, gridToWorld(5, 5)[1]], dotColor: '#1e293b', variant: 'muted' },
              ]}
              overlayTopLeft={
                <div className="rounded-full bg-white/95 p-1 shadow-sm border border-slate-200/90">
                  <CompassRoseBadge size={50} />
                </div>
              }
              overlayBottomLeft={
                <span className="inline-flex rounded-full bg-white/95 shadow-sm border border-slate-200/90 px-3 py-1 text-xs font-semibold text-slate-900 tabular-nums">
                  Walked: {stepCount} cm
                </span>
              }
              overlayTopRight={
                <div className="rounded-xl bg-white/95 border border-slate-200/90 p-1.5 shadow-sm flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => nudgeAnt(-1, 0)}
                    aria-label="Crawl West 1 cm"
                    className="w-8 h-8 rounded-lg bg-slate-50 hover:bg-blue-50 border border-slate-200 text-slate-800 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <ArrowLeft size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => nudgeAnt(0, 1)}
                    aria-label="Crawl North 1 cm"
                    className="w-8 h-8 rounded-lg bg-slate-50 hover:bg-blue-50 border border-slate-200 text-slate-800 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <ArrowUp size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => nudgeAnt(0, -1)}
                    aria-label="Crawl South 1 cm"
                    className="w-8 h-8 rounded-lg bg-slate-50 hover:bg-blue-50 border border-slate-200 text-slate-800 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <ArrowDown size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => nudgeAnt(1, 0)}
                    aria-label="Crawl East 1 cm"
                    className="w-8 h-8 rounded-lg bg-slate-50 hover:bg-blue-50 border border-slate-200 text-slate-800 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <ArrowRight size={15} />
                  </button>

                  <button
                    type="button"
                    onClick={playTargetAnimation}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs cursor-pointer transition-colors ml-0.5"
                  >
                    <Play size={12} />
                    <span>Animate Path</span>
                  </button>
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
                  className={`min-h-[48px] px-3.5 py-2 rounded-xl border text-left text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer tabular-nums ${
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

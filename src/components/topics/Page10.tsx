import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { AlertCircle, CheckCircle2, ChevronDown, ChevronUp, MapPin } from 'lucide-react';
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

const SCHOOL_SYMBOLS: Array<{ id: string; label: string; color: string; desc: string }> = [
  { id: 'gate', label: 'Gate', color: '#EA580C', desc: 'Main entrance gate on South road' },
  { id: 'road', label: 'Road', color: '#475569', desc: 'Outer paved street outside school' },
  { id: 'building', label: 'Building', color: '#F59E0B', desc: 'Main school classrooms block' },
  { id: 'tank', label: 'Tank', color: '#0284C7', desc: 'Blue overhead water tank' },
  { id: 'hidden', label: 'Hidden (O)', color: '#DC2626', desc: 'Secret red marker ring' },
  { id: 'wall', label: 'Wall', color: '#94A3B8', desc: 'Outer brick boundary wall' },
  { id: 'fence', label: 'Fence', color: '#B45309', desc: 'Wooden garden fence' },
  { id: 'bench', label: 'Bench', color: '#78350F', desc: 'Wooden courtyard seats' },
  { id: 'path', label: 'Path', color: '#D6D3D1', desc: 'Stepping stone walkway' },
  { id: 'garden', label: 'Garden', color: '#22C55E', desc: 'Green flower garden bed' },
  { id: 'tree', label: 'Tree', color: '#15803D', desc: 'Tall shade trees' },
];

type CampusSpotId = 'tankSpot' | 'treeSpot' | 'benchSpot' | 'wallSpot' | 'gardenSpot' | 'buildingSpot';

const TREASURE_SPOTS: Array<{
  id: CampusSpotId;
  label: string;
  x: number;
  z: number;
  sampleHidden: boolean;
}> = [
  { id: 'tankSpot', label: 'Water Tank', x: -4.2, z: -2.8, sampleHidden: true },
  { id: 'treeSpot', label: 'Oak Tree', x: -3.8, z: 2.3, sampleHidden: true },
  { id: 'benchSpot', label: 'Garden Bench', x: 3.6, z: 2.2, sampleHidden: true },
  { id: 'wallSpot', label: 'East Wall', x: 4.5, z: -2.5, sampleHidden: true },
  { id: 'gardenSpot', label: 'Flower Garden', x: 2.5, z: 0.2, sampleHidden: false },
  { id: 'buildingSpot', label: 'Porch Steps', x: 0.0, z: -1.1, sampleHidden: false },
];

interface SchoolBonusStep {
  id: string;
  question: string;
  options: string[];
  correct: string;
  clue: string;
}

const BONUS_STEPS: SchoolBonusStep[] = [
  {
    id: 'bonus-hidden-symbol',
    question: 'According to the School Map Key, which symbol marks Hidden Objects?',
    options: ['Blue square', 'Red circle (O)', 'Brown fence', 'Green triangle'],
    correct: 'Red circle (O)',
    clue: 'Check item "Hidden (O)" in the School Map Key at the top-right!',
  },
  {
    id: 'bonus-gate-north',
    question: 'Walking from the South Gate along the Path to the School Building takes you in which direction?',
    options: ['East', 'South', 'North', 'West'],
    correct: 'North',
    clue: 'The Gate is on the South side and the School Building sits up toward the North!',
  },
  {
    id: 'bonus-garden-east',
    question: 'On which side of the School Building and Path are the Flower Garden and Garden Bench located?',
    options: ['West side', 'North side', 'Outside the Gate', 'East side'],
    correct: 'East side',
    clue: 'Check the compass: the Flower Garden and Garden Bench sit on the right (East) side of the yard!',
  },
];

const INITIAL_CAMERA = {
  position: [0, 10.8, 12.2] as [number, number, number],
  target: [0, 0.2, 0.2] as [number, number, number],
};

export const Page10: React.FC = () => {
  const { markCompleted, revealAnswers, nextTopic, prevTopic } = useAppContext();

  const [slide, setSlide] = useState(1); // 1: Intro, 2: Water Tank marker, 3: Find all 4, 4: Hide & Find
  const [foundSample, setFoundSample] = useState<CampusSpotId[]>([]);
  const [customHidden, setCustomHidden] = useState<CampusSpotId[]>([]);
  const [huntTarget, setHuntTarget] = useState<CampusSpotId | null>(null);
  const [huntSolved, setHuntSolved] = useState(false);
  const [bonusAnswers, setBonusAnswers] = useState<Record<string, string>>({});
  const [activeSymbolFilter, setActiveSymbolFilter] = useState<string | null>(null);
  const [keyOpen, setKeyOpen] = useState(true);
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [coachMood, setCoachMood] = useState<MascotMood>('wave');
  const [coachTone, setCoachTone] = useState<'neutral' | 'success' | 'error'>('neutral');
  const [coachMsg, setCoachMsg] = useState(
    'Tap Start Activity to read the school map key and locate hidden objects!'
  );

  const stateRef = useRef({
    slide,
    foundSample,
    customHidden,
    reveal: false,
  });
  stateRef.current = {
    slide,
    foundSample,
    customHidden,
    reveal: revealAnswers || showAnswer,
  };

  const effectiveAnswer = revealAnswers || showAnswer;
  const currentBonus = slide >= 5 ? BONUS_STEPS[slide - 5] : null;

  const completedSlides: number[] = [];
  if (slide > 1) completedSlides.push(1);
  if (foundSample.includes('tankSpot')) completedSlides.push(2);
  if (foundSample.length >= 4) completedSlides.push(3);
  if (huntSolved) completedSlides.push(4);
  BONUS_STEPS.forEach((b, idx) => {
    if (bonusAnswers[b.id] === b.correct) completedSlides.push(idx + 5);
  });

  const allDone = foundSample.includes('tankSpot') && foundSample.length >= 4 && huntSolved;
  useEffect(() => {
    if (allDone) markCompleted('page-10');
  }, [allDone, markCompleted]);

  const goToSlide = (target: number) => {
    setSlide(target);
    setShowClue(false);
    setShowAnswer(false);
    playMapSound('click');
    if (target === 1) {
      setCoachMood('wave');
      setCoachTone('neutral');
      setCoachMsg('Tap Start Activity to read the school map key and locate hidden objects!');
    } else if (target === 2) {
      setCoachMood(foundSample.includes('tankSpot') ? 'dance' : 'curious');
      setCoachTone(foundSample.includes('tankSpot') ? 'success' : 'neutral');
      setCoachMsg('Tap the red Hidden Object ring beside the blue Water Tank in 3D.');
    } else if (target === 3) {
      setCoachMood(foundSample.length >= 4 ? 'dance' : 'curious');
      setCoachTone(foundSample.length >= 4 ? 'success' : 'neutral');
      setCoachMsg(`Uncover all 4 red O markers (${foundSample.length}/4 found).`);
    } else if (target === 4) {
      setCoachMood(huntSolved ? 'dance' : 'curious');
      setCoachTone(huntSolved ? 'success' : 'neutral');
      setCoachMsg(
        huntSolved
          ? 'Treasure Hunt complete!'
          : customHidden.length < 3
          ? `Hide 3 treasures by tapping spots on the school map (${customHidden.length}/3 placed).`
          : `Now find the chest at "${TREASURE_SPOTS.find((s) => s.id === huntTarget)?.label}"!`
      );
    } else {
      const b = BONUS_STEPS[target - 5];
      const solved = bonusAnswers[b.id] === b.correct;
      setCoachMood(solved ? 'dance' : 'curious');
      setCoachTone(solved ? 'success' : 'neutral');
      setCoachMsg(solved ? `Solved! ${b.clue}` : 'Inspect the 3D schoolyard and School Map Key to answer!');
    }
  };

  const handleSpotSelect = (spotId: CampusSpotId) => {
    if (slide >= 5) return;
    const spot = TREASURE_SPOTS.find((s) => s.id === spotId)!;

    if (slide === 2) {
      if (spotId === 'tankSpot') {
        if (!foundSample.includes('tankSpot')) setFoundSample((p) => [...p, 'tankSpot']);
        playMapSound('win');
        setCoachMood('dance');
        setCoachTone('success');
        setCoachMsg('Found Treasure 1 right beside the blue Water Tank!');
      } else {
        playMapSound('error');
        setCoachMood('thinking');
        setCoachTone('error');
        setCoachMsg(`That spot is ${spot.label}. Look North-West for the blue Water Tank!`);
      }
      return;
    }

    if (slide === 3) {
      if (spot.sampleHidden) {
        const next = foundSample.includes(spotId) ? foundSample : [...foundSample, spotId];
        setFoundSample(next);
        playMapSound(next.length >= 4 ? 'win' : 'match');
        setCoachMood(next.length >= 4 ? 'dance' : 'happy');
        setCoachTone('success');
        setCoachMsg(
          next.length >= 4
            ? 'All 4 hidden treasures uncovered!'
            : `Uncovered ${spot.label}! (${next.length}/4 found)`
        );
      } else {
        playMapSound('error');
        setCoachMood('thinking');
        setCoachTone('error');
        setCoachMsg('No red marker there! Check the 4 red O rings.');
      }
      return;
    }

    if (slide === 4) {
      if (customHidden.length < 3) {
        if (!customHidden.includes(spotId)) {
          const next = [...customHidden, spotId];
          setCustomHidden(next);
          playMapSound('hop');
          if (next.length === 3) {
            setHuntTarget(next[1]);
            setCoachMood('happy');
            setCoachTone('success');
            setCoachMsg(
              `3 treasures hidden! Now tap "${TREASURE_SPOTS.find((s) => s.id === next[1])?.label}" to find it!`
            );
          } else {
            setCoachMood('happy');
            setCoachTone('neutral');
            setCoachMsg(`Hid treasure ${next.length}/3 at ${spot.label}. Pick ${3 - next.length} more!`);
          }
        }
      } else if (!huntSolved && huntTarget) {
        if (spotId === huntTarget) {
          setHuntSolved(true);
          playMapSound('win');
          setCoachMood('dance');
          setCoachTone('success');
          setCoachMsg('Treasure Hunt complete!');
        } else {
          playMapSound('error');
          setCoachMood('thinking');
          setCoachTone('error');
          setCoachMsg(`Look for "${TREASURE_SPOTS.find((s) => s.id === huntTarget)?.label}"!`);
        }
      }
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
    setActiveSymbolFilter(null);
    if (slide === 1) {
      setFoundSample([]);
      setCustomHidden([]);
      setHuntTarget(null);
      setHuntSolved(false);
      setBonusAnswers({});
      setCoachMood('wave');
      setCoachTone('neutral');
      setCoachMsg('School Treasure Map reset!');
    } else if (slide === 2 || slide === 3) {
      setFoundSample([]);
      setCoachMood('curious');
      setCoachTone('neutral');
      setCoachMsg('Markers reset! Find the hidden objects on the map.');
    } else if (slide === 4) {
      setCustomHidden([]);
      setHuntTarget(null);
      setHuntSolved(false);
      setCoachMood('curious');
      setCoachTone('neutral');
      setCoachMsg('Pick 3 campus spots to hide treasures.');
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
      new THREE.CylinderGeometry(30, 30, 0.3, 40),
      new THREE.MeshStandardMaterial({ color: 0x65c964, roughness: 0.9 })
    );
    outer.position.y = -0.15;
    scene.add(outer);

    const yard = new THREE.Mesh(
      new THREE.BoxGeometry(11.6, 0.08, 8.6),
      new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.85 })
    );
    yard.position.y = 0.04;
    yard.receiveShadow = true;
    scene.add(yard);

    const road = new THREE.Mesh(
      new THREE.BoxGeometry(16.0, 0.06, 1.8),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 })
    );
    road.position.set(0, 0.03, 5.5);
    scene.add(road);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.82 });
    const northWall = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.9, 0.25), wallMat);
    northWall.position.set(0, 0.45, -4.3);
    const westWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.9, 8.8), wallMat);
    westWall.position.set(-5.8, 0.45, 0);
    const eastWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.9, 8.8), wallMat);
    eastWall.position.set(5.8, 0.45, 0);
    scene.add(northWall, westWall, eastWall);

    const fenceMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.72 });
    const fenceL = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.55, 0.16), fenceMat);
    fenceL.position.set(-3.7, 0.28, 4.3);
    const fenceR = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.55, 0.16), fenceMat);
    fenceR.position.set(3.7, 0.28, 4.3);
    const gatePillarL = new THREE.Mesh(
      new THREE.BoxGeometry(0.35, 1.35, 0.35),
      new THREE.MeshStandardMaterial({ color: 0xea580c })
    );
    gatePillarL.position.set(-1.35, 0.675, 4.3);
    const gatePillarR = gatePillarL.clone();
    gatePillarR.position.set(1.35, 0.675, 4.3);
    scene.add(fenceL, fenceR, gatePillarL, gatePillarR);

    const pathMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85 });
    for (let pz = 3.6; pz >= -0.8; pz -= 0.9) {
      const stone = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 0.58), pathMat);
      stone.position.set(0, 0.09, pz);
      scene.add(stone);
    }

    const bldg = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 1.65, 2.1),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.65 })
    );
    bldg.position.set(0, 0.85, -2.5);
    const bldgRoof = new THREE.Mesh(
      new THREE.BoxGeometry(5.5, 0.24, 2.35),
      new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.52 })
    );
    bldgRoof.position.set(0, 1.75, -2.5);
    scene.add(bldg, bldgRoof);

    const tankLegs = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 0.8, 1.0),
      new THREE.MeshStandardMaterial({ color: 0x475569 })
    );
    tankLegs.position.set(-4.2, 0.4, -2.8);
    const tankDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.65, 1.05, 18),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 })
    );
    tankDrum.position.set(-4.2, 1.32, -2.8);
    scene.add(tankLegs, tankDrum);

    const garden = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.12, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.85 })
    );
    garden.position.set(3.2, 0.1, 0.2);
    scene.add(garden);

    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.38, 0.5),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 })
    );
    bench.position.set(3.6, 0.24, 2.2);
    scene.add(bench);

    [
      [-3.8, 2.3, 1.15],
      [4.2, -2.2, 1.0],
      [-4.6, 0.2, 0.9],
    ].forEach(([tx, tz, sc]) => {
      const tr = createStylizedTree(sc, 0x15803d, 'round');
      tr.position.set(tx, 0.05, tz);
      scene.add(tr);
    });

    const compass = createGroundCompassDisc(maxAnisotropy);
    compass.position.set(-6.9, 0.05, 3.6);
    compass.scale.setScalar(1.1);
    scene.add(compass);

    const spotVisuals: Record<
      CampusSpotId,
      { ring: THREE.Mesh; chest: THREE.Mesh; pad: THREE.Mesh }
    > = {} as Record<CampusSpotId, { ring: THREE.Mesh; chest: THREE.Mesh; pad: THREE.Mesh }>;

    TREASURE_SPOTS.forEach((spot) => {
      const grp = new THREE.Group();
      grp.position.set(spot.x, 0.11, spot.z);
      grp.userData.interactId = spot.id;

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.45, 0.65, 24),
        new THREE.MeshBasicMaterial({ color: 0xdc2626, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;

      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.55, 0.05, 18),
        new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.6 })
      );

      const chest = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.42, 0.42),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.45, roughness: 0.35 })
      );
      chest.position.y = 0.24;

      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 1.2, 1.4),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.y = 0.5;

      grp.add(ring, pad, chest, hit);
      scene.add(grp);
      spotVisuals[spot.id] = { ring, chest, pad };
    });

    return {
      update: () => {
        const st = stateRef.current;
        TREASURE_SPOTS.forEach((spot) => {
          const vis = spotVisuals[spot.id];
          if (st.slide < 4) {
            const isFound = st.foundSample.includes(spot.id) || (st.reveal && spot.sampleHidden);
            vis.ring.visible = spot.sampleHidden && !isFound;
            vis.pad.visible = false;
            vis.chest.visible = isFound;
          } else if (st.slide === 4) {
            const isPlaced = st.customHidden.includes(spot.id);
            vis.ring.visible = false;
            vis.pad.visible = !isPlaced && st.customHidden.length < 3;
            vis.chest.visible = isPlaced;
          } else {
            vis.ring.visible = false;
            vis.pad.visible = false;
            vis.chest.visible = spot.sampleHidden;
          }
        });
      },
    };
  };

  const clueText = currentBonus
    ? currentBonus.clue
    : slide === 2
    ? 'Look in the North-West corner of the schoolyard for the blue Water Tank!'
    : slide === 3
    ? 'Find all 4 red O rings: Water Tank, Oak Tree, Garden Bench, and East Wall.'
    : 'Tap 3 campus spots to plant golden treasure chests, then tap the target chest.';

  const answerText = currentBonus
    ? currentBonus.correct
    : 'Water Tank (NW), Oak Tree (SW), Garden Bench (SE), East Wall (NE)';

  const totalSlides = 4 + BONUS_STEPS.length;
  const dockAction =
    slide === 1
      ? { label: 'Start Activity', onClick: () => goToSlide(2) }
      : slide < totalSlides
      ? { label: 'Next Slide', onClick: () => goToSlide(slide + 1) }
      : { label: 'Next Page', onClick: nextTopic };

  return (
    <LessonStage>
      <LessonTopBar
        sectionLabel="Let Us Do"
        partLabel="School Map"
        subtitle="Symbols & Hidden Objects"
        totalSlides={totalSlides}
        currentSlide={slide}
        completedSlides={completedSlides}
        bonusFromSlide={5}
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
          kicker="Let Us Do · Book p. 176"
          headline={
            <>
              Make a <span className="text-blue-600">School Treasure Map</span>
            </>
          }
          body="Make a map showing the different places in your school. Make a key for the symbols used in the map. Mark the positions where things are hidden with red dots or flags and challenge your friends to find them."
          visual={<CompassRoseBadge size={115} />}
        />
      ) : (
        <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
          <QuestionHeader isBonus={Boolean(currentBonus)} className="text-[19px] sm:text-[21px]">
            {currentBonus
              ? currentBonus.question
              : slide === 2
              ? 'Use the School Map Key to locate the hidden object (red O) beside the Water Tank.'
              : slide === 3
              ? 'Mark all 4 hidden objects (red O markers) placed around the schoolyard.'
              : customHidden.length < 3
              ? `Hide 3 objects on your school map (${customHidden.length}/3 placed).`
              : `Find your hidden object at "${TREASURE_SPOTS.find((s) => s.id === huntTarget)?.label}".`}
          </QuestionHeader>

          <div className="flex-1 min-h-0 w-full overflow-hidden">
            <ThreeWorldCanvas
              onInit={initThreeScene}
              initialCamera={INITIAL_CAMERA}
              fov={43}
              rotateTopLeftCompass
              onPickObject={(id) => handleSpotSelect(id as CampusSpotId)}
              renderTrigger={`${slide}-${foundSample.join(',')}-${customHidden.join(',')}-${effectiveAnswer}`}
              skyColor={0xbae6fd}
              labels={[
                { id: 'sch-road', text: 'School Road', position: [0, 0.45, 5.5], variant: 'road' },
                { id: 'sch-bldg', text: 'School Building', position: [0, 2.25, -2.5], dotColor: '#ea580c', variant: 'muted' },
                ...TREASURE_SPOTS.map((spot) => ({
                  id: `spot-${spot.id}`,
                  text: spot.label,
                  position: [spot.x, spot.id === 'tankSpot' ? 2.15 : 0.95, spot.z] as [number, number, number],
                  dotColor:
                    slide < 4
                      ? foundSample.includes(spot.id)
                        ? '#16a34a'
                        : spot.sampleHidden
                        ? '#dc2626'
                        : undefined
                      : customHidden.includes(spot.id)
                      ? '#f59e0b'
                      : undefined,
                  active:
                    slide < 4
                      ? foundSample.includes(spot.id)
                      : slide === 4
                      ? customHidden.includes(spot.id)
                      : false,
                  onClick: slide <= 4 ? () => handleSpotSelect(spot.id) : undefined,
                })),
              ]}
              overlayTopLeft={
                <div className="rounded-full bg-white/95 p-1 shadow-sm border border-slate-200/90">
                  <CompassRoseBadge size={52} />
                </div>
              }
              overlayTopRight={
                <div className="w-[245px] sm:w-[270px] rounded-xl bg-white/95 border border-slate-200/90 p-2 shadow-sm">
                  <button
                    type="button"
                    onClick={() => setKeyOpen((o) => !o)}
                    className="w-full flex items-center justify-between text-xs font-semibold text-slate-800 cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin size={13} className="text-rose-600" />
                      <span>School Map Key</span>
                    </span>
                    {keyOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                  </button>
                  {keyOpen && (
                    <div className="grid grid-cols-3 gap-1 mt-1.5">
                      {SCHOOL_SYMBOLS.map((sym) => (
                        <button
                          key={sym.id}
                          type="button"
                          onClick={() => {
                            setActiveSymbolFilter(sym.id);
                            playMapSound('click');
                            setCoachMood('happy');
                            setCoachTone('neutral');
                            setCoachMsg(`${sym.label}: ${sym.desc}`);
                          }}
                          className={`px-1.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer truncate transition-colors ${
                            activeSymbolFilter === sym.id
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-50 hover:bg-slate-100 text-slate-700'
                          }`}
                        >
                          <span
                            className="w-2 h-2 rounded-sm shrink-0"
                            style={{ backgroundColor: sym.color }}
                          />
                          <span className="truncate">{sym.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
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
              {TREASURE_SPOTS.map((spot) => {
                const isFound = foundSample.includes(spot.id);
                const isCustom = customHidden.includes(spot.id);
                const activeState = slide < 4 ? isFound : isCustom;
                return (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={() => handleSpotSelect(spot.id)}
                    className={`min-h-[46px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      activeState
                        ? 'bg-emerald-600 border-emerald-700 text-white'
                        : 'bg-white hover:bg-blue-50/90 hover:border-blue-300 border-slate-200 text-slate-800'
                    }`}
                  >
                    {activeState && <CheckCircle2 size={15} className="shrink-0" />}
                    <span className="truncate">{spot.label}</span>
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

import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  METRO_LINE_META,
  METRO_STATIONS,
  MetroLineId,
  MetroStation,
} from './DelhiMetroMapSVG';
import { CompassRoseBadge } from './MapSceneShared';
import {
  CameraViewConfig,
  MapPinLabel,
  ThreeWorldCanvas,
  createGroundCompassDisc,
  createStylizedTree,
} from './ThreeWorldCanvas';

/** Convert NCERT 2D metro map coordinates (560 × 328) to 3D world coordinates (centered at origin) */
export function metroToWorld(mx: number, my: number): [number, number] {
  return [(mx - 280) * 0.042, (my - 164) * 0.042];
}

const LINE_HEIGHT: Record<MetroLineId, number> = {
  yellow: 0.42,
  blue: 0.56,
  red: 0.48,
  violet: 0.34,
  pink: 0.64,
  magenta: 0.38,
  green: 0.46,
  airport: 0.72,
};

const METRO_BRANCHES: Array<{ id: MetroLineId; pts: Array<[number, number]> }> = [
  { id: 'red', pts: [[75, 40], [268, 40], [465, 40]] },
  { id: 'yellow', pts: [[268, 22], [268, 88], [268, 126], [268, 162], [268, 196], [268, 230], [268, 252], [268, 269], [268, 288], [210, 312]] },
  { id: 'blue', pts: [[46, 215], [84, 190], [108, 152], [145, 122], [268, 126], [356, 126], [416, 126], [505, 94]] },
  { id: 'blue', pts: [[416, 126], [422, 174], [486, 205], [438, 224]] },
  { id: 'airport', pts: [[46, 215], [138, 215], [268, 88]] },
  { id: 'green', pts: [[52, 74], [145, 74], [145, 122]] },
  { id: 'violet', pts: [[268, 40], [325, 96], [268, 162], [364, 230], [382, 280]] },
  { id: 'pink', pts: [[108, 152], [268, 196], [422, 174], [460, 118]] },
  { id: 'magenta', pts: [[84, 190], [268, 230], [364, 230], [438, 224]] },
];

const INITIAL_CAMERA: CameraViewConfig = {
  position: [-0.8, 12.6, 15.8],
  target: [0.0, 0.25, 0.2],
};

// Keep labels clean & non-overlapping in 3D view
const PRIORITY_LABEL_IDS = new Set([
  'qutb_minar',
  'saket',
  'hauz_khas',
  'ina',
  'central_sec',
  'rajiv_chowk',
  'supreme_court',
  'yamuna_bank',
  'kashmeri_gate',
  'kalkaji_mandir',
  'botanical_garden',
  'mayur_vihar',
  'dwarka_sec_21',
  'new_delhi_stn',
  'rajouri_garden',
  'janakpuri_west',
  'mundka',
  'dilshad_garden',
  'vaishali',
  'noida_cc',
  'badarpur',
  'aerocity',
]);

function makeCityGridTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#edf3eb';
    ctx.fillRect(0, 0, size, size);
    // Subtle city blocks
    ctx.fillStyle = '#d7e2d5';
    for (let y = 8; y < size; y += 32) {
      for (let x = 8; x < size; x += 32) {
        if ((x * 7 + y * 13) % 5 !== 0) {
          ctx.fillRect(x, y, 22, 22);
        }
      }
    }
    // Fine arterial roads
    ctx.strokeStyle = '#c4d1c2';
    ctx.lineWidth = 2;
    for (let i = 0; i <= size; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  tex.anisotropy = anisotropy;
  return tex;
}

/** Composite Qutb Minar monument (7 parts) */
function createQutbMinar(): THREE.Group {
  const g = new THREE.Group();
  const sandstone = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.78 });
  const trim = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.65 });
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.55, 0.14, 14), trim);
  plinth.position.y = 0.07;
  const t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.78, 16), sandstone);
  t1.position.y = 0.52;
  t1.castShadow = true;
  const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.32, 0.08, 16), trim);
  b1.position.y = 0.92;
  const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.27, 0.62, 16), sandstone);
  t2.position.y = 1.25;
  t2.castShadow = true;
  const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.07, 16), trim);
  b2.position.y = 1.56;
  const t3 = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.19, 0.48, 14), trim);
  t3.position.y = 1.82;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), sandstone);
  cap.position.y = 2.08;
  g.add(plinth, t1, b1, t2, b2, t3, cap);
  return g;
}

/** Composite Supreme Court dome monument (5 parts) */
function createSupremeCourtDome(): THREE.Group {
  const g = new THREE.Group();
  const marble = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
  const redStone = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.75 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.22, 0.78), redStone);
  base.position.y = 0.11;
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.42, 0.62), marble);
  body.position.y = 0.42;
  body.castShadow = true;
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.29, 0.24, 18), marble);
  drum.position.y = 0.74;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.27, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
    marble
  );
  dome.position.y = 0.85;
  dome.castShadow = true;
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 8), new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.15, roughness: 0.25 }));
  spire.position.y = 1.2;
  g.add(base, body, drum, dome, spire);
  return g;
}

/** Composite India Gate arch (4 parts) */
function createIndiaGate(): THREE.Group {
  const g = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.75 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65 });
  const left = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.85, 0.26), stone);
  left.position.set(-0.22, 0.425, 0);
  left.castShadow = true;
  const right = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.85, 0.26), stone);
  right.position.set(0.22, 0.425, 0);
  right.castShadow = true;
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.26, 0.3), stone);
  top.position.set(0, 0.88, 0);
  top.castShadow = true;
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.08, 0.36), capMat);
  cornice.position.set(0, 1.04, 0);
  g.add(left, right, top, cornice);
  return g;
}

/** Composite Lotus Temple (white petal layers) */
function createLotusTemple(): THREE.Group {
  const g = new THREE.Group();
  const marble = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.38 });
  const pool = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.6, 0.06, 20),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.18, metalness: 0.04 })
  );
  pool.position.y = 0.03;
  g.add(pool);
  const petalGeo = new THREE.ConeGeometry(0.16, 0.62, 6);
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const petal = new THREE.Mesh(petalGeo, marble);
    petal.position.set(Math.cos(ang) * 0.22, 0.32, Math.sin(ang) * 0.22);
    petal.rotation.z = Math.cos(ang) * 0.25;
    petal.rotation.x = -Math.sin(ang) * 0.25;
    petal.castShadow = true;
    g.add(petal);
  }
  const core = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.72, 8), marble);
  core.position.y = 0.4;
  g.add(core);
  return g;
}

/** Composite 3-car sleek Delhi Metro Train */
function createMetroTrain(): THREE.Group {
  const g = new THREE.Group();
  const silver = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.12, roughness: 0.28 });
  const stripe = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2, metalness: 0.08 });
  const glow = new THREE.MeshBasicMaterial({ color: 0xfde047 });
  const carBodyGeo = new THREE.BoxGeometry(0.34, 0.28, 0.54);
  const carBandGeo = new THREE.BoxGeometry(0.36, 0.08, 0.55);
  const carWinGeo = new THREE.BoxGeometry(0.35, 0.09, 0.38);

  const offsets = [-0.62, 0, 0.62];
  offsets.forEach((zOff, idx) => {
    const car = new THREE.Group();
    car.position.z = zOff;
    const body = new THREE.Mesh(carBodyGeo, silver);
    body.position.y = 0.18;
    body.castShadow = true;
    const band = new THREE.Mesh(carBandGeo, stripe);
    band.position.y = 0.18;
    const win = new THREE.Mesh(carWinGeo, glass);
    win.position.y = 0.24;
    car.add(body, band, win);
    if (idx === 2) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), glow);
      lamp.position.set(0, 0.17, 0.28);
      car.add(lamp);
    }
    g.add(car);
  });
  return g;
}

export interface DelhiMetro3DMapProps {
  highlightLine?: MetroLineId | null;
  highlightInterchanges?: boolean;
  selectedStationId?: string | null;
  activeRoutePoints?: Array<[number, number]>;
  animateTrain?: boolean;
  routeResetKey?: string | number;
  onClickStation?: (station: MetroStation) => void;
  overlayTopRight?: React.ReactNode;
  className?: string;
}

export const DelhiMetro3DMap: React.FC<DelhiMetro3DMapProps> = ({
  highlightLine = null,
  highlightInterchanges = false,
  selectedStationId = null,
  activeRoutePoints = [],
  animateTrain = false,
  routeResetKey = '',
  onClickStation,
  overlayTopRight,
  className = '',
}) => {
  const propsRef = useRef({
    highlightLine,
    highlightInterchanges,
    selectedStationId,
    activeRoutePoints,
    animateTrain,
    routeResetKey,
    onClickStation,
  });
  propsRef.current = {
    highlightLine,
    highlightInterchanges,
    selectedStationId,
    activeRoutePoints,
    animateTrain,
    routeResetKey,
    onClickStation,
  };

  // Projected HTML pin labels for crisp readability at any tilt/zoom
  const labels = useMemo<MapPinLabel[]>(() => {
    const out: MapPinLabel[] = [];
    METRO_STATIONS.forEach((st) => {
      const isKey = PRIORITY_LABEL_IDS.has(st.id) || selectedStationId === st.id;
      const onHighlightedLine = highlightLine ? st.lines.includes(highlightLine) : false;
      const isInterHi = highlightInterchanges && st.interchange;
      if (!isKey && !onHighlightedLine && !isInterHi) return;

      const [wx, wz] = metroToWorld(st.x, st.y);
      const isSelected = selectedStationId === st.id;
      const isHeroMonument = st.id === 'qutb_minar' || st.id === 'supreme_court';
      const primaryColor = METRO_LINE_META[st.lines[0]].color;

      out.push({
        id: `st-${st.id}`,
        text: st.name,
        position: [wx, isHeroMonument ? 1.5 : st.interchange ? 0.98 : 0.78, wz],
        dotColor: primaryColor,
        active: isSelected,
        variant: isSelected
          ? 'accent'
          : isInterHi
          ? 'danger'
          : isHeroMonument
          ? 'default'
          : 'muted',
        onClick: onClickStation ? () => onClickStation(st) : undefined,
      });
    });

    // Yamuna River label
    const [yx, yz] = metroToWorld(392, 65);
    out.push({
      id: 'yamuna-river',
      text: 'Yamuna River',
      position: [yx + 0.35, 0.25, yz],
      dotColor: '#0284c7',
      variant: 'muted',
    });
    return out;
  }, [highlightLine, highlightInterchanges, selectedStationId, onClickStation]);

  const initThreeScene = ({
    scene,
    maxAnisotropy,
  }: {
    scene: THREE.Scene;
    maxAnisotropy: number;
  }) => {
    // Extended subtle terrain horizon
    const outer = new THREE.Mesh(
      new THREE.CylinderGeometry(42, 42, 0.35, 56),
      new THREE.MeshStandardMaterial({ color: 0xa7dba8, roughness: 0.92 })
    );
    outer.position.y = -0.25;
    outer.receiveShadow = true;
    scene.add(outer);

    // Raised Delhi city relief slab with subtle street block texture
    const cityTex = makeCityGridTexture(maxAnisotropy);
    const cityBase = new THREE.Mesh(
      new THREE.BoxGeometry(24.5, 0.22, 15.2),
      new THREE.MeshStandardMaterial({ map: cityTex, roughness: 0.88 })
    );
    cityBase.position.y = -0.11;
    cityBase.receiveShadow = true;
    scene.add(cityBase);

    // Green park zones (Central Ridge, Deer Park, Noida Greens)
    const parkMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.9 });
    const parks: Array<[number, number, number, number]> = [
      [180, 145, 3.2, 2.2],
      [252, 240, 2.8, 1.8],
      [355, 165, 2.1, 1.6],
      [448, 232, 3.0, 2.2],
      [110, 92, 2.6, 1.5],
    ];
    parks.forEach(([px, py, sx, sz]) => {
      const [wx, wz] = metroToWorld(px, py);
      const p = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.05, 18), parkMat);
      p.scale.set(sx * 0.5, 1, sz * 0.5);
      p.position.set(wx, 0.025, wz);
      p.receiveShadow = true;
      scene.add(p);
    });

    // Shimmering Yamuna River curved ribbon running North -> South
    const riverPts = [
      [380, -8],
      [392, 70],
      [386, 140],
      [396, 220],
      [412, 336],
    ].map(([rx, ry]) => {
      const [wx, wz] = metroToWorld(rx, ry);
      return new THREE.Vector3(wx, 0.035, wz);
    });
    const riverCurve = new THREE.CatmullRomCurve3(riverPts);
    const riverGeo = new THREE.TubeGeometry(riverCurve, 44, 0.56, 12, false);
    riverGeo.scale(1, 0.09, 1);
    const riverMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.18,
      metalness: 0.04,
    });
    const riverMesh = new THREE.Mesh(riverGeo, riverMat);
    riverMesh.position.y = 0.02;
    scene.add(riverMesh);

    // Subtle low-rise city skyline blocks scattered tastefully outside track corridors
    const bldgMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 });
    const bldgTopMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.68 });
    const skylineBlocks: Array<[number, number, number, number, number]> = [
      [195, 62, 0.55, 0.65, 0.45],
      [215, 76, 0.45, 0.5, 0.45],
      [310, 66, 0.55, 0.58, 0.5],
      [325, 148, 0.52, 0.7, 0.48],
      [460, 148, 0.5, 0.55, 0.48],
      [490, 178, 0.55, 0.62, 0.52],
      [165, 185, 0.48, 0.45, 0.46],
      [318, 268, 0.55, 0.52, 0.48],
      [92, 112, 0.48, 0.48, 0.46],
      [220, 200, 0.46, 0.44, 0.44],
      [345, 88, 0.42, 0.52, 0.42],
      [482, 128, 0.44, 0.48, 0.42],
    ];
    skylineBlocks.forEach(([bx, by, w, h, d]) => {
      const [wx, wz] = metroToWorld(bx, by);
      const blk = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bldgMat);
      blk.position.set(wx, h / 2, wz);
      blk.castShadow = true;
      blk.receiveShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.04, d + 0.04), bldgTopMat);
      cap.position.set(wx, h + 0.02, wz);
      scene.add(blk, cap);
    });

    // Trees around parks
    [
      [172, 140], [190, 152], [244, 246], [254, 224],
      [348, 162], [442, 242], [456, 220], [104, 96],
    ].forEach(([tx, ty]) => {
      const [wx, wz] = metroToWorld(tx, ty);
      const tr = createStylizedTree(0.45, 0x16a34a, 'round');
      tr.position.set(wx, 0.02, wz);
      scene.add(tr);
    });

    // Iconic 3D Delhi Monuments
    const [qX, qZ] = metroToWorld(252, 272);
    const qutb = createQutbMinar();
    qutb.position.set(qX, 0.02, qZ);
    scene.add(qutb);

    const [scX, scZ] = metroToWorld(356, 108);
    const scDome = createSupremeCourtDome();
    scDome.position.set(scX, 0.02, scZ);
    scene.add(scDome);

    const [igX, igZ] = metroToWorld(296, 154);
    const indiaGate = createIndiaGate();
    indiaGate.position.set(igX, 0.02, igZ);
    scene.add(indiaGate);

    const [ltX, ltZ] = metroToWorld(384, 212);
    const lotus = createLotusTemple();
    lotus.position.set(ltX, 0.02, ltZ);
    scene.add(lotus);

    // Ground Compass Rose in South-West corner
    const compass = createGroundCompassDisc(maxAnisotropy);
    compass.position.set(-9.4, 0.04, 5.2);
    compass.scale.setScalar(1.15);
    scene.add(compass);

    // Elevated 3D Metro Lines (TubeGeometry) + concrete viaduct piers
    const lineMeshes: Array<{ id: MetroLineId; mat: THREE.MeshStandardMaterial }> = [];
    const pierMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.78 });
    const pierGeo = new THREE.CylinderGeometry(0.055, 0.075, 1, 8);

    METRO_BRANCHES.forEach((branch) => {
      const y = LINE_HEIGHT[branch.id];
      const meta = METRO_LINE_META[branch.id];
      const vecs = branch.pts.map(([px, py]) => {
        const [wx, wz] = metroToWorld(px, py);
        return new THREE.Vector3(wx, y, wz);
      });

      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(meta.color),
        roughness: 0.32,
        metalness: 0.12,
        transparent: true,
        opacity: 1,
      });

      for (let i = 0; i < vecs.length - 1; i++) {
        const curve = new THREE.LineCurve3(vecs[i], vecs[i + 1]);
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 6, 0.105, 10, false),
          mat
        );
        tube.castShadow = true;
        scene.add(tube);

        // Viaduct support pillars at endpoints
        const pier = new THREE.Mesh(pierGeo, pierMat);
        pier.scale.set(1, y, 1);
        pier.position.set(vecs[i].x, y / 2, vecs[i].z);
        scene.add(pier);
      }
      const last = vecs[vecs.length - 1];
      const lastPier = new THREE.Mesh(pierGeo, pierMat);
      lastPier.scale.set(1, y, 1);
      lastPier.position.set(last.x, y / 2, last.z);
      scene.add(lastPier);

      lineMeshes.push({ id: branch.id, mat });
    });

    // 3D Station Platforms & Interchange Rings (shared geometries across all stations)
    const stationHalos: Record<string, THREE.Mesh> = {};
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 });
    const lineDotMats: Partial<Record<MetroLineId, THREE.MeshStandardMaterial>> = {};
    (Object.keys(METRO_LINE_META) as MetroLineId[]).forEach((lid) => {
      lineDotMats[lid] = new THREE.MeshStandardMaterial({
        color: new THREE.Color(METRO_LINE_META[lid].color),
        roughness: 0.3,
      });
    });

    const colGeoStd = new THREE.CylinderGeometry(0.1, 0.12, 1, 12);
    const colGeoInt = new THREE.CylinderGeometry(0.16, 0.19, 1, 12);
    const ringGeoStd = new THREE.CylinderGeometry(0.19, 0.19, 0.08, 16);
    const ringGeoInt = new THREE.CylinderGeometry(0.28, 0.28, 0.08, 18);
    const capGeoStd = new THREE.CylinderGeometry(0.11, 0.11, 0.1, 14);
    const capGeoInt = new THREE.CylinderGeometry(0.19, 0.19, 0.1, 16);
    const haloGeoStd = new THREE.TorusGeometry(0.34, 0.055, 8, 20);
    const haloGeoInt = new THREE.TorusGeometry(0.42, 0.055, 8, 20);
    const hitGeo = new THREE.CylinderGeometry(0.48, 0.48, 1.3, 10);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });

    METRO_STATIONS.forEach((st) => {
      const [wx, wz] = metroToWorld(st.x, st.y);
      const y = Math.max(...st.lines.map((l) => LINE_HEIGHT[l])) + 0.08;
      const grp = new THREE.Group();
      grp.position.set(wx, 0, wz);
      grp.userData.interactId = st.id;

      // Pedestal column supporting station hub
      const col = new THREE.Mesh(st.interchange ? colGeoInt : colGeoStd, whiteMat);
      col.scale.y = y;
      col.position.y = y / 2;
      grp.add(col);

      // Station top disc
      const ring = new THREE.Mesh(
        st.interchange ? ringGeoInt : ringGeoStd,
        st.interchange ? darkMat : lineDotMats[st.lines[0]] ?? darkMat
      );
      ring.position.y = y + 0.02;
      grp.add(ring);

      const cap = new THREE.Mesh(st.interchange ? capGeoInt : capGeoStd, whiteMat);
      cap.position.y = y + 0.03;
      grp.add(cap);

      // Selection / Interchange highlight ring
      const halo = new THREE.Mesh(
        st.interchange ? haloGeoInt : haloGeoStd,
        new THREE.MeshBasicMaterial({ color: 0xf59e0b })
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.y = y + 0.09;
      halo.visible = false;
      grp.add(halo);
      stationHalos[st.id] = halo;

      // Generous invisible tap target
      const hit = new THREE.Mesh(hitGeo, hitMat);
      hit.position.y = 0.6;
      grp.add(hit);

      scene.add(grp);
    });

    // Dynamic active route ribbon (for Page 9 route comparisons)
    const activeRouteGroup = new THREE.Group();
    scene.add(activeRouteGroup);
    const activeRouteMat = new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    });
    let lastRouteSig = '';
    let lastResetSig = '';
    let cachedPts: THREE.Vector3[] = [];
    let cachedLens: number[] = [];
    let cachedTotal = 0;
    let trainProgressLocal = 0;

    // Animated 3D Metro Train
    const trainGroup = createMetroTrain();
    trainGroup.visible = false;
    scene.add(trainGroup);

    const tmpPos = new THREE.Vector3();
    const tmpNext = new THREE.Vector3();

    return {
      update: (elapsed: number, delta: number) => {
        const p = propsRef.current;

        // Highlight / dim metro lines smoothly
        lineMeshes.forEach(({ id, mat }) => {
          const dimmed = Boolean(p.highlightLine && p.highlightLine !== id);
          mat.opacity = dimmed ? 0.18 : 1;
          mat.emissive.setHex(p.highlightLine === id ? mat.color.getHex() : 0x000000);
          mat.emissiveIntensity = p.highlightLine === id ? 0.35 : 0;
        });

        // Update station highlight halos
        const anyHalo = Boolean(p.selectedStationId || p.highlightInterchanges);
        if (anyHalo) {
          const pulse = 1 + Math.sin(elapsed * 4.5) * 0.08;
          METRO_STATIONS.forEach((st) => {
            const h = stationHalos[st.id];
            const isSel = p.selectedStationId === st.id;
            const isInter = p.highlightInterchanges && st.interchange;
            h.visible = Boolean(isSel || isInter);
            if (h.visible) {
              h.scale.set(pulse, pulse, 1);
              (h.material as THREE.MeshBasicMaterial).color.setHex(isSel ? 0x2563eb : 0xf59e0b);
            }
          });
        } else {
          METRO_STATIONS.forEach((st) => {
            stationHalos[st.id].visible = false;
          });
        }

        const resetSig = String(p.routeResetKey ?? '');
        if (resetSig !== lastResetSig) {
          lastResetSig = resetSig;
          trainProgressLocal = 0;
        }

        // Rebuild glowing active route tube & cached vectors ONLY when route changes
        const sig = p.activeRoutePoints.map((pt) => pt.join(',')).join('|');
        if (sig !== lastRouteSig) {
          lastRouteSig = sig;
          trainProgressLocal = 0;
          cachedPts = [];
          cachedLens = [];
          cachedTotal = 0;
          while (activeRouteGroup.children.length > 0) {
            const child = activeRouteGroup.children[0] as THREE.Mesh;
            child.geometry?.dispose();
            activeRouteGroup.remove(child);
          }
          if (p.activeRoutePoints.length >= 2) {
            cachedPts = p.activeRoutePoints.map(([mx, my]) => {
              const [wx, wz] = metroToWorld(mx, my);
              return new THREE.Vector3(wx, 0.86, wz);
            });
            for (let i = 0; i < cachedPts.length - 1; i++) {
              const segCurve = new THREE.LineCurve3(cachedPts[i], cachedPts[i + 1]);
              const segTube = new THREE.Mesh(
                new THREE.TubeGeometry(segCurve, 6, 0.14, 10, false),
                activeRouteMat
              );
              activeRouteGroup.add(segTube);
              const d = cachedPts[i].distanceTo(cachedPts[i + 1]);
              cachedLens.push(d);
              cachedTotal += d;
            }
          }
        }

        // Move 3D Metro Train smoothly inside Three loop (zero React re-renders!)
        if (cachedPts.length >= 2) {
          trainGroup.visible = true;
          if (p.animateTrain) {
            trainProgressLocal = (trainProgressLocal + delta * 0.24) % 1;
          }
          const target = THREE.MathUtils.clamp(trainProgressLocal, 0, 1) * cachedTotal;
          let acc = 0;
          for (let i = 0; i < cachedLens.length; i++) {
            if (target <= acc + cachedLens[i] || i === cachedLens.length - 1) {
              const t = cachedLens[i] > 0 ? THREE.MathUtils.clamp((target - acc) / cachedLens[i], 0, 1) : 0;
              tmpPos.lerpVectors(cachedPts[i], cachedPts[i + 1], t);
              tmpNext.copy(cachedPts[i + 1]);
              trainGroup.position.copy(tmpPos);
              trainGroup.rotation.y = Math.atan2(tmpNext.x - cachedPts[i].x, tmpNext.z - cachedPts[i].z);
              break;
            }
            acc += cachedLens[i];
          }
        } else {
          trainGroup.visible = false;
        }

        return Boolean((p.animateTrain && cachedPts.length >= 2) || anyHalo);
      },
      dispose: () => {
        activeRouteMat.dispose();
        cityTex.dispose();
      },
    };
  };

  return (
    <ThreeWorldCanvas
      onInit={initThreeScene}
      initialCamera={INITIAL_CAMERA}
      labels={labels}
      renderTrigger={`${highlightLine ?? ''}-${highlightInterchanges}-${selectedStationId ?? ''}-${activeRoutePoints.length}-${animateTrain}-${routeResetKey}`}
      onPickObject={(id) => {
        const st = METRO_STATIONS.find((s) => s.id === id);
        if (st) propsRef.current.onClickStation?.(st);
      }}
      skyColor={0xc7e7fc}
      fogNear={46}
      fogFar={115}
      fov={42}
      rotateTopLeftCompass
      minDistance={6}
      maxDistance={32}
      className={className}
      overlayTopLeft={
        <div className="rounded-full bg-white/95 p-1 shadow-sm border border-slate-200/90">
          <CompassRoseBadge size={50} />
        </div>
      }
      overlayTopRight={overlayTopRight}
    />
  );
};

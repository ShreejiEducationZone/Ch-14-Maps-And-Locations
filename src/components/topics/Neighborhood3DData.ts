import * as THREE from 'three';
import {
  MapPinLabel,
  createGroundCompassDisc,
  createHouseGroup,
  createStylizedTree,
  makeGrassTexture,
} from './ThreeWorldCanvas';

/**
 * Shared 3D Town Neighborhood matching NCERT Class 5 Ch 14 p. 174 (Bus Route & Houses).
 * Coordinate convention: North = -Z, South = +Z, East = +X, West = -X.
 */
export interface TownSceneRefs {
  busGroup: THREE.Group;
  routePoints: THREE.Vector3[];
  highlightRing: THREE.Mesh;
  customRouteTube: THREE.Group;
  landmarkCoords: Record<string, [number, number]>;
}

export const NEIGHBORHOOD_PIN_LABELS: MapPinLabel[] = [
  { id: 'lbl-hosp-road', text: 'Hospital Road', position: [-0.8, 0.45, -6.2], variant: 'road' },
  { id: 'lbl-mkt-road', text: 'Market Road', position: [-0.5, 0.45, 5.6], variant: 'road' },
  { id: 'lbl-park-road', text: 'Park Road', position: [5.2, 0.45, 0.3], variant: 'road' },
  { id: 'lbl-hospital', text: 'Hospital', position: [-1.4, 2.55, -9.0], dotColor: '#dc2626' },
  { id: 'lbl-parking', text: 'Parking', position: [-0.8, 0.75, 7.6], dotColor: '#eab308' },
  { id: 'lbl-ravi', text: "Ravi's House", position: [-8.6, 2.0, 3.3], dotColor: '#ea580c' },
  { id: 'lbl-rohan', text: "Rohan's House", position: [-8.6, 2.0, 0.1], dotColor: '#0284c7' },
  { id: 'lbl-lali', text: "Lali's House", position: [-8.6, 2.0, -3.1], dotColor: '#db2777' },
  { id: 'lbl-tinku', text: "Tinku's House", position: [-2.8, 2.0, -3.6], dotColor: '#16a34a' },
  { id: 'lbl-golu', text: "Golu's House", position: [-0.2, 2.0, -3.6], dotColor: '#d97706' },
  { id: 'lbl-jaideep', text: "Jaideep's House", position: [2.7, 2.0, -1.6], dotColor: '#4f46e5' },
  { id: 'lbl-prem', text: "Prem's House", position: [7.6, 2.0, -1.4], dotColor: '#ea580c' },
  { id: 'lbl-raju', text: "Raju's House", position: [7.6, 2.0, 2.2], dotColor: '#059669' },
  { id: 'lbl-park', text: "Children's Park", position: [8.4, 1.85, -6.0], dotColor: '#16a34a' },
  { id: 'lbl-court', text: 'Basketball Court', position: [2.5, 1.45, 2.2], dotColor: '#ea580c', variant: 'muted' },
  { id: 'lbl-shop', text: 'Shopping Centre', position: [-1.2, 2.1, 3.2], dotColor: '#2563eb' },
  { id: 'lbl-s1', text: 'Stop 1 (S1)', position: [4.1, 2.05, -6.9], dotColor: '#dc2626', variant: 'danger' },
  { id: 'lbl-s2', text: 'Stop 2 (S2)', position: [-2.8, 2.05, 4.7], dotColor: '#dc2626', variant: 'danger' },
];

export function buildNeighborhood3D(
  scene: THREE.Scene,
  maxAnisotropy: number
): TownSceneRefs {
  // Rich textured suburban turf base
  const grassTex = makeGrassTexture('#72c86c', '#53ad4f', maxAnisotropy);
  const groundMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92 });
  const ground = new THREE.Mesh(new THREE.CylinderGeometry(40, 40, 0.3, 56), groundMat);
  ground.position.y = -0.15;
  ground.receiveShadow = true;
  scene.add(ground);

  // Raised Sidewalk / Curb Beds underneath asphalt roads
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.88 });
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.82 });
  const dashMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const roadW = 1.7;
  const curbW = 2.18;

  const dashGeoH = new THREE.BoxGeometry(0.62, 0.015, 0.09);
  const dashGeoV = new THREE.BoxGeometry(0.09, 0.015, 0.62);
  const addRoad = (cx: number, cz: number, lenX: number, lenZ: number, horiz: boolean) => {
    const curb = new THREE.Mesh(
      new THREE.BoxGeometry(horiz ? lenX + 0.48 : curbW, 0.05, horiz ? curbW : lenZ + 0.48),
      curbMat
    );
    curb.position.set(cx, 0.025, cz);
    curb.receiveShadow = true;
    scene.add(curb);

    const asphalt = new THREE.Mesh(
      new THREE.BoxGeometry(horiz ? lenX : roadW, 0.07, horiz ? roadW : lenZ),
      roadMat
    );
    asphalt.position.set(cx, 0.04, cz);
    asphalt.receiveShadow = true;
    scene.add(asphalt);

    // Crisp dashed lane centerlines
    const count = Math.floor((horiz ? lenX : lenZ) / 1.45);
    const start = -(count - 1) * 0.725;
    const dGeo = horiz ? dashGeoH : dashGeoV;
    for (let i = 0; i < count; i++) {
      const off = start + i * 1.45;
      const dash = new THREE.Mesh(dGeo, dashMat);
      dash.position.set(horiz ? cx + off : cx, 0.08, horiz ? cz : cz + off);
      scene.add(dash);
    }
  };

  addRoad(-6.2, -0.3, roadW, 13.6, false); // West Street
  addRoad(0.6, -6.2, 15.2, roadW, true); // Hospital Road
  addRoad(5.2, -0.3, roadW, 13.4, false); // Park Road
  addRoad(-0.5, 5.6, 13.0, roadW, true); // Market Road

  // Zebra crosswalk stripes at the main intersections
  const crossGeoH = new THREE.BoxGeometry(0.16, 0.015, 0.55);
  const crossGeoV = new THREE.BoxGeometry(0.55, 0.015, 0.16);
  const addCrosswalk = (cx: number, cz: number, horiz: boolean) => {
    const cGeo = horiz ? crossGeoH : crossGeoV;
    for (let s = -2; s <= 2; s++) {
      const stripe = new THREE.Mesh(cGeo, dashMat);
      stripe.position.set(cx + (horiz ? s * 0.28 : 0), 0.082, cz + (horiz ? 0 : s * 0.28));
      scene.add(stripe);
    }
  };
  addCrosswalk(-6.2, -5.0, true);
  addCrosswalk(-5.0, -6.2, false);
  addCrosswalk(4.0, -6.2, false);
  addCrosswalk(5.2, -5.0, true);
  addCrosswalk(-5.0, 5.6, false);
  addCrosswalk(4.0, 5.6, false);

  const landmarkCoords: Record<string, [number, number]> = {
    parking: [-0.8, 7.6],
    ravi: [-8.6, 3.3],
    rohan: [-8.6, 0.1],
    lali: [-8.6, -3.1],
    hospital: [-1.4, -9.0],
    tinku: [-2.8, -3.6],
    golu: [-0.2, -3.6],
    s1: [4.1, -6.9],
    park: [8.4, -6.0],
    jaideep: [2.7, -1.6],
    prem: [7.6, -1.4],
    court: [2.5, 2.2],
    raju: [7.6, 2.2],
    shopping: [-1.2, 3.2],
    s2: [-2.8, 4.7],
  };

  // PARKING Pad (South) with parking lines
  const parkingPad = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.08, 2.3),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 })
  );
  parkingPad.position.set(-0.8, 0.04, 7.6);
  parkingPad.receiveShadow = true;
  scene.add(parkingPad);
  const bayMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.6 });
  [-1.9, -0.8, 0.3].forEach((bx) => {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.015, 1.8), bayMat);
    line.position.set(bx, 0.086, 7.6);
    scene.add(line);
  });

  // Composite HOSPITAL Building (North of Hospital Road) + tiny parked ambulance
  const hospGroup = new THREE.Group();
  hospGroup.position.set(-1.4, 0, -9.0);
  hospGroup.userData.interactId = 'hospital';
  const hospWall = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 1.85, 2.15),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.52 })
  );
  hospWall.position.y = 0.925;
  hospWall.castShadow = true;
  const hospRoof = new THREE.Mesh(
    new THREE.BoxGeometry(4.62, 0.24, 2.35),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 })
  );
  hospRoof.position.y = 1.97;
  const hospGlass = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.18, metalness: 0.05 });
  [-1.3, 1.3].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.5, 0.06), hospGlass);
    win.position.set(wx, 1.25, 1.09);
    hospGroup.add(win);
  });
  const crossV = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.85, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xdc2626 })
  );
  crossV.position.set(0, 1.12, 1.1);
  const crossH = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 0.28, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xdc2626 })
  );
  crossH.position.set(0, 1.12, 1.1);
  // Parked ambulance beside entrance
  const amb = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 0.55, 0.55),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })
  );
  amb.position.set(2.9, 0.28, 0.6);
  amb.castShadow = true;
  const ambStripe = new THREE.Mesh(
    new THREE.BoxGeometry(1.02, 0.1, 0.57),
    new THREE.MeshStandardMaterial({ color: 0xef4444 })
  );
  ambStripe.position.set(2.9, 0.28, 0.6);
  hospGroup.add(hospWall, hospRoof, crossV, crossH, amb, ambStripe);
  scene.add(hospGroup);

  // Place composite gable-roofed houses
  const placeHouse = (
    id: string,
    wall: number,
    roof: number,
    yaw = 0
  ) => {
    const [hx, hz] = landmarkCoords[id];
    const g = new THREE.Group();
    g.position.set(hx, 0, hz);
    g.userData.interactId = id;
    const hMesh = createHouseGroup(wall, roof, 0.96);
    hMesh.rotation.y = yaw;
    g.add(hMesh);
    scene.add(g);
  };

  placeHouse('ravi', 0xfef08a, 0xea580c, Math.PI / 2);
  placeHouse('rohan', 0xbae6fd, 0x0284c7, Math.PI / 2);
  placeHouse('lali', 0xfbcfe8, 0xdb2777, Math.PI / 2);
  placeHouse('tinku', 0xd9f99d, 0x16a34a, Math.PI);
  placeHouse('golu', 0xfde68a, 0xd97706, Math.PI);
  placeHouse('jaideep', 0xe0e7ff, 0x4f46e5, Math.PI / 2);
  placeHouse('prem', 0xfed7aa, 0xea580c, -Math.PI / 2);
  placeHouse('raju', 0xa7f3d0, 0x059669, -Math.PI / 2);

  // Children's Park (North-East) with fence, slide, swings, bench
  const parkGroup = new THREE.Group();
  parkGroup.position.set(8.4, 0, -6.0);
  parkGroup.userData.interactId = 'park';
  const parkTurf = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 0.08, 3.2),
    new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.85 })
  );
  parkTurf.position.y = 0.04;
  parkTurf.receiveShadow = true;
  const slideTower = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 1.15, 0.55),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42 })
  );
  slideTower.position.set(-0.65, 0.58, -0.35);
  slideTower.castShadow = true;
  const slideRamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.08, 1.15),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 })
  );
  slideRamp.rotation.x = 0.65;
  slideRamp.position.set(-0.65, 0.5, 0.35);
  const bench = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.24, 0.32),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.72 })
  );
  bench.position.set(0.75, 0.16, 0.85);
  const parkTree = createStylizedTree(0.88, 0x15803d, 'round');
  parkTree.position.set(0.95, 0.05, -0.45);
  parkGroup.add(parkTurf, slideTower, slideRamp, bench, parkTree);
  scene.add(parkGroup);

  // Basketball Court with crisp white boundary line
  const courtGroup = new THREE.Group();
  courtGroup.position.set(2.5, 0, 2.2);
  courtGroup.userData.interactId = 'court';
  const courtFloor = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.08, 1.85),
    new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.72 })
  );
  courtFloor.position.y = 0.04;
  courtFloor.receiveShadow = true;
  const centerLine = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.015, 1.75),
    dashMat
  );
  centerLine.position.y = 0.085;
  const hoopPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.06, 1.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x334155 })
  );
  hoopPole.position.set(-1.05, 0.6, 0);
  const backboard = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.45, 0.68),
    new THREE.MeshStandardMaterial({ color: 0xffffff })
  );
  backboard.position.set(-0.96, 1.05, 0);
  courtGroup.add(courtFloor, centerLine, hoopPole, backboard);
  scene.add(courtGroup);

  // Composite Shopping Centre with glass frontage & striped awning
  const shopGroup = new THREE.Group();
  shopGroup.position.set(-1.2, 0, 3.2);
  shopGroup.userData.interactId = 'shopping';
  const shopBody = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 1.55, 1.9),
    new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.5 })
  );
  shopBody.position.y = 0.775;
  shopBody.castShadow = true;
  const shopGlass = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, 0.68, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.18, metalness: 0.05 })
  );
  shopGlass.position.set(0, 0.45, 0.96);
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(3.72, 0.16, 0.52),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.52 })
  );
  awning.position.set(0, 0.95, 1.12);
  awning.rotation.x = 0.18;
  const roofUnit = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 0.35, 0.75),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 })
  );
  roofUnit.position.set(-0.8, 1.72, -0.2);
  shopGroup.add(shopBody, shopGlass, awning, roofUnit);
  scene.add(shopGroup);

  // Bus Stops S1 and S2 with miniature canopy shelter
  const makeBusStop = (id: 's1' | 's2') => {
    const [sx, sz] = landmarkCoords[id];
    const g = new THREE.Group();
    g.position.set(sx, 0, sz);
    g.userData.interactId = id;
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.06, 0.68),
      curbMat
    );
    pad.position.y = 0.03;
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 1.48, 10),
      new THREE.MeshStandardMaterial({ color: 0x334155 })
    );
    post.position.set(0.35, 0.74, 0);
    const sign = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.3, 0.1, 16),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 })
    );
    sign.rotation.x = Math.PI / 2;
    sign.position.set(0.35, 1.48, 0);
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.08, 0.52),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 })
    );
    roof.position.set(-0.18, 1.05, 0);
    const p1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 1.05, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x475569 })
    );
    p1.position.set(-0.55, 0.52, -0.2);
    const p2 = p1.clone();
    p2.position.set(0.15, 0.52, -0.2);
    g.add(pad, post, sign, roof, p1, p2);
    scene.add(g);
  };
  makeBusStop('s1');
  makeBusStop('s2');

  // Outer perimeter tree groves for natural horizon
  const trees: Array<[number, number, number, 'round' | 'pine']> = [
    [-11.8, -8.5, 1.15, 'round'],
    [-12.2, -4.0, 0.9, 'pine'],
    [-11.6, 6.2, 1.1, 'round'],
    [-8.5, 8.2, 0.95, 'pine'],
    [10.8, -8.2, 1.2, 'round'],
    [11.4, -2.5, 0.95, 'pine'],
    [10.8, 6.4, 1.05, 'round'],
    [5.2, -9.8, 0.95, 'round'],
    [-4.8, -9.8, 1.0, 'pine'],
  ];
  for (const [tx, tz, sc, style] of trees) {
    const t = createStylizedTree(sc, style === 'pine' ? 0x15803d : 0x16a34a, style);
    t.position.set(tx, 0, tz);
    scene.add(t);
  }

  // Ground Compass Rose at South-East corner
  const compass = createGroundCompassDisc(maxAnisotropy);
  compass.position.set(9.4, 0.05, 6.6);
  compass.scale.setScalar(1.3);
  scene.add(compass);

  const routePoints = [
    new THREE.Vector3(-0.8, 0.1, 7.2),
    new THREE.Vector3(-6.2, 0.1, 5.6),
    new THREE.Vector3(-6.2, 0.1, -6.2),
    new THREE.Vector3(4.1, 0.1, -6.2),
    new THREE.Vector3(5.2, 0.1, -6.2),
    new THREE.Vector3(5.2, 0.1, 5.6),
    new THREE.Vector3(-2.8, 0.1, 5.6),
  ];

  // Composite 3D Yellow School Bus (with headlights + windshield + wheels)
  const busGroup = new THREE.Group();
  busGroup.position.copy(routePoints[0]);
  const busYellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.34 });
  const busStripe = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
  const busGlass = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.18, metalness: 0.05 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
  const headLightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.64, 2.02), busYellow);
  chassis.position.y = 0.5;
  chassis.castShadow = true;

  const cabinRoof = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.13, 1.84), busYellow);
  cabinRoof.position.y = 0.86;

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.28, 1.72), busGlass);
  windshield.position.y = 0.64;

  const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.12, 2.1), busStripe);
  bumper.position.y = 0.22;

  const hl1 = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), headLightMat);
  hl1.position.set(-0.32, 0.34, 1.03);
  const hl2 = hl1.clone();
  hl2.position.set(0.32, 0.34, 1.03);

  busGroup.add(chassis, cabinRoof, windshield, bumper, hl1, hl2);
  const wheelPos: Array<[number, number]> = [
    [-0.48, 0.62],
    [0.48, 0.62],
    [-0.48, -0.62],
    [0.48, -0.62],
  ];
  const wheelGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.15, 14);
  for (const [wx, wz] of wheelPos) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.21, wz);
    busGroup.add(w);
  }
  scene.add(busGroup);

  const highlightRing = new THREE.Mesh(
    new THREE.RingGeometry(1.05, 1.38, 32),
    new THREE.MeshBasicMaterial({ color: 0x2563eb, side: THREE.DoubleSide })
  );
  highlightRing.rotation.x = -Math.PI / 2;
  highlightRing.visible = false;
  scene.add(highlightRing);

  const customRouteTube = new THREE.Group();
  scene.add(customRouteTube);

  return {
    busGroup,
    routePoints,
    highlightRing,
    customRouteTube,
    landmarkCoords,
  };
}

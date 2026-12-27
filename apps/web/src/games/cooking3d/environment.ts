import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { GRID_COLS, GRID_ROWS } from "../cooking/level";
import type { KitchenTextures } from "./textures";

export interface DioramaHandles {
  group: THREE.Group;
  bulbMeshes: THREE.Mesh[];
  pendantLights: THREE.Group[];
  dustPoints: THREE.Points;
}

function enableShadows(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = cast;
      c.receiveShadow = receive;
    }
  });
}

function createPottedPlant(scale = 1, potColor = 0xc95e42, flowerColor?: number): THREE.Group {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.17, 0.34, 14),
    new THREE.MeshStandardMaterial({ color: potColor, roughness: 0.65 })
  );
  pot.position.y = 0.17;
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.27, 0.25, 0.08, 14),
    new THREE.MeshStandardMaterial({ color: potColor, roughness: 0.58 })
  );
  rim.position.y = 0.33;
  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.03, 12),
    new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.96 })
  );
  soil.position.y = 0.35;
  g.add(pot, rim, soil);

  const leafMats = [
    new THREE.MeshStandardMaterial({ color: 0x2f8f4f, roughness: 0.56 }),
    new THREE.MeshStandardMaterial({ color: 0x52b86d, roughness: 0.54 }),
    new THREE.MeshStandardMaterial({ color: 0x246b3c, roughness: 0.60 }),
  ];

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), leafMats[i % 3]);
    const dist = i < 5 ? 0.16 : 0.06;
    leaf.scale.set(0.85, 1.35, 0.55);
    leaf.position.set(
      Math.cos(ang) * dist,
      0.47 + (i >= 5 ? 0.16 : 0.03 * (i % 2)),
      Math.sin(ang) * dist
    );
    leaf.rotation.set(0.45 * Math.sin(ang), ang, 0.45 * Math.cos(ang));
    g.add(leaf);
  }
  const topCrown = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), leafMats[1]);
  topCrown.position.y = 0.62;
  g.add(topCrown);

  if (flowerColor !== undefined) {
    const flMat = new THREE.MeshStandardMaterial({ color: flowerColor, roughness: 0.45 });
    const centerMat = new THREE.MeshStandardMaterial({ color: 0xffd24c, roughness: 0.38 });
    [[-0.12, 0.68, 0.10], [0.13, 0.64, -0.06], [0.02, 0.74, 0.04]].forEach(([fx, fy, fz]) => {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), flMat);
      fl.position.set(fx, fy, fz);
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), centerMat);
      c.position.set(fx, fy + 0.04, fz + 0.02);
      g.add(fl, c);
    });
  }

  g.scale.setScalar(scale);
  enableShadows(g, true, true);
  return g;
}

function createPendantLamp(color = 0x2f5370): THREE.Group {
  const g = new THREE.Group();
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.76, 8),
    new THREE.MeshStandardMaterial({ color: 0x1e2833, roughness: 0.7 })
  );
  cord.position.y = 0.38;

  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.11, 0.09, 12),
    new THREE.MeshStandardMaterial({ color: 0xe6b84c, roughness: 0.22, metalness: 0.82 })
  );
  cap.position.y = 0.04;

  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.24, 18, 1, true),
    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.36,
      metalness: 0.28,
      side: THREE.DoubleSide,
    })
  );
  shade.position.y = -0.06;

  const innerGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 12, 10),
    new THREE.MeshStandardMaterial({
      color: 0xfff0b5,
      emissive: 0xffb84d,
      emissiveIntensity: 1.7,
      roughness: 0.2,
    })
  );
  innerGlow.position.y = -0.14;

  g.add(cord, cap, shade, innerGlow);
  return g;
}

function createFlowerBox(length: number, flowers: number[]): THREE.Group {
  const g = new THREE.Group();
  const box = new THREE.Mesh(
    new RoundedBoxGeometry(length, 0.22, 0.32, 2, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x6b3e22, roughness: 0.76 })
  );
  box.position.y = 0.11;
  g.add(box);

  const count = Math.max(3, Math.floor(length / 0.38));
  for (let i = 0; i < count; i++) {
    const x = -length / 2 + 0.25 + (i / (count - 1)) * (length - 0.5);
    const bush = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 10, 8),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x2e8f50 : 0x4db86e, roughness: 0.62 })
    );
    bush.position.set(x, 0.25, (i % 2 - 0.5) * 0.05);
    const bloom = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 8, 8),
      new THREE.MeshStandardMaterial({ color: flowers[i % flowers.length], roughness: 0.45 })
    );
    bloom.position.set(x + 0.03, 0.35, 0.06);
    g.add(bush, bloom);
  }
  enableShadows(g, true, true);
  return g;
}

export function buildKitchenDiorama(tex: KitchenTextures): DioramaHandles {
  const group = new THREE.Group();
  const bulbMeshes: THREE.Mesh[] = [];
  const pendantLights: THREE.Group[] = [];

  const oakMat = new THREE.MeshStandardMaterial({
    map: tex.woodOak,
    bumpMap: tex.woodBump,
    bumpScale: 0.02,
    roughness: 0.62,
  });
  const walnutMat = new THREE.MeshStandardMaterial({
    map: tex.woodWalnut,
    bumpMap: tex.woodBump,
    bumpScale: 0.025,
    roughness: 0.72,
  });
  const plasterWarmMat = new THREE.MeshStandardMaterial({ color: 0xf4c897, roughness: 0.84 });
  const sidePlasterMat = new THREE.MeshStandardMaterial({ color: 0xecd8be, roughness: 0.82 });
  const tileWallMat = new THREE.MeshStandardMaterial({
    map: tex.subwayTile,
    bumpMap: tex.subwayBump,
    bumpScale: 0.04,
    roughness: 0.32,
  });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xebb94a, roughness: 0.20, metalness: 0.82 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97343, roughness: 0.24, metalness: 0.78 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5df, roughness: 0.22, metalness: 0.80 });
  const darkSlateMat = new THREE.MeshStandardMaterial({ color: 0x2a3947, roughness: 0.48, metalness: 0.32 });

  // Multi-layered rich walnut & deep slate diorama plinth
  const upperPlinth = new THREE.Mesh(
    new RoundedBoxGeometry(GRID_COLS + 0.56, 0.28, GRID_ROWS + 0.62, 3, 0.06),
    walnutMat
  );
  upperPlinth.position.y = -0.20;
  upperPlinth.receiveShadow = true;
  group.add(upperPlinth);

  const lowerPlinth = new THREE.Mesh(
    new RoundedBoxGeometry(GRID_COLS + 1.15, 0.62, GRID_ROWS + 1.20, 4, 0.09),
    new THREE.MeshStandardMaterial({ map: tex.plinthDeck, roughness: 0.74 })
  );
  lowerPlinth.position.y = -0.62;
  lowerPlinth.receiveShadow = true;
  group.add(lowerPlinth);

  // Brass corner plates on plinth corners
  for (const sx of [-1, 1]) {
    const trim = new THREE.Mesh(new RoundedBoxGeometry(0.55, 0.14, 0.14, 2, 0.02), brassMat);
    trim.position.set(sx * (GRID_COLS / 2 + 0.12), -0.19, GRID_ROWS / 2 + 0.28);
    group.add(trim);
  }

  // Front wooden welcome doormat on outer ledge (below counter height)
  const frontMat = new THREE.Mesh(
    new RoundedBoxGeometry(1.65, 0.05, 0.44, 2, 0.015),
    new THREE.MeshStandardMaterial({ color: 0xd9614a, roughness: 0.88 })
  );
  frontMat.position.set(0, -0.04, GRID_ROWS / 2 + 0.36);
  const frontMatStripe = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 0.056, 0.24),
    new THREE.MeshStandardMaterial({ color: 0xfae6c5, roughness: 0.88 })
  );
  frontMatStripe.position.set(0, -0.04, GRID_ROWS / 2 + 0.36);
  group.add(frontMat, frontMatStripe);

  // Cute blooming flower boxes tucked along the front outer plinth ledge
  const fBoxL = createFlowerBox(1.8, [0xe85a6a, 0xffcc42, 0xf28b44]);
  fBoxL.position.set(-4.35, -0.31, GRID_ROWS / 2 + 0.45);
  const fBoxR = createFlowerBox(1.8, [0x7da4ea, 0xffcc42, 0xe85a6a]);
  fBoxR.position.set(4.35, -0.31, GRID_ROWS / 2 + 0.45);
  group.add(fBoxL, fBoxR);

  // ---- COLORFUL BACK WALL (sage subway lower + warm apricot plaster upper) ----
  const wallZ = -GRID_ROWS / 2 - 0.16;
  const backLower = new THREE.Mesh(
    new RoundedBoxGeometry(GRID_COLS + 0.56, 1.98, 0.26, 2, 0.04),
    tileWallMat
  );
  backLower.position.set(0, 1.50, wallZ);
  backLower.receiveShadow = true;
  backLower.castShadow = true;
  group.add(backLower);

  const backUpper = new THREE.Mesh(
    new RoundedBoxGeometry(GRID_COLS + 0.56, 1.32, 0.24, 2, 0.04),
    plasterWarmMat
  );
  backUpper.position.set(0, 3.06, wallZ - 0.01);
  backUpper.receiveShadow = true;
  group.add(backUpper);

  // Waist ledge + thick dark walnut crown beam
  const waistLedge = new THREE.Mesh(new RoundedBoxGeometry(GRID_COLS + 0.62, 0.11, 0.34, 2, 0.025), oakMat);
  waistLedge.position.set(0, 2.46, wallZ + 0.04);
  waistLedge.receiveShadow = true;
  waistLedge.castShadow = true;
  group.add(waistLedge);

  const topBeam = new THREE.Mesh(new RoundedBoxGeometry(GRID_COLS + 0.68, 0.20, 0.38, 2, 0.03), walnutMat);
  topBeam.position.set(0, 3.74, wallZ + 0.04);
  topBeam.castShadow = true;
  group.add(topBeam);

  // ---- REFINED RANGE HOOD above Stoves (cols 1-2, x = -4.0) ----
  // Pyramid radius 1.04 -> bottom width 1.04*sqrt(2)*1.32 = 1.94 (neatly inside 2.18 brass lip!)
  const hoodGroup = new THREE.Group();
  hoodGroup.position.set(-4.0, 2.52, wallZ + 0.40);
  const hoodBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 1.04, 0.56, 4),
    darkSlateMat
  );
  hoodBody.rotation.y = Math.PI / 4;
  hoodBody.scale.set(1.32, 1, 0.72);
  const hoodLip = new THREE.Mesh(new RoundedBoxGeometry(2.18, 0.14, 1.04, 2, 0.03), brassMat);
  hoodLip.position.y = -0.30;
  // Brass rivets along front hood lip
  for (let i = -3; i <= 3; i++) {
    const rv = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), copperMat);
    rv.position.set(i * 0.29, -0.30, 0.525);
    hoodGroup.add(rv);
  }
  const flue = new THREE.Mesh(new RoundedBoxGeometry(0.66, 0.86, 0.46, 2, 0.04), darkSlateMat);
  flue.position.set(0, 0.69, -0.18);
  const flueCollar = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.08, 0.54, 2, 0.02), brassMat);
  flueCollar.position.set(0, 0.30, -0.18);
  const glowStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(1.76, 0.22),
    new THREE.MeshBasicMaterial({ color: 0xffdc80 })
  );
  glowStrip.rotation.x = Math.PI / 2;
  glowStrip.position.set(0, -0.375, 0.04);
  hoodGroup.add(hoodBody, hoodLip, flue, flueCollar, glowStrip);
  enableShadows(hoodGroup, true, true);
  group.add(hoodGroup);

  // Hanging copper saucepan & skillet rack left of hood (x = -5.45)
  const potRail = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.78, 8), brassMat);
  potRail.rotation.z = Math.PI / 2;
  potRail.position.set(-5.42, 1.98, wallZ + 0.18);
  group.add(potRail);
  [[-5.62, 0.12], [-5.25, 0.15]].forEach(([px, r], i) => {
    const potH = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.26, 0.03), darkSlateMat);
    potH.position.set(px, 1.82, wallZ + 0.19);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.06, 16), i === 0 ? copperMat : steelMat);
    pot.rotation.x = Math.PI / 2;
    pot.position.set(px, 1.62, wallZ + 0.20);
    group.add(potH, pot);
  });

  // ---- SPICE & UTENSIL SHELF above Boards (x = -1.0) ----
  const shelf = new THREE.Mesh(new RoundedBoxGeometry(2.30, 0.10, 0.40, 2, 0.02), oakMat);
  shelf.position.set(-1.0, 2.26, wallZ + 0.30);
  shelf.castShadow = true;
  shelf.receiveShadow = true;
  group.add(shelf);
  for (const bx of [-1.92, -0.08]) {
    const br = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.24, 0.26, 2, 0.02), brassMat);
    br.position.set(bx, 2.11, wallZ + 0.22);
    group.add(br);
  }
  // Saturated colorful spice jars + tall olive oil bottle
  const jarColors = [0xe85a4a, 0xf5c036, 0x3ea86b, 0x4b74d6, 0xe8894a];
  jarColors.forEach((col, i) => {
    const h = 0.24 + (i % 3) * 0.07;
    const jar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.105, 0.105, h, 14),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.26, metalness: 0.06 })
    );
    const x = -1.86 + i * 0.32;
    jar.position.set(x, 2.31 + h / 2, wallZ + 0.30);
    const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.076, 0.06, 10), walnutMat);
    cork.position.set(x, 2.31 + h + 0.03, wallZ + 0.30);
    group.add(jar, cork);
  });
  // Cute trailing shelf plant with red blossoms
  const shelfPlant = createPottedPlant(0.46, 0xc95e42, 0xffd24c);
  shelfPlant.position.set(-0.08, 2.31, wallZ + 0.30);
  group.add(shelfPlant);

  // Utensil rail below shelf
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.92, 10), brassMat);
  rail.rotation.z = Math.PI / 2;
  rail.position.set(-1.0, 1.84, wallZ + 0.20);
  group.add(rail);
  for (let i = 0; i < 4; i++) {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.34, 8), oakMat);
    const ux = -1.60 + i * 0.40;
    handle.position.set(ux, 1.66, wallZ + 0.22);
    const tip = new THREE.Mesh(
      i % 2 === 1 ? new THREE.SphereGeometry(0.078, 10, 8) : new RoundedBoxGeometry(0.115, 0.145, 0.03, 2, 0.01),
      i === 2 ? copperMat : steelMat
    );
    tip.position.set(ux, 1.46, wallZ + 0.22);
    group.add(handle, tip);
  }

  // ---- CHALKBOARD MENU SIGN with wooden chalk tray (x = -1.0) ----
  const boardFrame = new THREE.Mesh(new RoundedBoxGeometry(1.94, 0.80, 0.09, 2, 0.025), walnutMat);
  boardFrame.position.set(-1.0, 3.12, wallZ + 0.16);
  boardFrame.castShadow = true;
  const boardFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.78, 0.66),
    new THREE.MeshStandardMaterial({ map: tex.chalkboard, roughness: 0.85, metalness: 0.02 })
  );
  boardFace.position.set(-1.0, 3.12, wallZ + 0.21);
  // Chalk tray + colored chalk sticks
  const chalkTray = new THREE.Mesh(new RoundedBoxGeometry(1.88, 0.05, 0.14, 1, 0.015), oakMat);
  chalkTray.position.set(-1.0, 2.71, wallZ + 0.23);
  [0xffffff, 0xffd24c, 0x8ae0a5].forEach((col, i) => {
    const chalk = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 6), new THREE.MeshBasicMaterial({ color: col }));
    chalk.rotation.z = Math.PI / 2;
    chalk.position.set(-1.45 + i * 0.20, 2.745, wallZ + 0.25);
    group.add(chalk);
  });
  group.add(boardFrame, boardFace, chalkTray);

  // ---- SUNLIT CAFÉ WINDOW with real golden-hour outdoor sky texture (x = 2.0) ----
  const winGroup = new THREE.Group();
  winGroup.position.set(2.0, 2.18, wallZ + 0.20);
  const winFrame = new THREE.Mesh(new RoundedBoxGeometry(2.10, 1.34, 0.13, 2, 0.03), walnutMat);
  const winGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.84, 1.08),
    new THREE.MeshBasicMaterial({ map: tex.windowSky })
  );
  winGlass.position.z = 0.07;
  const winCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.075, 1.12, 0.05), walnutMat);
  winCrossV.position.z = 0.08;
  const winCrossH = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.075, 0.05), walnutMat);
  winCrossH.position.z = 0.08;
  const winSill = new THREE.Mesh(new RoundedBoxGeometry(2.26, 0.10, 0.30, 2, 0.025), oakMat);
  winSill.position.set(0, -0.69, 0.09);
  winGroup.add(winFrame, winGlass, winCrossV, winCrossH, winSill);
  group.add(winGroup);

  // Vibrant blooming herb pot on window sill
  const sillPlant = createPottedPlant(0.46, 0x3b8f7a, 0xe86b7a);
  sillPlant.position.set(2.58, 1.54, wallZ + 0.32);
  group.add(sillPlant);

  // Vintage round brass wall clock between board & serve (above window left corner)
  const clockRim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.042, 10, 24), brassMat);
  clockRim.position.set(2.0, 3.22, wallZ + 0.17);
  const clockDial = new THREE.Mesh(
    new THREE.CircleGeometry(0.26, 24),
    new THREE.MeshStandardMaterial({ map: tex.clockFace, roughness: 0.62 })
  );
  clockDial.position.set(2.0, 3.22, wallZ + 0.185);
  group.add(clockRim, clockDial);

  // ---- SERVE PASS-THROUGH AWNING & HANGING GOLDEN TICKETS (x = 5.0) ----
  const passFrame = new THREE.Mesh(new RoundedBoxGeometry(2.26, 0.16, 0.28, 2, 0.03), walnutMat);
  passFrame.position.set(5.0, 2.98, wallZ + 0.18);
  const passAwning = new THREE.Mesh(
    new RoundedBoxGeometry(2.22, 0.11, 0.78, 2, 0.03),
    new THREE.MeshStandardMaterial({ map: tex.awningStripe, roughness: 0.65 })
  );
  passAwning.position.set(5.0, 2.78, wallZ + 0.44);
  passAwning.rotation.x = 0.45;
  passAwning.castShadow = true;
  group.add(passFrame, passAwning);

  // Brass ticket rail + 4 crisp order tickets clipped cleanly clear of corner plant
  const ticketRail = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.72, 10), brassMat);
  ticketRail.rotation.z = Math.PI / 2;
  ticketRail.position.set(4.85, 2.34, wallZ + 0.34);
  group.add(ticketRail);
  [-0.60, -0.20, 0.20, 0.60].forEach((tx, idx) => {
    const tk = new THREE.Mesh(
      new THREE.PlaneGeometry(0.27, 0.40),
      new THREE.MeshStandardMaterial({ map: tex.ticketPaper, side: THREE.DoubleSide, roughness: 0.86 })
    );
    tk.position.set(4.85 + tx, 2.13, wallZ + 0.36);
    tk.rotation.z = (idx % 2 === 0 ? 1 : -1) * 0.05;
    group.add(tk);
  });

  // Architectural walnut corner pilasters anchoring back wall to side walls
  for (const sx of [-1, 1]) {
    const pilaster = new THREE.Mesh(new RoundedBoxGeometry(0.26, 3.84, 0.32, 2, 0.03), walnutMat);
    pilaster.position.set(sx * (GRID_COLS / 2 + 0.14), 1.88, wallZ + 0.04);
    pilaster.castShadow = true;
    pilaster.receiveShadow = true;
    group.add(pilaster);
  }

  // ---- HANGING PENDANT LAMPS tucked cleanly in wall gaps ----
  [-2.45, 0.50, 3.55].forEach((px, idx) => {
    const lamp = createPendantLamp(idx === 2 ? 0xd94f43 : idx === 1 ? 0x2f7d6e : 0x3b5998);
    lamp.position.set(px, 3.16, wallZ + 0.56);
    group.add(lamp);
    pendantLights.push(lamp);
  });

  // ---- FESTIVE COLORFUL BUNTING PENNANTS + WARM FAIRY STRING LIGHTS ----
  const bulbGeo = new THREE.SphereGeometry(0.068, 10, 8);
  const pennantColors = [0xe85a5a, 0xffc640, 0x45b884, 0x4f74e0, 0xf28b44];
  const pennantGeo = new THREE.ConeGeometry(0.11, 0.22, 3);
  const bulbCount = 15;
  for (let i = 0; i < bulbCount; i++) {
    const t = i / (bulbCount - 1);
    const bx = -5.7 + t * 11.4;
    const sag = Math.sin(t * Math.PI) * 0.10;
    const by = 3.60 - sag;
    const bulb = new THREE.Mesh(
      bulbGeo,
      new THREE.MeshStandardMaterial({
        color: 0xfff3c4,
        emissive: 0xffba42,
        emissiveIntensity: 1.5,
        roughness: 0.2,
      })
    );
    bulb.position.set(bx, by, wallZ + 0.25);
    group.add(bulb);
    bulbMeshes.push(bulb);

    if (i < bulbCount - 1 && i % 2 === 1) {
      const flag = new THREE.Mesh(
        pennantGeo,
        new THREE.MeshStandardMaterial({ color: pennantColors[i % pennantColors.length], roughness: 0.65 })
      );
      flag.rotation.z = Math.PI;
      flag.scale.set(1, 1, 0.25);
      flag.position.set(bx + 0.36, by - 0.12, wallZ + 0.24);
      group.add(flag);
    }
  }

  // ---- LOW LEFT & RIGHT SIDE HALF-WALLS with colorful wainscoting & cap props ----
  const sideWallGeo = new RoundedBoxGeometry(0.24, 1.48, GRID_ROWS + 0.30, 2, 0.04);
  const sideCapGeo = new RoundedBoxGeometry(0.32, 0.10, GRID_ROWS + 0.38, 2, 0.025);
  for (const sx of [-1, 1]) {
    const wx = sx * (GRID_COLS / 2 + 0.14);
    const wall = new THREE.Mesh(sideWallGeo, sidePlasterMat);
    wall.position.set(wx, 0.74, 0.0);
    wall.receiveShadow = true;
    wall.castShadow = true;
    const cap = new THREE.Mesh(sideCapGeo, oakMat);
    cap.position.set(wx, 1.50, 0.0);
    cap.receiveShadow = true;
    cap.castShadow = true;
    group.add(wall, cap);

    const wain = new THREE.Mesh(
      new RoundedBoxGeometry(0.05, 0.68, GRID_ROWS - 0.7, 2, 0.015),
      new THREE.MeshStandardMaterial({ color: 0x3b8071, roughness: 0.65 })
    );
    wain.position.set(wx - sx * 0.13, 1.15, 0.0);
    group.add(wain);
  }

  // Blooming potted plants perched at outer corners (outside gameplay grid)
  const backLeft = createPottedPlant(1.16, 0xc95e42, 0xffd24c);
  backLeft.position.set(-GRID_COLS / 2 - 0.14, 1.55, -GRID_ROWS / 2 + 0.28);
  const backRight = createPottedPlant(1.12, 0x3b8f7a, 0xff7e88);
  backRight.position.set(GRID_COLS / 2 + 0.14, 1.55, -GRID_ROWS / 2 + 0.28);
  const frontLeft = createPottedPlant(0.78, 0xd49b3a, 0xe86b7a);
  frontLeft.position.set(-GRID_COLS / 2 - 0.14, 1.55, GRID_ROWS / 2 - 0.32);
  const frontRight = createPottedPlant(0.78, 0xc95e42, 0x7da4ea);
  frontRight.position.set(GRID_COLS / 2 + 0.14, 1.55, GRID_ROWS / 2 - 0.32);
  group.add(backLeft, backRight, frontLeft, frontRight);

  // Cute mini ceramic bowl stack & herb jar perched on side wall caps (mid-way)
  const capBowlA = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.11, 0.10, 14), new THREE.MeshStandardMaterial({ color: 0x4f74e0, roughness: 0.24 }));
  capBowlA.position.set(-GRID_COLS / 2 - 0.14, 1.60, 0.2);
  const capBowlB = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.10, 0.09, 14), new THREE.MeshStandardMaterial({ color: 0xffc640, roughness: 0.24 }));
  capBowlB.position.set(-GRID_COLS / 2 - 0.14, 1.69, 0.2);
  const capJar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.26, 12), new THREE.MeshStandardMaterial({ color: 0xe85a4a, roughness: 0.28 }));
  capJar.position.set(GRID_COLS / 2 + 0.14, 1.68, -0.35);
  group.add(capBowlA, capBowlB, capJar);

  // Decorative woven coral café runner rug centered cleanly on the kitchen aisle
  const rug = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 1.25),
    new THREE.MeshStandardMaterial({ map: tex.wovenRug, roughness: 0.92 })
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.008, -1.52);
  rug.receiveShadow = true;
  group.add(rug);

  // Subtle floating golden dust motes
  const moteCount = 48;
  const motePositions = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePositions[i * 3 + 0] = (Math.random() - 0.5) * 13.2;
    motePositions[i * 3 + 1] = 0.7 + Math.random() * 3.1;
    motePositions[i * 3 + 2] = (Math.random() - 0.5) * 7.6;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute("position", new THREE.BufferAttribute(motePositions, 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0xffe69c,
    size: 0.095,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  const dustPoints = new THREE.Points(moteGeo, moteMat);
  group.add(dustPoints);

  return { group, bulbMeshes, pendantLights, dustPoints };
}

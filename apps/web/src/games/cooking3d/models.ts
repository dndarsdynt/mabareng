import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { StationKind } from "../cooking/level";
import type { HeldObject, ItemKind } from "../cooking/recipes";
import type { KitchenTextures } from "./textures";

export interface ChefPalette3D {
  apron: number;
  band: number;
  skin: number;
  shoes: number;
  hair: number;
  badgeHex: string;
}

export const CHEF_PALETTES_3D: readonly ChefPalette3D[] = [
  { apron: 0x3558d9, band: 0x223ea3, skin: 0xfacfb0, shoes: 0x29344a, hair: 0x4f3a30, badgeHex: "#4f74f2" }, // Royal Blue
  { apron: 0x1f9e75, band: 0x146e51, skin: 0xe6af8a, shoes: 0x1d3b32, hair: 0x362a24, badgeHex: "#31c493" }, // Emerald Mint
  { apron: 0xf09b16, band: 0xbd7106, skin: 0xfcd7b8, shoes: 0x573a16, hair: 0x70482b, badgeHex: "#ffb533" }, // Golden Marigold
  { apron: 0xe04b56, band: 0xa62b34, skin: 0xd19871, shoes: 0x472328, hair: 0x261e1c, badgeHex: "#ff6670" }, // Punchy Coral
] as const;

function mat(color: number, roughness = 0.56, metalness = 0.04): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function enableShadows(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

export interface ChefRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftFoot: THREE.Mesh;
  rightFoot: THREE.Mesh;
  leftHand: THREE.Group;
  rightHand: THREE.Group;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
  playerRing: THREE.Mesh;
  holdAnchor: THREE.Group;
  nameSprite: THREE.Sprite;
  badgeHex: string;
}

export function makeNameSprite(text: string, dotColor = "#4f74f2"): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 68;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.font = "800 28px Rubik, system-ui, sans-serif";
  const textW = ctx.measureText(text).width;
  const w = Math.min(244, Math.max(106, textW + 60));
  const x = (256 - w) / 2;

  // Soft drop shadow + dark pill + player-color rim
  ctx.fillStyle = "rgba(18, 25, 34, 0.45)";
  ctx.beginPath();
  ctx.roundRect(x, 16, w, 42, 21);
  ctx.fill();

  ctx.fillStyle = "rgba(25, 33, 44, 0.94)";
  ctx.beginPath();
  ctx.roundRect(x, 12, w, 42, 21);
  ctx.fill();

  ctx.strokeStyle = dotColor;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Player-color badge dot
  ctx.fillStyle = dotColor;
  ctx.beginPath();
  ctx.arc(x + 22, 33, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + 38, 34, w - 50);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false })
  );
  sprite.scale.set(1.52, 0.40, 1);
  sprite.renderOrder = 20;
  return sprite;
}

export function makeHintTexture(text: string, showKeyA: boolean): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 96;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.font = "800 38px Rubik, system-ui, sans-serif";
  const textW = ctx.measureText(text).width;
  const badgeSpace = showKeyA ? 60 : 0;
  const w = Math.min(368, Math.max(150, textW + badgeSpace + 54));
  const x = (384 - w) / 2;

  ctx.fillStyle = "rgba(16, 11, 7, 0.45)";
  ctx.beginPath();
  ctx.roundRect(x, 20, w, 62, 31);
  ctx.fill();

  ctx.fillStyle = "rgba(26, 20, 16, 0.94)";
  ctx.beginPath();
  ctx.roundRect(x, 14, w, 62, 31);
  ctx.fill();

  ctx.strokeStyle = showKeyA ? "rgba(255, 224, 92, 0.95)" : "rgba(255, 244, 214, 0.58)";
  ctx.lineWidth = 4;
  ctx.stroke();

  let tx = 192;
  if (showKeyA) {
    const bx = x + 34;
    ctx.fillStyle = "#3558d9";
    ctx.beginPath();
    ctx.arc(bx, 45, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fff8eb";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 26px Rubik, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("A", bx, 46);

    ctx.font = "800 38px Rubik, system-ui, sans-serif";
    ctx.textAlign = "left";
    tx = bx + 32;
  } else {
    ctx.textAlign = "center";
  }

  ctx.fillStyle = "#FFF8EB";
  ctx.textBaseline = "middle";
  ctx.fillText(text, tx, 46, w - badgeSpace - 38);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createChefMesh(
  palette: ChefPalette3D,
  nickname: string,
  tex: KitchenTextures
): ChefRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinMat = mat(palette.skin, 0.58);
  const apronMat = mat(palette.apron, 0.48);
  const bandMat = mat(palette.band, 0.44);
  const whiteMat = mat(0xfffaf0, 0.68);
  const shoeMat = mat(palette.shoes, 0.46);
  const eyeMat = mat(0x1f1a1a, 0.10, 0.30);
  const blushMat = mat(0xf2798d, 0.72);

  // Soft radial contact shadow under feet so chef feels firmly grounded
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.95),
    new THREE.MeshBasicMaterial({ map: tex.shadowDisc, transparent: true, depthWrite: false })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.011;
  root.add(contactShadow);

  // Crisp player-colored floor ring
  const playerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.36, 0.46, 28),
    new THREE.MeshBasicMaterial({
      color: palette.apron,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  playerRing.rotation.x = -Math.PI / 2;
  playerRing.position.y = 0.017;
  root.add(playerRing);

  // Rounded chunky boots
  const footGeo = new RoundedBoxGeometry(0.22, 0.15, 0.33, 3, 0.06);
  const leftFoot = new THREE.Mesh(footGeo, shoeMat);
  leftFoot.position.set(-0.17, 0.08, 0.02);
  const rightFoot = new THREE.Mesh(footGeo, shoeMat);
  rightFoot.position.set(0.17, 0.08, 0.02);
  bodyGroup.add(leftFoot, rightFoot);

  // Chunky torso + apron + shoulder straps
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.37, 0.55, 22), apronMat);
  torso.position.y = 0.42;
  bodyGroup.add(torso);

  const apronFront = new THREE.Mesh(new RoundedBoxGeometry(0.40, 0.43, 0.18, 3, 0.055), whiteMat);
  apronFront.position.set(0, 0.39, 0.25);
  bodyGroup.add(apronFront);

  // Subtle vertical pleated folds on apron
  for (const fx of [-0.11, 0, 0.11]) {
    const fold = new THREE.Mesh(new RoundedBoxGeometry(0.02, 0.18, 0.02, 1, 0.008), mat(0xe8ded0, 0.7));
    fold.position.set(fx, 0.26, 0.34);
    bodyGroup.add(fold);
  }

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.042, 8, 22), bandMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.46;
  bodyGroup.add(belt);

  // Cute bow tied on back
  const bowL = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), whiteMat);
  bowL.scale.set(1.22, 0.85, 0.65);
  bowL.position.set(-0.085, 0.46, -0.34);
  const bowR = bowL.clone();
  bowR.position.x = 0.085;
  const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), bandMat);
  bowKnot.position.set(0, 0.46, -0.37);
  bodyGroup.add(bowL, bowR, bowKnot);

  // Front pocket + wooden spoon peeking out
  const pocket = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.16, 0.045, 2, 0.02), bandMat);
  pocket.position.set(0, 0.31, 0.34);
  const spoonHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.16, 8), mat(0xc27b38, 0.65));
  spoonHandle.position.set(0.06, 0.42, 0.35);
  spoonHandle.rotation.z = -0.22;
  bodyGroup.add(pocket, spoonHandle);

  // Neck scarf / bandana
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.06, 8, 20), bandMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.68;
  const scarfTail = new THREE.Mesh(new RoundedBoxGeometry(0.085, 0.15, 0.036, 2, 0.012), bandMat);
  scarfTail.position.set(0.11, 0.61, 0.25);
  scarfTail.rotation.z = -0.28;
  bodyGroup.add(scarf, scarfTail);

  // ---- Head group ----
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.91, 0);
  bodyGroup.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 20), skinMat);
  headGroup.add(head);

  for (const sx of [-0.305, 0.305]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 8), skinMat);
    ear.position.set(sx, -0.02, -0.02);
    headGroup.add(ear);
  }

  const hairMat = mat(palette.hair, 0.80);
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.335, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.60),
    hairMat
  );
  hair.position.set(0, 0.03, -0.04);
  hair.rotation.x = -0.34;
  headGroup.add(hair);

  // Bigger glossy eyes, dual glints, expressive brows & warm blush
  const eyeGeo = new THREE.SphereGeometry(0.048, 12, 10);
  const glintBig = new THREE.SphereGeometry(0.018, 8, 8);
  const glintTiny = new THREE.SphereGeometry(0.009, 6, 6);
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const eyes: THREE.Mesh[] = [];
  for (const sx of [-0.112, 0.112]) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(sx, 0.015, 0.278);
    const g1 = new THREE.Mesh(glintBig, glintMat);
    g1.position.set(-0.015, 0.018, 0.036);
    const g2 = new THREE.Mesh(glintTiny, glintMat);
    g2.position.set(0.014, -0.014, 0.04);
    eye.add(g1, g2);

    const brow = new THREE.Mesh(new RoundedBoxGeometry(0.082, 0.022, 0.022, 1, 0.008), hairMat);
    brow.position.set(sx, 0.10, 0.27);
    brow.rotation.z = sx < 0 ? 0.14 : -0.14;

    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), blushMat);
    blush.scale.set(1.25, 0.62, 0.45);
    blush.position.set(sx * 1.64, -0.06, 0.252);
    headGroup.add(eye, brow, blush);
    eyes.push(eye);
  }

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), skinMat);
  nose.position.set(0, -0.025, 0.308);
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.048, 0.011, 6, 12, Math.PI),
    mat(0x5c3024, 0.55)
  );
  smile.position.set(0, -0.072, 0.292);
  smile.rotation.z = Math.PI;
  headGroup.add(nose, smile);

  // Fluffy layered chef toque with crisp contrast band
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.258, 0.165, 22), bandMat);
  hatBand.position.y = 0.24;
  const hatTrim = new THREE.Mesh(new THREE.TorusGeometry(0.272, 0.024, 6, 24), whiteMat);
  hatTrim.rotation.x = Math.PI / 2;
  hatTrim.position.y = 0.175;
  headGroup.add(hatBand, hatTrim);

  const puffCenter = new THREE.Mesh(new THREE.SphereGeometry(0.23, 16, 14), whiteMat);
  puffCenter.position.set(0, 0.48, 0);
  headGroup.add(puffCenter);
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), whiteMat);
    puff.position.set(Math.cos(ang) * 0.165, 0.42, Math.sin(ang) * 0.165);
    headGroup.add(puff);
  }

  const makeHand = (side: number) => {
    const hg = new THREE.Group();
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.084, 0.115, 10), whiteMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.z = -0.05;
    const fist = new THREE.Mesh(new THREE.SphereGeometry(0.10, 12, 10), skinMat);
    hg.add(cuff, fist);
    hg.position.set(side * 0.37, 0.50, 0.22);
    return hg;
  };
  const leftHand = makeHand(-1);
  const rightHand = makeHand(1);
  bodyGroup.add(leftHand, rightHand);

  const holdAnchor = new THREE.Group();
  holdAnchor.position.set(0, 0.55, 0.52);
  bodyGroup.add(holdAnchor);

  enableShadows(bodyGroup, true, true);

  const nameSprite = makeNameSprite(nickname, palette.badgeHex);
  nameSprite.position.set(0, 1.90, 0);
  root.add(nameSprite);

  return {
    root,
    bodyGroup,
    headGroup,
    leftFoot,
    rightFoot,
    leftHand,
    rightHand,
    leftEye: eyes[0],
    rightEye: eyes[1],
    playerRing,
    holdAnchor,
    nameSprite,
    badgeHex: palette.badgeHex,
  };
}

export function createItemMesh(item: ItemKind): THREE.Group {
  const g = new THREE.Group();

  if (item === "bread") {
    const crust = new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.16, 0.45, 3, 0.055), mat(0xa85f22, 0.72));
    crust.position.y = 0.08;
    const crumb = new THREE.Mesh(new RoundedBoxGeometry(0.40, 0.17, 0.38, 3, 0.04), mat(0xfad896, 0.80));
    crumb.position.y = 0.088;
    for (const tz of [-0.085, 0.085]) {
      const mark = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.014, 0.032, 1, 0.005), mat(0xc2772c, 0.78));
      mark.position.set(0, 0.174, tz);
      mark.rotation.y = 0.18;
      g.add(mark);
    }
    const butter = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.052, 0.14, 2, 0.016), mat(0xffc929, 0.22, 0.08));
    butter.position.set(0.02, 0.195, 0);
    butter.rotation.y = 0.35;
    g.add(crust, crumb, butter);
  } else if (item === "lettuce_raw") {
    const leafDark = mat(0x237538, 0.68);
    const leafMid = mat(0x3ea856, 0.64);
    const leafLight = mat(0x7be088, 0.62);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.06, 0.09, 10), mat(0xb2e39a, 0.78));
    stem.position.y = 0.045;
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.20, 14, 12), leafLight);
    core.scale.set(1.06, 0.86, 1.06);
    core.position.y = 0.19;
    g.add(stem, core);
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), i % 2 === 0 ? leafDark : leafMid);
      puff.scale.set(1.0, 1.15, 0.78);
      puff.position.set(Math.cos(ang) * 0.16, 0.155 + (i % 2) * 0.025, Math.sin(ang) * 0.16);
      puff.rotation.y = -ang;
      g.add(puff);
    }
  } else if (item === "lettuce_chopped") {
    const m1 = mat(0x2b8f42, 0.64);
    const m2 = mat(0x5ac96f, 0.60);
    const m3 = mat(0x95eb99, 0.62);
    for (let i = 0; i < 7; i++) {
      const strip = new THREE.Mesh(
        new RoundedBoxGeometry(0.33, 0.048, 0.11, 2, 0.018),
        i % 3 === 0 ? m1 : i % 3 === 1 ? m2 : m3
      );
      strip.position.set(
        ((i % 3) - 1) * 0.06,
        0.028 + Math.floor(i / 2) * 0.03,
        ((i % 2) - 0.5) * 0.12
      );
      strip.rotation.set((i % 2) * 0.12, i * 0.78, ((i % 3) - 1) * 0.08);
      g.add(strip);
    }
  } else if (item === "egg_raw") {
    const egg = new THREE.Mesh(new THREE.SphereGeometry(0.175, 16, 14), mat(0xffe6c4, 0.24, 0.06));
    egg.scale.set(0.88, 1.18, 0.88);
    egg.position.y = 0.195;
    g.add(egg);
  } else if (item === "egg_cooked") {
    const crispEdge = mat(0xb57233, 0.58);
    const whiteMat = mat(0xfffaf0, 0.24, 0.06);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.27, 0.038, 18), crispEdge);
    rim.position.y = 0.019;
    const white = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.05, 18), whiteMat);
    white.position.y = 0.027;
    const lobeA = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.048, 14), whiteMat);
    lobeA.position.set(0.13, 0.026, 0.08);
    const lobeB = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.045, 12), whiteMat);
    lobeB.position.set(-0.11, 0.025, 0.11);
    const yolk = new THREE.Mesh(new THREE.SphereGeometry(0.118, 16, 12), mat(0xffa614, 0.14, 0.10));
    yolk.scale.set(1, 0.66, 1);
    yolk.position.set(-0.015, 0.075, -0.01);
    const pepMat = mat(0x2e231e, 0.9);
    [[-0.08, 0.06, 0.08], [0.10, 0.06, -0.06], [0.02, 0.142, 0.01]].forEach(([px, py, pz]) => {
      const pep = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 6), pepMat);
      pep.position.set(px, py, pz);
      g.add(pep);
    });
    g.add(rim, white, lobeA, lobeB, yolk);
  } else if (item === "egg_burnt") {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.25, 0.06, 16), mat(0x3d302a, 0.94));
    disc.position.y = 0.03;
    const lobe = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.052, 12), mat(0x302620, 0.95));
    lobe.position.set(0.11, 0.028, 0.07);
    const yolk = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), mat(0x1f1814, 0.96));
    yolk.scale.set(1, 0.50, 1);
    yolk.position.y = 0.065;
    g.add(disc, lobe, yolk);
  }

  enableShadows(g, true, true);
  return g;
}

export function createHeldObjectMesh(obj: HeldObject): THREE.Group {
  if (obj.kind === "item") return createItemMesh(obj.item);

  const g = new THREE.Group();
  const ceramic = mat(0xfffaf0, 0.16, 0.12);
  const cobalt = mat(0x3558d9, 0.24, 0.10);
  const well = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.215, 0.058, 24), ceramic);
  well.position.y = 0.029;
  const flaredRim = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.038, 10, 26), ceramic);
  flaredRim.rotation.x = Math.PI / 2;
  flaredRim.position.y = 0.058;
  const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.318, 0.017, 6, 26), cobalt);
  stripe.rotation.x = Math.PI / 2;
  stripe.position.y = 0.064;
  g.add(well, flaredRim, stripe);

  const order: ItemKind[] = ["bread", "lettuce_chopped", "egg_cooked"];
  let stackY = 0.062;
  for (const kind of order) {
    if (obj.contents.includes(kind)) {
      const m = createItemMesh(kind);
      m.position.y = stackY;
      m.scale.setScalar(kind === "bread" ? 0.86 : 0.90);
      g.add(m);
      stackY += kind === "bread" ? 0.145 : kind === "lettuce_chopped" ? 0.07 : 0.085;
    }
  }
  if (obj.contents.length >= 2) {
    const garnish = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), mat(0x2fa852, 0.65));
    garnish.scale.set(1.25, 0.72, 1.0);
    garnish.position.set(0.02, stackY + 0.02, 0.02);
    g.add(garnish);
  }

  enableShadows(g, true, true);
  return g;
}

export interface StationVisualHandles {
  group: THREE.Group;
  highlightMesh: THREE.Mesh;
  hintSprite: THREE.Sprite;
  itemAnchor: THREE.Group;
  burnerGlow?: THREE.Mesh;
  panGroup?: THREE.Group;
  knifeGroup?: THREE.Group;
  barBg?: THREE.Mesh;
  barFill?: THREE.Mesh;
}

export function createStationMesh(
  kind: StationKind,
  tex: KitchenTextures,
  isIsland = false
): StationVisualHandles {
  const group = new THREE.Group();
  const woodBody = new THREE.MeshStandardMaterial({
    map: isIsland ? tex.woodTeal : tex.woodOak,
    bumpMap: tex.woodBump,
    bumpScale: 0.022,
    roughness: 0.60,
  });
  const woodTop = new THREE.MeshStandardMaterial({
    map: tex.butcherBlock,
    bumpMap: tex.woodBump,
    bumpScale: 0.016,
    roughness: 0.46,
  });
  const darkBaseMat = new THREE.MeshStandardMaterial({ map: tex.woodWalnut, roughness: 0.72 });
  const doorMat = mat(isIsland ? 0x246b5c : 0x995a2b, 0.64);
  const doorInnerMat = mat(isIsland ? 0x358f7c : 0xbf7b44, 0.58);
  const brassMat = mat(0xebb94a, 0.20, 0.84);
  const metalMat = mat(0xcbd5df, 0.22, 0.80);
  const castIronMat = mat(0x212933, 0.44, 0.58);

  const buildCounterBase = (bodyMat: THREE.Material = woodBody, topMat: THREE.Material = woodTop, withDoor = true) => {
    // Grounded contact AO shadow decal beneath station footprint
    const baseAO = new THREE.Mesh(
      new THREE.PlaneGeometry(1.18, 1.18),
      new THREE.MeshBasicMaterial({ map: tex.shadowDisc, transparent: true, opacity: 0.55, depthWrite: false })
    );
    baseAO.rotation.x = -Math.PI / 2;
    baseAO.position.y = 0.005;
    group.add(baseAO);

    const kick = new THREE.Mesh(new THREE.BoxGeometry(0.90, 0.13, 0.86), darkBaseMat);
    kick.position.set(0, 0.065, -0.02);
    const base = new THREE.Mesh(new RoundedBoxGeometry(0.96, 0.72, 0.96, 3, 0.05), bodyMat);
    base.position.y = 0.47;
    // Deep recessed shadow lip under butcher-block overhang
    const lipShadow = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.036, 0.98), mat(0x2e1a0c, 0.95));
    lipShadow.position.y = 0.825;
    const top = new THREE.Mesh(new RoundedBoxGeometry(1.03, 0.13, 1.03, 3, 0.042), topMat);
    top.position.y = 0.90;
    group.add(kick, base, lipShadow, top);

    if (withDoor) {
      // Top drawer + cup pull
      const drawer = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.16, 0.055, 2, 0.018), doorMat);
      drawer.position.set(0, 0.70, 0.47);
      const cupPull = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.042, 0.05, 2, 0.015), brassMat);
      cupPull.position.set(0, 0.70, 0.505);

      // Lower Shaker recessed cabinet door with deeper shadow relief
      const frame = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.42, 0.055, 2, 0.02), doorMat);
      frame.position.set(0, 0.37, 0.47);
      const groove = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.30, 0.02), mat(0x2e1a0c, 0.92));
      groove.position.set(0, 0.37, 0.49);
      const inner = new THREE.Mesh(new RoundedBoxGeometry(0.54, 0.25, 0.028, 2, 0.012), doorInnerMat);
      inner.position.set(0, 0.37, 0.492);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), brassMat);
      knob.position.set(0.22, 0.39, 0.525);
      const hingeA = new THREE.Mesh(new RoundedBoxGeometry(0.032, 0.08, 0.02, 1, 0.005), brassMat);
      hingeA.position.set(-0.34, 0.48, 0.498);
      const hingeB = hingeA.clone();
      hingeB.position.y = 0.26;
      group.add(drawer, cupPull, frame, groove, inner, knob, hingeA, hingeB);

      // Sage-teal central island gets brass rail + folded striped dish towel on front
      if (isIsland) {
        const towelBar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.54, 8), brassMat);
        towelBar.rotation.z = Math.PI / 2;
        towelBar.position.set(0, 0.78, 0.525);
        const towel = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.30, 0.04, 2, 0.014), mat(0xe65c4f, 0.85));
        towel.position.set(-0.10, 0.63, 0.528);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.245, 0.045, 0.045), mat(0xfff5e4, 0.85));
        stripe.position.set(-0.10, 0.55, 0.528);
        group.add(towelBar, towel, stripe);
      }
    }
  };

  let burnerGlow: THREE.Mesh | undefined;
  let panGroup: THREE.Group | undefined;
  let knifeGroup: THREE.Group | undefined;

  if (kind === "counter") {
    buildCounterBase();
  } else if (kind === "stove") {
    const kick = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.13, 0.90), mat(0x161d26, 0.7));
    kick.position.set(0, 0.065, -0.02);
    const base = new THREE.Mesh(new RoundedBoxGeometry(0.96, 0.74, 0.96, 3, 0.05), mat(0x2a3947, 0.44, 0.30));
    base.position.y = 0.48;
    const top = new THREE.Mesh(new RoundedBoxGeometry(1.02, 0.13, 1.02, 3, 0.042), mat(0x405163, 0.28, 0.48));
    top.position.y = 0.90;
    group.add(kick, base, top);

    // Warm oven window with glowing heating bars + steel handle + hanging kitchen towel
    const ovenBezel = new THREE.Mesh(new RoundedBoxGeometry(0.72, 0.40, 0.045, 2, 0.02), castIronMat);
    ovenBezel.position.set(0, 0.38, 0.478);
    const ovenGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(0.58, 0.27),
      new THREE.MeshStandardMaterial({
        color: 0x3b2214,
        emissive: 0xff7b29,
        emissiveIntensity: 0.48,
        roughness: 0.16,
      })
    );
    ovenGlass.position.set(0, 0.38, 0.502);
    const coilBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.024, 0.01),
      new THREE.MeshBasicMaterial({ color: 0xffba4d })
    );
    coilBar.position.set(0, 0.30, 0.506);
    const ovenHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.64, 10), metalMat);
    ovenHandle.rotation.z = Math.PI / 2;
    ovenHandle.position.set(0, 0.61, 0.53);
    group.add(ovenBezel, ovenGlass, coilBar, ovenHandle);

    // 4 saturated rotary knobs
    const knobColors = [0xf25c54, 0xf7b928, 0x3ec282, 0x4f7ef0];
    knobColors.forEach((kc, i) => {
      const k = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.056, 0.058, 14), mat(kc, 0.30));
      k.rotation.x = Math.PI / 2;
      k.position.set(-0.27 + i * 0.18, 0.75, 0.498);
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.042, 0.022), mat(0x161d26, 0.5));
      tick.position.set(-0.27 + i * 0.18, 0.77, 0.526);
      group.add(k, tick);
    });

    const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.35, 0.042, 22), castIronMat);
    burner.position.y = 0.975;
    burnerGlow = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.035, 8, 24),
      new THREE.MeshStandardMaterial({
        color: 0x4f2c22,
        emissive: 0xff5e24,
        emissiveIntensity: 0.25,
        roughness: 0.30,
      })
    );
    burnerGlow.rotation.x = Math.PI / 2;
    burnerGlow.position.y = 0.996;
    const grateA = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.026, 0.04, 1, 0.008), castIronMat);
    grateA.position.y = 1.002;
    const grateB = grateA.clone();
    grateB.rotation.y = Math.PI / 2;
    group.add(burner, burnerGlow, grateA, grateB);

    panGroup = new THREE.Group();
    panGroup.position.set(0, 1.018, 0);
    const panFloor = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.26, 0.04, 22), castIronMat);
    panFloor.position.y = 0.02;
    const panWall = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.038, 10, 24), castIronMat);
    panWall.rotation.x = Math.PI / 2;
    panWall.position.y = 0.048;
    const handle = new THREE.Mesh(new RoundedBoxGeometry(0.088, 0.044, 0.36, 2, 0.014), darkBaseMat);
    handle.position.set(0.18, 0.072, 0.38);
    handle.rotation.set(-0.18, 0.45, 0);
    const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), brassMat);
    rivet.position.set(0.12, 0.06, 0.25);
    panGroup.add(panFloor, panWall, handle, rivet);
    group.add(panGroup);
  } else if (kind === "board") {
    buildCounterBase();
    const board = new THREE.Mesh(new RoundedBoxGeometry(0.78, 0.07, 0.62, 3, 0.025), mat(0x5eb884, 0.50));
    board.position.set(0, 0.99, 0);
    const groove = new THREE.Mesh(new THREE.RingGeometry(0.26, 0.295, 4), mat(0x3a8c5d, 0.60));
    groove.rotation.x = -Math.PI / 2;
    groove.rotation.z = Math.PI / 4;
    groove.scale.set(1.58, 1.22, 1);
    groove.position.set(0, 1.028, 0);
    group.add(board, groove);

    knifeGroup = new THREE.Group();
    knifeGroup.position.set(0.24, 1.048, 0.05);
    const blade = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.018, 0.37, 2, 0.007), metalMat);
    blade.position.set(0, 0, -0.08);
    const bolster = new THREE.Mesh(new RoundedBoxGeometry(0.058, 0.042, 0.042, 2, 0.01), brassMat);
    bolster.position.set(0, 0.006, 0.11);
    const kHandle = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.046, 0.18, 2, 0.015), darkBaseMat);
    kHandle.position.set(0, 0.008, 0.21);
    knifeGroup.add(blade, bolster, kHandle);
    knifeGroup.rotation.y = 0.22;
    group.add(knifeGroup);
  } else if (kind === "plates") {
    buildCounterBase();
    const matLinen = new THREE.Mesh(new RoundedBoxGeometry(0.78, 0.024, 0.78, 2, 0.008), mat(0x7aa0e8, 0.78));
    matLinen.position.y = 0.972;
    group.add(matLinen);

    const ceramic = mat(0xfffaf0, 0.16, 0.10);
    const cobalt = mat(0x3558d9, 0.26, 0.10);
    for (let i = 0; i < 4; i++) {
      const py = 1.00 + i * 0.054;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.295, 0.245, 0.042, 22), ceramic);
      p.position.y = py;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.024, 6, 24), cobalt);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = py + 0.02;
      group.add(p, rim);
    }
  } else if (kind === "serve") {
    buildCounterBase(mat(0x314bc4, 0.44), mat(0xdfe7ff, 0.34), false);
    // Warm golden under-lip glow strip
    const glowBar = new THREE.Mesh(
      new THREE.PlaneGeometry(0.90, 0.075),
      new THREE.MeshBasicMaterial({ color: 0xffd24c })
    );
    glowBar.position.set(0, 0.80, 0.505);
    group.add(glowBar);

    const plaque = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.38, 0.045, 2, 0.02), mat(0x203594, 0.42));
    plaque.position.set(0, 0.44, 0.48);
    const plaqueTrim = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.08, 0.03, 1, 0.01), brassMat);
    plaqueTrim.position.set(0, 0.44, 0.505);
    group.add(plaque, plaqueTrim);

    const bellBase = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.034, 18), castIronMat);
    bellBase.position.set(0.28, 0.985, 0.24);
    const bellDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.108, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      brassMat
    );
    bellDome.position.set(0.28, 1.00, 0.24);
    const bellBtn = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), mat(0x202730, 0.25));
    bellBtn.position.set(0.28, 1.105, 0.24);
    group.add(bellBase, bellDome, bellBtn);

    const trayMat = new THREE.Mesh(new RoundedBoxGeometry(0.54, 0.018, 0.50, 2, 0.008), mat(0xffc942, 0.42));
    trayMat.position.set(-0.14, 0.975, -0.04);
    group.add(trayMat);
  } else if (kind === "trash") {
    const bodyMat = mat(0x475261, 0.38, 0.36);
    const bin = new THREE.Mesh(new RoundedBoxGeometry(0.84, 0.84, 0.84, 4, 0.14), bodyMat);
    bin.position.y = 0.42;
    const lidRim = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.11, 0.92, 3, 0.06), castIronMat);
    lidRim.position.y = 0.855;
    const chute = new THREE.Mesh(new RoundedBoxGeometry(0.58, 0.075, 0.58, 2, 0.03), mat(0x181d24, 0.92));
    chute.position.y = 0.885;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 0.10), metalMat);
    bar.position.set(0, 0.07, 0.42);
    const pedal = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.06, 0.14, 2, 0.02), mat(0xe85a4a, 0.45));
    pedal.position.set(0, 0.05, 0.48);
    for (const rx of [-0.22, 0, 0.22]) {
      const rib = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.52, 0.03, 1, 0.01), mat(0x323b47, 0.5));
      rib.position.set(rx, 0.44, 0.415);
      group.add(rib);
    }
    group.add(bin, lidRim, chute, bar, pedal);
  } else {
    const crateColors: Record<string, { box: number; inner: number; badge: number }> = {
      crate_bread:   { box: 0xb87232, inner: 0xf5d49f, badge: 0xf5a623 },
      crate_lettuce: { box: 0x268053, inner: 0xaae6be, badge: 0x4ad676 },
      crate_egg:     { box: 0xcc8b21, inner: 0xfae199, badge: 0xffd13b },
    };
    const cc = crateColors[kind];
    const crateMat = mat(cc.box, 0.66);
    const innerBox = new THREE.Mesh(new RoundedBoxGeometry(0.84, 0.78, 0.84, 2, 0.04), darkBaseMat);
    innerBox.position.y = 0.39;
    const tray = new THREE.Mesh(new RoundedBoxGeometry(0.80, 0.07, 0.80, 2, 0.02), mat(cc.inner, 0.78));
    tray.position.y = 0.80;
    group.add(innerBox, tray);

    for (const cx of [-0.43, 0.43]) {
      for (const cz of [-0.43, 0.43]) {
        const post = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.88, 0.11, 2, 0.02), crateMat);
        post.position.set(cx, 0.44, cz);
        group.add(post);
      }
    }
    [0.18, 0.44, 0.72].forEach((sy) => {
      for (const sz of [-0.45, 0.45]) {
        const slat = new THREE.Mesh(new RoundedBoxGeometry(0.94, 0.17, 0.06, 2, 0.015), crateMat);
        slat.position.set(0, sy, sz);
        group.add(slat);
      }
      for (const sx of [-0.45, 0.45]) {
        const slat = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.17, 0.94, 2, 0.015), crateMat);
        slat.position.set(sx, sy, 0);
        group.add(slat);
      }
    });
    const badge = new THREE.Mesh(new RoundedBoxGeometry(0.048, 0.28, 0.44, 2, 0.02), mat(cc.badge, 0.38));
    badge.position.set(0.485, 0.46, 0);
    group.add(badge);

    const sampleItem: ItemKind =
      kind === "crate_bread" ? "bread" : kind === "crate_lettuce" ? "lettuce_raw" : "egg_raw";
    const offsets = [
      [-0.19, -0.17], [0.19, -0.15], [-0.14, 0.18], [0.18, 0.17],
    ];
    offsets.forEach(([ox, oz], idx) => {
      const it = createItemMesh(sampleItem);
      it.position.set(ox, 0.84, oz);
      it.rotation.y = idx * 0.95;
      it.scale.setScalar(sampleItem === "bread" ? 0.76 : 0.98);
      group.add(it);
    });
  }

  enableShadows(group, true, true);

  const highlightMesh = new THREE.Mesh(
    new THREE.RingGeometry(0.49, 0.61, 4),
    new THREE.MeshBasicMaterial({
      color: 0xffe04a,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.96,
    })
  );
  highlightMesh.rotation.x = -Math.PI / 2;
  highlightMesh.rotation.z = Math.PI / 4;
  highlightMesh.scale.set(1.26, 1.26, 1);
  highlightMesh.position.y = 1.01;
  highlightMesh.visible = false;
  group.add(highlightMesh);

  const itemAnchor = new THREE.Group();
  itemAnchor.position.set(0, kind === "stove" ? 1.058 : kind === "board" ? 1.032 : 0.975, 0);
  group.add(itemAnchor);

  let barBg: THREE.Mesh | undefined;
  let barFill: THREE.Mesh | undefined;
  if (kind === "stove" || kind === "board") {
    barBg = new THREE.Mesh(
      new THREE.PlaneGeometry(0.90, 0.17),
      new THREE.MeshBasicMaterial({ color: 0x18212c, side: THREE.DoubleSide })
    );
    barBg.position.set(0, 1.66, 0);
    barBg.rotation.x = -0.78;
    barBg.visible = false;

    const border = new THREE.Mesh(
      new THREE.PlaneGeometry(0.96, 0.22),
      new THREE.MeshBasicMaterial({ color: 0xfff8eb, side: THREE.DoubleSide })
    );
    border.position.set(0, 0, -0.006);
    barBg.add(border);

    barFill = new THREE.Mesh(
      new THREE.PlaneGeometry(0.76, 0.095),
      new THREE.MeshBasicMaterial({ color: 0x2bbf7d, side: THREE.DoubleSide })
    );
    barFill.position.set(0, 1.67, 0.01);
    barFill.rotation.x = -0.78;
    barFill.visible = false;
    group.add(barBg, barFill);
  }

  const hintSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ transparent: true, depthTest: false, opacity: 0.98 })
  );
  hintSprite.scale.set(2.20, 0.55, 1);
  hintSprite.position.set(0, 1.72, 0);
  hintSprite.renderOrder = 18;
  hintSprite.visible = false;
  group.add(hintSprite);

  return { group, highlightMesh, hintSprite, itemAnchor, burnerGlow, panGroup, knifeGroup, barBg, barFill };
}

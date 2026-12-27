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
  facingArrow: THREE.Mesh;
  holdAnchor: THREE.Group;
  nameSprite: THREE.Sprite;
  badgeHex: string;
}

export function makeNameSprite(text: string, dotColor = "#4f74f2"): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 272;
  canvas.height = 72;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.font = "800 30px Rubik, system-ui, sans-serif";
  const textW = ctx.measureText(text).width;
  const w = Math.min(254, Math.max(114, textW + 66));
  const x = (272 - w) / 2;

  ctx.fillStyle = "rgba(14, 20, 28, 0.56)";
  ctx.beginPath();
  ctx.roundRect(x, 16, w, 46, 23);
  ctx.fill();

  ctx.fillStyle = "rgba(22, 30, 40, 0.96)";
  ctx.beginPath();
  ctx.roundRect(x, 11, w, 46, 23);
  ctx.fill();

  // Bold team color left tab + rim so players spot each chef immediately
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, 11, w, 46, 23);
  ctx.clip();
  ctx.fillStyle = dotColor;
  ctx.fillRect(x, 11, 22, 46);
  ctx.restore();

  ctx.strokeStyle = dotColor;
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.roundRect(x, 11, w, 46, 23);
  ctx.stroke();

  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(x + 30, 34, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#161E28";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + 44, 35, w - 58);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false })
  );
  sprite.scale.set(1.85, 0.49, 1);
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

  // Soft radial contact shadow under feet (scaled up for bigger chefs!)
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.30, 1.30),
    new THREE.MeshBasicMaterial({ map: tex.shadowDisc, transparent: true, depthWrite: false })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.012;
  root.add(contactShadow);

  // Double-contrast floor ring so chefs pop boldly off warm ceramic tile floor
  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.60, 0.68, 32),
    new THREE.MeshBasicMaterial({
      color: 0x1a222b,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.016;
  const playerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.61, 32),
    new THREE.MeshBasicMaterial({
      color: palette.badgeHex,
      transparent: true,
      opacity: 0.96,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  playerRing.rotation.x = -Math.PI / 2;
  playerRing.position.y = 0.020;
  root.add(outerRing, playerRing);

  // Crisp directional aiming pointer triangle attached to bodyGroup so facing direction is ALWAYS unmistakable!
  const facingArrow = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.34, 3),
    new THREE.MeshBasicMaterial({ color: 0xffe04a })
  );
  facingArrow.rotation.x = Math.PI / 2;
  facingArrow.scale.set(1, 1, 0.24);
  facingArrow.position.set(0, 0.04, 0.64);
  bodyGroup.add(facingArrow);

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

  // Bigger bold chef toque with team-colored band AND subtle top accent button for instant ID from behind/above!
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.295, 0.27, 0.20, 22), mat(palette.apron, 0.32));
  hatBand.position.y = 0.24;
  const hatTrim = new THREE.Mesh(new THREE.TorusGeometry(0.282, 0.028, 6, 24), whiteMat);
  hatTrim.rotation.x = Math.PI / 2;
  hatTrim.position.y = 0.165;
  const hatCrownDot = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 8), mat(palette.apron, 0.28));
  hatCrownDot.position.set(0, 0.66, 0);
  headGroup.add(hatBand, hatTrim, hatCrownDot);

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

  // Noticeably bigger, chunkier chef scale (~1.26x) for clear living-room readability!
  bodyGroup.scale.setScalar(1.26);
  enableShadows(bodyGroup, true, true);

  const nameSprite = makeNameSprite(nickname, palette.badgeHex);
  nameSprite.position.set(0, 2.38, 0);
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
    facingArrow,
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
  } else if (item === "bun") {
    const baseBun = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.10, 18), mat(0xd18a3d, 0.68));
    baseBun.position.y = 0.05;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.245, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      mat(0xdf8d33, 0.34, 0.06)
    );
    dome.scale.set(1, 0.78, 1);
    dome.position.y = 0.09;
    const seedMat = mat(0xfff4d4, 0.6);
    [[0, 0.27, 0], [0.09, 0.23, 0.09], [-0.09, 0.23, 0.08], [0.07, 0.22, -0.10], [-0.10, 0.21, -0.07]].forEach(([sx, sy, sz]) => {
      const sd = new THREE.Mesh(new THREE.SphereGeometry(0.019, 6, 5), seedMat);
      sd.scale.set(1.3, 0.6, 0.8);
      sd.position.set(sx, sy, sz);
      g.add(sd);
    });
    g.add(baseBun, dome);
  } else if (item === "croissant") {
    const pastryMat = mat(0xd98732, 0.42, 0.05);
    const foldMat = mat(0xb8661f, 0.56);
    const body = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.095, 10, 16, Math.PI * 1.15), pastryMat);
    body.rotation.set(Math.PI / 2, 0, -Math.PI * 0.08);
    body.position.set(0, 0.10, 0.04);
    body.scale.set(1.05, 0.9, 0.85);
    for (const a of [-0.55, 0, 0.55]) {
      const ridge = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.016, 6, 12), foldMat);
      ridge.position.set(Math.sin(a) * 0.16, 0.11, -Math.cos(a) * 0.11 + 0.08);
      ridge.rotation.y = a;
      g.add(ridge);
    }
    g.add(body);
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
  } else if (item === "tomato_raw") {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 12), mat(0xe3352f, 0.20, 0.10));
    body.scale.set(1.08, 0.88, 1.08);
    body.position.y = 0.18;
    const calyxMat = mat(0x2f8c41, 0.56);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.12, 5), calyxMat);
      leaf.position.set(Math.cos(a) * 0.06, 0.35, Math.sin(a) * 0.06);
      leaf.rotation.set(Math.sin(a) * 1.15, 0, -Math.cos(a) * 1.15);
      g.add(leaf);
    }
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.09, 6), mat(0x246b31, 0.7));
    stem.position.y = 0.38;
    g.add(body, stem);
  } else if (item === "tomato_chopped") {
    const skinMat = mat(0xd62828, 0.22);
    const fleshMat = mat(0xf76054, 0.28);
    [[-0.08, 0.03, 0.04], [0.10, 0.055, -0.05], [0.01, 0.08, 0.06]].forEach(([sx, sy, sz], i) => {
      const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.042, 16), skinMat);
      sl.position.set(sx, sy, sz);
      sl.rotation.z = (i - 1) * 0.08;
      const inr = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.132, 0.046, 14), fleshMat);
      inr.position.copy(sl.position);
      inr.rotation.copy(sl.rotation);
      g.add(sl, inr);
    });
  } else if (item === "cheese_raw") {
    const wedge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.22, 3),
      mat(0xffca2e, 0.42, 0.06)
    );
    wedge.position.y = 0.11;
    wedge.rotation.y = 0.35;
    const holeMat = mat(0xd99216, 0.65);
    [[-0.06, 0.12, 0.12], [0.10, 0.16, 0.04]].forEach(([hx, hy, hz]) => {
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), holeMat);
      h.position.set(hx, hy, hz);
      g.add(h);
    });
    g.add(wedge);
  } else if (item === "cheese_sliced") {
    const chMat = mat(0xffc928, 0.30, 0.05);
    const s1 = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.036, 0.36, 2, 0.01), chMat);
    s1.position.y = 0.025;
    const s2 = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.036, 0.34, 2, 0.01), mat(0xffdb59, 0.32));
    s2.position.set(0.02, 0.062, -0.02);
    s2.rotation.y = 0.42;
    g.add(s1, s2);
  } else if (item === "patty_raw") {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.24, 0.10, 18), mat(0xc96269, 0.64));
    p.position.y = 0.05;
    const speck = mat(0xf5d6d6, 0.72);
    [[-0.09, 0.102, 0.05], [0.08, 0.102, -0.07], [0.02, 0.102, 0.10]].forEach(([x, y, z]) => {
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 5), speck);
      sp.scale.set(1.2, 0.4, 1);
      sp.position.set(x, y, z);
      g.add(sp);
    });
    g.add(p);
  } else if (item === "patty_cooked") {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.23, 0.11, 18), mat(0x5e3018, 0.36, 0.12));
    p.position.y = 0.055;
    const grillMat = mat(0x2e1508, 0.85);
    for (const gz of [-0.09, 0, 0.09]) {
      const bar = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.018, 0.03, 1, 0.005), grillMat);
      bar.position.set(0, 0.112, gz);
      bar.rotation.y = 0.22;
      g.add(bar);
    }
    g.add(p);
  } else if (item === "patty_burnt") {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.22, 0.10, 16), mat(0x261f1d, 0.96));
    p.position.y = 0.05;
    g.add(p);
  } else if (item === "onion_raw") {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.20, 14, 12), mat(0x8e3b7a, 0.34, 0.06));
    bulb.scale.set(1.05, 0.92, 1.05);
    bulb.position.y = 0.18;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.13, 8), mat(0xb866a4, 0.5));
    tip.position.y = 0.38;
    g.add(bulb, tip);
  } else if (item === "onion_chopped") {
    const outer = mat(0x9b3e87, 0.35);
    const inner = mat(0xf6def5, 0.45);
    [[-0.07, 0.03, 0.04], [0.09, 0.06, -0.05], [0.0, 0.09, 0.05]].forEach(([x, y, z]) => {
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.024, 6, 16), outer);
      r1.rotation.x = Math.PI / 2;
      r1.position.set(x, y, z);
      const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.020, 6, 14), inner);
      r2.rotation.x = Math.PI / 2;
      r2.position.set(x, y + 0.004, z);
      g.add(r1, r2);
    });
  } else if (item === "mushroom_raw") {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.18, 10), mat(0xf0e4d0, 0.72));
    stem.position.y = 0.09;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.20, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), mat(0xa88260, 0.62));
    cap.position.y = 0.18;
    cap.scale.set(1, 0.78, 1);
    g.add(stem, cap);
  } else if (item === "mushroom_cooked") {
    const mMat = mat(0x704222, 0.24, 0.14);
    const gillMat = mat(0xa67c52, 0.52);
    [[-0.09, 0.04, 0.05, 0.4], [0.08, 0.055, -0.04, -0.5], [0.0, 0.075, 0.07, 1.1]].forEach(([x, y, z, ry]) => {
      const sl = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.05, 0.16, 2, 0.018), mMat);
      sl.position.set(x, y, z);
      sl.rotation.y = ry;
      const gDot = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.055, 0.07, 1, 0.01), gillMat);
      gDot.position.set(x, y, z);
      gDot.rotation.y = ry;
      g.add(sl, gDot);
    });
  } else if (item === "mushroom_burnt") {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), mat(0x28211f, 0.96));
    p.scale.set(1.2, 0.45, 1.0);
    p.position.y = 0.05;
    g.add(p);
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

  const order: ItemKind[] = ["bread", "bun", "croissant", "lettuce_chopped", "tomato_chopped", "onion_chopped", "patty_cooked", "mushroom_cooked", "cheese_sliced", "egg_cooked"];
  let stackY = 0.062;
  for (const kind of order) {
    if (obj.contents.includes(kind)) {
      const m = createItemMesh(kind);
      m.position.y = stackY;
      m.scale.setScalar(kind === "bread" || kind === "bun" || kind === "croissant" ? 0.86 : 0.90);
      g.add(m);
      stackY += kind === "bread" || kind === "bun" ? 0.13 : kind === "patty_cooked" ? 0.09 : kind === "cheese_sliced" ? 0.055 : 0.065;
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
      crate_bread:     { box: 0xb87232, inner: 0xf5d49f, badge: 0xf5a623 },
      crate_bun:       { box: 0xc9822c, inner: 0xffe4ad, badge: 0xffb845 },
      crate_croissant: { box: 0x9e5f24, inner: 0xf7d69e, badge: 0xe89b3c },
      crate_lettuce:   { box: 0x268053, inner: 0xaae6be, badge: 0x4ad676 },
      crate_onion:     { box: 0x73326b, inner: 0xe5bde0, badge: 0xb35cb0 },
      crate_tomato:    { box: 0xb8352d, inner: 0xf7b2aa, badge: 0xff5a4f },
      crate_cheese:    { box: 0xc9921c, inner: 0xffe89e, badge: 0xffd02e },
      crate_egg:       { box: 0xcc8b21, inner: 0xfae199, badge: 0xffd13b },
      crate_patty:     { box: 0x8f3a44, inner: 0xe6a8b0, badge: 0xe05c6c },
      crate_mushroom:  { box: 0x6e4e35, inner: 0xdcc2a5, badge: 0xa67c52 },
    };
    const cc = crateColors[kind] ?? crateColors.crate_bread;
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
      kind === "crate_bread"
        ? "bread"
        : kind === "crate_bun"
        ? "bun"
        : kind === "crate_croissant"
        ? "croissant"
        : kind === "crate_lettuce"
        ? "lettuce_raw"
        : kind === "crate_onion"
        ? "onion_raw"
        : kind === "crate_tomato"
        ? "tomato_raw"
        : kind === "crate_cheese"
        ? "cheese_raw"
        : kind === "crate_patty"
        ? "patty_raw"
        : kind === "crate_mushroom"
        ? "mushroom_raw"
        : "egg_raw";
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

  // HIGH-VISIBILITY double selection border frame + glowing corner brackets!
  const highlightMesh = new THREE.Mesh(
    new THREE.RingGeometry(0.47, 0.62, 4),
    new THREE.MeshBasicMaterial({
      color: 0xffe033,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.99,
      depthTest: false,
    })
  );
  highlightMesh.rotation.x = -Math.PI / 2;
  highlightMesh.rotation.z = Math.PI / 4;
  highlightMesh.scale.set(1.36, 1.36, 1);
  highlightMesh.position.y = 1.02;
  highlightMesh.renderOrder = 16;

  const darkOutline = new THREE.Mesh(
    new THREE.RingGeometry(0.58, 0.67, 4),
    new THREE.MeshBasicMaterial({
      color: 0x182028,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88,
      depthTest: false,
    })
  );
  darkOutline.position.z = -0.004;
  highlightMesh.add(darkOutline);

  const cornerGeo = new THREE.BoxGeometry(0.14, 0.14, 0.05);
  const cornerMat = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false });
  [[-0.48, -0.48], [0.48, -0.48], [-0.48, 0.48], [0.48, 0.48]].forEach(([cx, cy]) => {
    const ck = new THREE.Mesh(cornerGeo, cornerMat);
    ck.position.set(cx, cy, 0.01);
    highlightMesh.add(ck);
  });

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

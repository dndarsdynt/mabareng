import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { FruitKind, HarvesterPalette } from "./config";
import type { HarvestTextures } from "./textures";

function mat(color: number, roughness = 0.54, metalness = 0.04): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function enableShadows(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = cast;
      c.receiveShadow = receive;
    }
  });
}

function addGroundAO(parent: THREE.Group, tex: HarvestTextures, size: number, opacity = 0.62) {
  const sh = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshBasicMaterial({ map: tex.shadowDisc, transparent: true, opacity, depthWrite: false })
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.012;
  parent.add(sh);
}

export interface HarvesterRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftFoot: THREE.Mesh;
  rightFoot: THREE.Mesh;
  leftHand: THREE.Mesh;
  rightHand: THREE.Mesh;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
  playerRing: THREE.Mesh;
  stackAnchor: THREE.Group;
  nameSprite: THREE.Sprite;
  badgeHex: string;
}

export function makePlayerBadge(text: string, dotHex: string): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 272;
  canvas.height = 72;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 272, 72);
  ctx.font = "800 30px Rubik, system-ui, sans-serif";
  const w = Math.min(254, Math.max(116, ctx.measureText(text).width + 66));
  const x = (272 - w) / 2;

  ctx.fillStyle = "rgba(14, 20, 28, 0.56)";
  ctx.beginPath(); ctx.roundRect(x, 16, w, 46, 23); ctx.fill();
  ctx.fillStyle = "rgba(22, 30, 40, 0.96)";
  ctx.beginPath(); ctx.roundRect(x, 11, w, 46, 23); ctx.fill();

  // Bold team-colored pill rim + bright left color ribbon tab for instant recognition
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, 11, w, 46, 23); ctx.clip();
  ctx.fillStyle = dotHex;
  ctx.fillRect(x, 11, 22, 46);
  ctx.restore();

  ctx.strokeStyle = dotHex;
  ctx.lineWidth = 5.5;
  ctx.beginPath(); ctx.roundRect(x, 11, w, 46, 23); ctx.stroke();

  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath(); ctx.arc(x + 30, 34, 6.5, 0, Math.PI * 2); ctx.fill();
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
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(1.66, 0.44, 1);
  sp.renderOrder = 22;
  return sp;
}

export function makeBasketScoreTexture(score: number, accentHex: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 160;
  c.height = 76;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 160, 76);

  ctx.fillStyle = "rgba(18, 24, 32, 0.5)";
  ctx.beginPath(); ctx.roundRect(14, 13, 132, 56, 18); ctx.fill();
  ctx.fillStyle = "#FFF8EB";
  ctx.beginPath(); ctx.roundRect(14, 8, 132, 56, 18); ctx.fill();
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6.5;
  ctx.stroke();

  ctx.fillStyle = "#1F2730";
  ctx.font = "800 38px Bricolage Grotesque, Rubik, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(score), 80, 38);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function makeHintTexture(text: string, keyLabel: string, keyColor = "#3558d9"): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 360;
  canvas.height = 92;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 360, 92);
  ctx.font = "800 34px Rubik, system-ui, sans-serif";
  const textW = ctx.measureText(text).width;
  const w = Math.min(344, Math.max(168, textW + 110));
  const x = (360 - w) / 2;

  ctx.fillStyle = "rgba(14, 18, 22, 0.48)";
  ctx.beginPath(); ctx.roundRect(x, 18, w, 58, 29); ctx.fill();
  ctx.fillStyle = "rgba(24, 30, 36, 0.95)";
  ctx.beginPath(); ctx.roundRect(x, 13, w, 58, 29); ctx.fill();
  ctx.strokeStyle = "rgba(255, 224, 92, 0.95)";
  ctx.lineWidth = 4;
  ctx.stroke();

  const bx = x + 32;
  ctx.fillStyle = keyColor;
  ctx.beginPath(); ctx.arc(bx, 42, 19, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#FFF8EB";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 24px Rubik, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(keyLabel, bx, 43);

  ctx.fillStyle = "#FFF8EB";
  ctx.font = "800 34px Rubik, system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(text, bx + 30, 43, w - 92);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createHarvesterMesh(
  palette: HarvesterPalette,
  nickname: string,
  tex: HarvestTextures,
  styleIndex = 0
): HarvesterRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const style = styleIndex % 6;
  const skinMat = mat(palette.skin, 0.54);
  const bodyMat = mat(palette.body, 0.36, 0.06);
  const bandMat = mat(palette.band, 0.38);
  const brightTeamMat = new THREE.MeshStandardMaterial({
    color: palette.hex,
    roughness: 0.32,
    metalness: 0.05,
    emissive: palette.body,
    emissiveIntensity: 0.08,
  });
  const creamMat = mat(0xfff5e0, 0.62);
  const strawMat = new THREE.MeshStandardMaterial({ map: tex.straw, roughness: 0.72 });
  const shoeMat = mat(0x4a2c16, 0.52);
  const eyeMat = mat(0x1c1717, 0.10, 0.28);

  addGroundAO(root, tex, 1.24, 0.72);

  // Double-contrast floor marker ring so players pop unmistakably off green striped turf
  const outerRim = new THREE.Mesh(
    new THREE.RingGeometry(0.56, 0.64, 32),
    new THREE.MeshBasicMaterial({
      color: 0x1a222b,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  outerRim.rotation.x = -Math.PI / 2;
  outerRim.position.y = 0.022;
  const playerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.39, 0.57, 32),
    new THREE.MeshBasicMaterial({
      color: palette.hex,
      transparent: true,
      opacity: 0.96,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  playerRing.rotation.x = -Math.PI / 2;
  playerRing.position.y = 0.025;
  root.add(outerRim, playerRing);

  // Boots
  const footGeo = new RoundedBoxGeometry(0.23, 0.16, 0.34, 3, 0.06);
  const leftFoot = new THREE.Mesh(footGeo, shoeMat);
  leftFoot.position.set(-0.18, 0.08, 0.02);
  const rightFoot = new THREE.Mesh(footGeo, shoeMat);
  rightFoot.position.set(0.18, 0.08, 0.02);
  bodyGroup.add(leftFoot, rightFoot);

  // Bold team-colored vest/overalls (clearly readable from BOTH front & behind!)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.385, 0.56, 20), brightTeamMat);
  torso.position.y = 0.43;
  const shirtCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.31, 0.12, 18), creamMat);
  shirtCollar.position.y = 0.66;
  const overalls = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.395, 0.40, 20), bodyMat);
  overalls.position.y = 0.35;
  const bib = new THREE.Mesh(new RoundedBoxGeometry(0.33, 0.30, 0.16, 2, 0.04), bandMat);
  bib.position.set(0, 0.50, 0.24);
  const pocket = new THREE.Mesh(new RoundedBoxGeometry(0.19, 0.13, 0.035, 1, 0.015), creamMat);
  pocket.position.set(0, 0.42, 0.335);
  const btnMat = mat(0xf5c842, 0.24, 0.72);
  const btnL = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), btnMat);
  btnL.position.set(-0.095, 0.58, 0.328);
  const btnR = btnL.clone();
  btnR.position.x = 0.095;
  bodyGroup.add(torso, shirtCollar, overalls, bib, pocket, btnL, btnR);

  // Distinctive back knapsack / scarf bow so players running AWAY from camera read vividly!
  const pack = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.34, 0.22, 2, 0.06), bandMat);
  pack.position.set(0, 0.48, -0.32);
  const packFlap = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.12, 0.24, 2, 0.04), brightTeamMat);
  packFlap.position.set(0, 0.62, -0.32);
  const packClasp = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), btnMat);
  packClasp.position.set(0, 0.56, -0.44);
  bodyGroup.add(pack, packFlap, packClasp);

  // Chunky team bandana scarf collar + fluttering back knot tails
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.075, 8, 18), brightTeamMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.70;
  bodyGroup.add(scarf);
  if (style === 1 || style === 3 || style === 5) {
    const tailL = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.28, 0.06, 1, 0.02), brightTeamMat);
    tailL.position.set(-0.08, 0.62, -0.38);
    tailL.rotation.set(0.55, 0, -0.28);
    const tailR = new THREE.Mesh(new RoundedBoxGeometry(0.10, 0.24, 0.06, 1, 0.02), creamMat);
    tailR.position.set(0.08, 0.63, -0.38);
    tailR.rotation.set(0.55, 0, 0.32);
    bodyGroup.add(tailL, tailR);
  }

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.33, 22, 18), skinMat);
  head.position.y = 0.94;
  bodyGroup.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.345, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
    mat(palette.hair, 0.78)
  );
  hair.position.set(0, 0.96, -0.04);
  hair.rotation.x = -0.34;
  bodyGroup.add(hair);

  // Glossy eyes (dual glints), rosy blush & smile
  const eyes: THREE.Mesh[] = [];
  const eyeGeo = new THREE.SphereGeometry(0.050, 12, 10);
  const g1Geo = new THREE.SphereGeometry(0.019, 8, 8);
  const g2Geo = new THREE.SphereGeometry(0.009, 6, 6);
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const blushMat = mat(0xf06e85, 0.70);
  for (const sx of [-0.115, 0.115]) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(sx, 0.94, 0.288);
    const g1 = new THREE.Mesh(g1Geo, glintMat);
    g1.position.set(-0.016, 0.019, 0.038);
    const g2 = new THREE.Mesh(g2Geo, glintMat);
    g2.position.set(0.015, -0.014, 0.042);
    eye.add(g1, g2);
    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), blushMat);
    blush.scale.set(1.25, 0.6, 0.45);
    blush.position.set(sx * 1.66, 0.865, 0.26);
    bodyGroup.add(eye, blush);
    eyes.push(eye);
  }
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.048, 0.012, 6, 12, Math.PI),
    mat(0x522a1f, 0.52)
  );
  smile.position.set(0, 0.86, 0.302);
  smile.rotation.z = Math.PI;
  bodyGroup.add(smile);

  // Team-branded woven straw hat: straw brim + BOLD team-colored trim + team-colored crown + unique silhouette accessory!
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.59, 0.06, 26), strawMat);
  brim.position.y = 1.18;
  const brimTrim = new THREE.Mesh(new THREE.TorusGeometry(0.575, 0.052, 8, 28), brightTeamMat);
  brimTrim.rotation.x = Math.PI / 2;
  brimTrim.position.y = 1.185;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.35, 0.28, 22), brightTeamMat);
  crown.position.y = 1.33;
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.356, 0.105, 22), creamMat);
  hatBand.position.y = 1.24;
  bodyGroup.add(brim, brimTrim, crown, hatBand);

  // Unique per-player hat silhouette accessory (zero clone syndrome!)
  if (style === 0) {
    // Royal Blue: Crisp farmer badge button + visor band accent
    const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.05, 14), btnMat);
    badge.rotation.x = Math.PI / 2;
    badge.position.set(0, 1.33, 0.31);
    const jewel = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), creamMat);
    jewel.position.set(0, 1.33, 0.335);
    bodyGroup.add(badge, jewel);
  } else if (style === 1) {
    // Punchy Coral: Cute oversized twin side ribbon bow puffs
    for (const bx of [-0.34, 0.34]) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), brightTeamMat);
      puff.scale.set(1.15, 0.85, 0.72);
      puff.position.set(bx, 1.29, 0.10);
      const center = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), creamMat);
      center.position.set(bx * 0.9, 1.29, 0.17);
      bodyGroup.add(puff, center);
    }
  } else if (style === 2) {
    // Marigold: Cheerful twin green orchard leaves perched on the hat side!
    const leafMat = mat(0x2fb54b, 0.44);
    for (const [lx, rz] of [[0.22, -0.55], [0.10, -0.18]] as const) {
      const lf = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), leafMat);
      lf.scale.set(0.75, 1.45, 0.35);
      lf.position.set(lx, 1.50, 0.08);
      lf.rotation.z = rz;
      bodyGroup.add(lf);
    }
  } else if (style === 3) {
    // Mint Teal: Bright golden daisy flower pinned prominently on hat side
    const flowerC = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), btnMat);
    flowerC.position.set(0.32, 1.32, 0.18);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const pet = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), creamMat);
      pet.position.set(0.32 + Math.cos(a) * 0.085, 1.32 + Math.sin(a) * 0.085, 0.18);
      bodyGroup.add(pet);
    }
    bodyGroup.add(flowerC);
  } else if (style === 4) {
    // Berry Plum: Twin side berry pom-poms
    for (const bx of [-0.30, 0.30]) {
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), creamMat);
      pom.position.set(bx, 1.46, 0);
      bodyGroup.add(pom);
    }
  } else {
    // Sky Cobalt: Sporty side feather plume
    const plume = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 8), creamMat);
    plume.position.set(-0.34, 1.42, -0.08);
    plume.rotation.z = 0.55;
    bodyGroup.add(plume);
  }

  // Hands + team-colored wrist cuffs
  const handGeo = new THREE.SphereGeometry(0.11, 10, 10);
  const cuffGeo = new THREE.TorusGeometry(0.095, 0.028, 6, 12);
  const leftHand = new THREE.Mesh(handGeo, skinMat);
  leftHand.position.set(-0.39, 0.52, 0.22);
  const leftCuff = new THREE.Mesh(cuffGeo, brightTeamMat);
  leftCuff.rotation.x = Math.PI / 2;
  leftCuff.position.set(0, 0.05, -0.04);
  leftHand.add(leftCuff);
  const rightHand = new THREE.Mesh(handGeo, skinMat);
  rightHand.position.set(0.39, 0.52, 0.22);
  const rightCuff = leftCuff.clone();
  rightHand.add(rightCuff);
  bodyGroup.add(leftHand, rightHand);

  const stackAnchor = new THREE.Group();
  stackAnchor.position.set(0, 1.50, 0);
  bodyGroup.add(stackAnchor);

  enableShadows(bodyGroup, true, true);

  const nameSprite = makePlayerBadge(nickname, palette.hex);
  nameSprite.position.set(0, 2.04, 0);
  root.add(nameSprite);

  return {
    root,
    bodyGroup,
    leftFoot,
    rightFoot,
    leftHand,
    rightHand,
    leftEye: eyes[0],
    rightEye: eyes[1],
    playerRing,
    stackAnchor,
    nameSprite,
    badgeHex: palette.hex,
  };
}

export function createFruitMesh(kind: FruitKind, tex: HarvestTextures): THREE.Group {
  const g = new THREE.Group();

  if (kind === "apple") {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 14), mat(0xd92e2e, 0.20, 0.12));
    body.scale.set(1.06, 0.94, 1.06);
    body.position.y = 0.24;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.15, 6), mat(0x4f2c14, 0.8));
    stem.position.set(0, 0.50, 0);
    stem.rotation.z = 0.16;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.115, 8, 6), mat(0x36a84a, 0.50));
    leaf.scale.set(1.25, 0.34, 0.72);
    leaf.position.set(0.09, 0.50, 0);
    leaf.rotation.z = 0.4;
    g.add(body, stem, leaf);
  } else if (kind === "orange") {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.285, 16, 14), mat(0xf77e14, 0.32, 0.08));
    body.position.y = 0.27;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.07, 6), mat(0x2d5e22, 0.75));
    stem.position.y = 0.55;
    const leafA = new THREE.Mesh(new THREE.SphereGeometry(0.125, 8, 6), mat(0x2b9e42, 0.50));
    leafA.scale.set(1.3, 0.3, 0.65);
    leafA.position.set(0.10, 0.55, 0);
    leafA.rotation.z = 0.32;
    g.add(body, stem, leafA);
  } else if (kind === "melon") {
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.36, 18, 14),
      new THREE.MeshStandardMaterial({ map: tex.melonRind, roughness: 0.28, metalness: 0.06 })
    );
    body.scale.set(1.08, 0.96, 1.0);
    body.position.y = 0.33;
    const vine = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.022, 6, 10, Math.PI), mat(0x1f5927, 0.7));
    vine.position.y = 0.69;
    g.add(body, vine);
  } else {
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.38 : 0.18;
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    const starGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.15,
      bevelEnabled: true,
      bevelThickness: 0.055,
      bevelSize: 0.045,
      bevelSegments: 2,
    });
    starGeo.center();
    const star = new THREE.Mesh(
      starGeo,
      new THREE.MeshStandardMaterial({
        color: 0xffd02e,
        emissive: 0xff9d0a,
        emissiveIntensity: 0.85,
        roughness: 0.16,
        metalness: 0.65,
      })
    );
    star.position.y = 0.42;
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.025, 6, 24),
      new THREE.MeshBasicMaterial({ color: 0xffe885, transparent: true, opacity: 0.72 })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.42;
    g.add(star, halo);
  }

  enableShadows(g, true, true);
  return g;
}

export interface BasketRig {
  group: THREE.Group;
  targetRing: THREE.Mesh;
  flagMesh: THREE.Mesh;
  scoreSprite: THREE.Sprite;
  pileGroup: THREE.Group;
}

export function createBasketStation(palette: HarvesterPalette, tex: HarvestTextures): BasketRig {
  const group = new THREE.Group();
  addGroundAO(group, tex, 1.92, 0.72);

  const targetRing = new THREE.Mesh(
    new THREE.RingGeometry(0.76, 0.96, 32),
    new THREE.MeshBasicMaterial({
      color: 0xffe45e,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    })
  );
  targetRing.rotation.x = -Math.PI / 2;
  targetRing.position.y = 0.026;
  targetRing.visible = false;
  group.add(targetRing);

  const outer = new THREE.Mesh(
    new THREE.CylinderGeometry(0.69, 0.54, 0.68, 22),
    new THREE.MeshStandardMaterial({
      map: tex.wicker,
      bumpMap: tex.wickerBump,
      bumpScale: 0.035,
      roughness: 0.72,
    })
  );
  outer.position.y = 0.34;
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.61, 0.50, 0.12, 20), mat(0x38210d, 0.92));
  inner.position.y = 0.64;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.67, 0.08, 10, 24), mat(palette.body, 0.38));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.68;
  const lowerBand = new THREE.Mesh(new THREE.TorusGeometry(0.60, 0.045, 8, 22), mat(palette.band, 0.44));
  lowerBand.rotation.x = Math.PI / 2;
  lowerBand.position.y = 0.24;
  group.add(outer, inner, rim, lowerBand);

  const pileGroup = new THREE.Group();
  pileGroup.position.y = 0.54;
  group.add(pileGroup);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 2.08, 8), mat(0x4f2e15, 0.72));
  pole.position.set(0.62, 1.04, 0);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), mat(0xf5c842, 0.24, 0.75));
  knob.position.set(0.62, 2.11, 0);
  const flagMesh = new THREE.Mesh(new THREE.ConeGeometry(0.30, 0.66, 3), mat(palette.body, 0.48));
  flagMesh.rotation.z = -Math.PI / 2;
  flagMesh.scale.set(1, 1, 0.22);
  flagMesh.position.set(0.94, 1.86, 0);
  group.add(pole, knob, flagMesh);

  enableShadows(group, true, true);

  const scoreSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeBasketScoreTexture(0, palette.hex),
      transparent: true,
      depthTest: false,
    })
  );
  scoreSprite.scale.set(1.24, 0.59, 1);
  scoreSprite.position.set(0, 1.38, 0);
  scoreSprite.renderOrder = 19;
  group.add(scoreSprite);

  return { group, targetRing, flagMesh, scoreSprite, pileGroup };
}

export interface OrchardDiorama {
  group: THREE.Group;
  windmillBlades: THREE.Group;
  trees: THREE.Group[];
  lanterns: THREE.Mesh[];
  pollen: THREE.Points;
  rushBeam: THREE.Mesh;
  clouds: THREE.Group[];
}

function createFruitTree(fruitColor: number, tex: HarvestTextures, scale = 1): THREE.Group {
  const g = new THREE.Group();
  addGroundAO(g, tex, 2.6, 0.68);

  const barkMat = new THREE.MeshStandardMaterial({ map: tex.bark, roughness: 0.88 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 1.95, 10), barkMat);
  trunk.position.y = 0.98;
  g.add(trunk);

  // Flared root buttresses
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const root = new THREE.Mesh(new RoundedBoxGeometry(0.20, 0.22, 0.44, 2, 0.05), barkMat);
    root.position.set(Math.cos(a) * 0.28, 0.11, Math.sin(a) * 0.28);
    root.rotation.y = -a + Math.PI / 2;
    g.add(root);
  }

  const leafMats = [
    new THREE.MeshStandardMaterial({ map: tex.foliage, bumpMap: tex.foliageBump, bumpScale: 0.045, color: 0x8de67a, roughness: 0.72 }),
    new THREE.MeshStandardMaterial({ map: tex.foliage, bumpMap: tex.foliageBump, bumpScale: 0.045, color: 0xffffff, roughness: 0.68 }),
    new THREE.MeshStandardMaterial({ map: tex.foliage, bumpMap: tex.foliageBump, bumpScale: 0.045, color: 0x5ec968, roughness: 0.74 }),
  ];
  [
    [0, 2.38, 0, 1.18],
    [-0.68, 2.05, 0.42, 0.80],
    [0.72, 2.12, -0.25, 0.84],
    [0.14, 2.88, -0.18, 0.76],
    [-0.36, 2.25, -0.62, 0.74],
    [0.42, 2.00, 0.66, 0.62],
  ].forEach(([cx, cy, cz, r], i) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), leafMats[i % 3]);
    puff.position.set(cx, cy, cz);
    g.add(puff);
  });

  // Glossy hanging fruits + tiny white blossom dots
  const fMat = mat(fruitColor, 0.24, 0.10);
  const blossomMat = mat(0xfff4df, 0.55);
  [
    [-0.64, 2.16, 0.96],
    [0.52, 2.02, 0.92],
    [0.10, 2.74, 0.82],
    [-0.98, 1.98, 0.18],
    [0.95, 2.12, 0.22],
    [-0.18, 2.32, 1.05],
  ].forEach(([fx, fy, fz]) => {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.165, 10, 8), fMat);
    f.position.set(fx, fy, fz);
    g.add(f);
  });
  [[-0.38, 2.68, 0.82], [0.76, 2.52, 0.55], [-0.82, 2.35, 0.62]].forEach(([bx, by, bz]) => {
    const bl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), blossomMat);
    bl.position.set(bx, by, bz);
    g.add(bl);
  });

  g.scale.setScalar(scale);
  enableShadows(g, true, true);
  return g;
}

function createWildflowerPatch(colors: number[]): THREE.Group {
  const g = new THREE.Group();
  const stemMat = mat(0x287834, 0.72);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.3;
    const d = 0.14 + (i % 2) * 0.10;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    const h = 0.18 + (i % 2) * 0.08;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, h, 5), stemMat);
    stem.position.set(x, h / 2, z);
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), mat(colors[i % colors.length], 0.48));
    petal.scale.set(1.1, 0.7, 1.1);
    petal.position.set(x, h + 0.03, z);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.034, 6, 6), mat(0xffcf36, 0.4));
    core.position.set(x, h + 0.07, z);
    g.add(stem, petal, core);
  }
  enableShadows(g, true, true);
  return g;
}

function createBerryBush(berryColor: number, tex: HarvestTextures, scale = 1): THREE.Group {
  const g = new THREE.Group();
  addGroundAO(g, tex, 1.1, 0.55);
  const fMat = new THREE.MeshStandardMaterial({ map: tex.foliage, bumpMap: tex.foliageBump, bumpScale: 0.035, color: 0x66cc66, roughness: 0.70 });
  [[0, 0.30, 0, 0.42], [-0.28, 0.22, 0.14, 0.28], [0.28, 0.24, -0.10, 0.30]].forEach(([x, y, z, r]) => {
    const p = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), fMat);
    p.position.set(x, y, z);
    g.add(p);
  });
  const bMat = mat(berryColor, 0.25, 0.08);
  [[-0.14, 0.42, 0.36], [0.18, 0.36, 0.34], [0.02, 0.62, 0.22]].forEach(([x, y, z]) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 6), bMat);
    b.position.set(x, y, z);
    g.add(b);
  });
  g.scale.setScalar(scale);
  enableShadows(g, true, true);
  return g;
}

function createHayBale(tex: HarvestTextures, rotY = 0): THREE.Group {
  const g = new THREE.Group();
  addGroundAO(g, tex, 1.3, 0.55);
  const bale = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.36, 0.72, 16),
    new THREE.MeshStandardMaterial({ map: tex.straw, roughness: 0.85 })
  );
  bale.rotation.z = Math.PI / 2;
  bale.position.y = 0.36;
  const bandMat = mat(0x7a4c22, 0.7);
  for (const bx of [-0.18, 0.18]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.365, 0.022, 6, 18), bandMat);
    band.rotation.y = Math.PI / 2;
    band.position.set(bx, 0.36, 0);
    g.add(band);
  }
  g.add(bale);
  g.rotation.y = rotY;
  enableShadows(g, true, true);
  return g;
}

export function buildOrchardDiorama(tex: HarvestTextures): OrchardDiorama {
  const group = new THREE.Group();
  const trees: THREE.Group[] = [];
  const lanterns: THREE.Mesh[] = [];

  // Lush textured meadow island with scalloped emerald overhang lip & layered earthen cliff base
  const meadow = new THREE.Mesh(
    new THREE.CylinderGeometry(6.95, 7.1, 0.42, 48),
    new THREE.MeshStandardMaterial({
      map: tex.grass,
      bumpMap: tex.grassBump,
      bumpScale: 0.028,
      roughness: 0.82,
    })
  );
  meadow.position.y = -0.21;
  meadow.receiveShadow = true;
  group.add(meadow);

  const turfLip = new THREE.Mesh(
    new THREE.TorusGeometry(6.94, 0.22, 10, 48),
    new THREE.MeshStandardMaterial({ color: 0x2b7528, roughness: 0.88 })
  );
  turfLip.rotation.x = Math.PI / 2;
  turfLip.position.y = -0.22;
  turfLip.receiveShadow = true;
  group.add(turfLip);

  const earthBase = new THREE.Mesh(
    new THREE.CylinderGeometry(6.95, 6.1, 1.05, 42),
    new THREE.MeshStandardMaterial({ map: tex.earthCliff, roughness: 0.94 })
  );
  earthBase.position.y = -0.84;
  earthBase.receiveShadow = true;
  group.add(earthBase);

  // Warm sandstone cobblestone center plaza + engraved golden ring
  const plaza = new THREE.Mesh(
    new THREE.CylinderGeometry(1.78, 1.82, 0.04, 32),
    new THREE.MeshStandardMaterial({
      map: tex.stonePath,
      bumpMap: tex.stoneBump,
      bumpScale: 0.035,
      roughness: 0.78,
    })
  );
  plaza.position.y = 0.015;
  plaza.receiveShadow = true;
  group.add(plaza);

  const starCircle = new THREE.Mesh(
    new THREE.RingGeometry(1.44, 1.60, 32),
    new THREE.MeshBasicMaterial({ color: 0xffd54f, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
  );
  starCircle.rotation.x = -Math.PI / 2;
  starCircle.position.y = 0.04;
  group.add(starCircle);

  // Radiating stepping stones connecting center plaza toward cardinal directions
  const stoneMat = new THREE.MeshStandardMaterial({ map: tex.stonePath, roughness: 0.80 });
  for (let d = 0; d < 6; d++) {
    const a = (d / 6) * Math.PI * 2 + Math.PI / 6;
    [2.55, 3.55].forEach((rad) => {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.30, 0.035, 10), stoneMat);
      st.position.set(Math.cos(a) * rad, 0.012, Math.sin(a) * rad);
      st.receiveShadow = true;
      group.add(st);
    });
  }

  // Vertical soft golden beam (flares bright on Star spawn & Golden Rush)
  const rushBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.65, 6.8, 24, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffd54d,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  rushBeam.position.y = 3.4;
  group.add(rushBeam);

  // Rustic cedar perimeter fence posts + rails + glowing lanterns
  const postMat = new THREE.MeshStandardMaterial({
    map: tex.woodCedar,
    bumpMap: tex.woodBump,
    bumpScale: 0.02,
    roughness: 0.74,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({ map: tex.woodDark, roughness: 0.82 });
  const postCount = 24;
  for (let i = 0; i < postCount; i++) {
    const a = (i / postCount) * Math.PI * 2;
    const isFrontLow = Math.sin(a) > 0.52;
    const px = Math.cos(a) * 6.45;
    const pz = Math.sin(a) * 6.45;
    const h = isFrontLow ? 0.52 : 0.96;
    const post = new THREE.Mesh(new RoundedBoxGeometry(0.22, h, 0.22, 2, 0.035), postMat);
    post.position.set(px, h / 2, pz);
    post.castShadow = true;
    post.receiveShadow = true;
    group.add(post);

    const cap = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.06, 0.26, 1, 0.015), darkWoodMat);
    cap.position.set(px, h + 0.02, pz);
    group.add(cap);

    const na = ((i + 1) / postCount) * Math.PI * 2;
    const nx = Math.cos(na) * 6.45;
    const nz = Math.sin(na) * 6.45;
    const len = Math.hypot(nx - px, nz - pz);
    const rotY = -Math.atan2(nz - pz, nx - px);
    if (!isFrontLow) {
      for (const ry of [0.34, 0.70]) {
        const rail = new THREE.Mesh(new RoundedBoxGeometry(len, 0.09, 0.075, 1, 0.015), postMat);
        rail.position.set((px + nx) / 2, ry, (pz + nz) / 2);
        rail.rotation.y = rotY;
        rail.castShadow = true;
        group.add(rail);
      }
    }

    if (!isFrontLow && i % 3 === 0) {
      const l = new THREE.Mesh(
        new THREE.SphereGeometry(0.125, 10, 8),
        new THREE.MeshStandardMaterial({
          color: 0xfff0b5,
          emissive: 0xffb32e,
          emissiveIntensity: 1.7,
          roughness: 0.2,
        })
      );
      l.position.set(px, h + 0.16, pz);
      group.add(l);
      lanterns.push(l);
    }
  }

  // 4 textured lush fruit trees
  const treeDefs: [number, number, number, number][] = [
    [-6.55, -3.55, 0xd92e2e, 1.18],
    [-2.35, -6.65, 0xf77e14, 1.08],
    [2.55, -6.55, 0xd92e2e, 1.10],
    [6.65, -3.45, 0xf77e14, 1.16],
  ];
  treeDefs.forEach(([tx, tz, col, sc]) => {
    const t = createFruitTree(col, tex, sc);
    t.position.set(tx, 0, tz);
    group.add(t);
    trees.push(t);
  });

  // Rich detailed wooden windmill with stone plinth, timber framing, glowing window & arched door
  const wm = new THREE.Group();
  wm.position.set(-4.95, 0, -6.15);
  addGroundAO(wm, tex, 2.5, 0.68);
  const wmBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.88, 0.96, 0.45, 12),
    new THREE.MeshStandardMaterial({ map: tex.stonePath, bumpMap: tex.stoneBump, bumpScale: 0.03, roughness: 0.85 })
  );
  wmBase.position.y = 0.225;
  const wmTower = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.86, 2.35, 12), mat(0xf5e2be, 0.72));
  wmTower.position.y = 1.48;
  const wmDoor = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.72, 0.12, 2, 0.08), darkWoodMat);
  wmDoor.position.set(0, 0.70, 0.74);
  const wmWin = new THREE.Mesh(
    new THREE.CircleGeometry(0.18, 12),
    new THREE.MeshStandardMaterial({ color: 0xffe49e, emissive: 0xffb338, emissiveIntensity: 0.8, roughness: 0.2 })
  );
  wmWin.position.set(0, 1.72, 0.70);
  const wmRoof = new THREE.Mesh(new THREE.ConeGeometry(0.80, 0.96, 12), mat(0xcf3f34, 0.56));
  wmRoof.position.y = 3.08;
  const wmFinial = new THREE.Mesh(new THREE.SphereGeometry(0.10, 8, 8), mat(0xf5c842, 0.25, 0.75));
  wmFinial.position.y = 3.60;
  const windmillBlades = new THREE.Group();
  windmillBlades.position.set(0, 2.22, 0.74);
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) / 2;
    const spar = new THREE.Mesh(new RoundedBoxGeometry(0.085, 1.72, 0.06, 1, 0.01), darkWoodMat);
    spar.position.y = 0.86;
    const sail = new THREE.Mesh(new RoundedBoxGeometry(0.36, 1.22, 0.03, 1, 0.01), mat(0xfff4dd, 0.82));
    sail.position.set(0.20, 1.00, 0.02);
    arm.add(spar, sail);
    windmillBlades.add(arm);
  }
  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), darkWoodMat);
  windmillBlades.add(hub);
  wm.add(wmBase, wmTower, wmDoor, wmWin, wmRoof, wmFinial, windmillBlades);
  enableShadows(wm, true, true);
  group.add(wm);

  // Overflowing Market Cart with crates of apples/oranges & chalkboard sign
  const cart = new THREE.Group();
  cart.position.set(5.05, 0, -6.05);
  cart.rotation.y = -0.35;
  addGroundAO(cart, tex, 2.4, 0.65);
  const cartBody = new THREE.Mesh(new RoundedBoxGeometry(1.78, 0.78, 0.98, 2, 0.05), postMat);
  cartBody.position.y = 0.65;
  for (const wx of [-0.66, 0.66]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.14, 16), darkWoodMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wx, 0.34, 0.50);
    const hubW = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.16, 10), mat(0xf5c842, 0.3, 0.7));
    hubW.rotation.x = Math.PI / 2;
    hubW.position.set(wx, 0.34, 0.50);
    cart.add(wheel, hubW);
  }
  // Display apples & oranges piled on cart bed
  const cartApple = mat(0xd92e2e, 0.25, 0.08);
  const cartOrange = mat(0xf77e14, 0.32, 0.05);
  for (let i = 0; i < 6; i++) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), i < 3 ? cartApple : cartOrange);
    f.position.set(-0.55 + i * 0.22, 1.12 + (i % 2) * 0.08, 0.12 - (i % 2) * 0.16);
    cart.add(f);
  }
  for (const px of [-0.82, 0.82]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 1.18, 6), darkWoodMat);
    pole.position.set(px, 1.56, 0);
    cart.add(pole);
  }
  const awning = new THREE.Mesh(
    new RoundedBoxGeometry(2.05, 0.13, 1.24, 2, 0.03),
    new THREE.MeshStandardMaterial({ map: tex.awningStripe, roughness: 0.65 })
  );
  awning.position.set(0, 2.18, 0.05);
  awning.rotation.x = 0.24;
  // Front chalkboard sign panel framed cleanly above the cart wheels (no overlap!)
  const signFrame = new THREE.Mesh(
    new RoundedBoxGeometry(1.02, 0.42, 0.04, 2, 0.015),
    darkWoodMat
  );
  signFrame.position.set(0, 0.90, 0.575);
  const signFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.94, 0.36),
    new THREE.MeshStandardMaterial({ map: tex.cartSign, roughness: 0.82 })
  );
  signFace.position.set(0, 0.90, 0.598);
  cart.add(cartBody, awning, signFrame, signFace);
  enableShadows(cart, true, true);
  group.add(cart);

  // Cozy orchard micro-props tucked cleanly along outer fence edges (zero gameplay collision)
  const hayA = createHayBale(tex, 0.45);
  hayA.position.set(-5.75, 0, -2.1);
  const hayB = createHayBale(tex, -0.35);
  hayB.position.set(-5.45, 0, -1.25);
  const bushL = createBerryBush(0xe6433e, tex, 1.05);
  bushL.position.set(-6.05, 0, 1.85);
  const bushR = createBerryBush(0xffc936, tex, 0.95);
  bushR.position.set(6.15, 0, 1.65);
  const bushTop = createBerryBush(0xe6433e, tex, 0.88);
  bushTop.position.set(0.05, 0, -6.15);
  group.add(hayA, hayB, bushL, bushR, bushTop);

  // Scattered wildflower clusters dotting the meadow edge
  const flSpots: [number, number, number[]][] = [
    [-5.0, 2.9, [0xff6b7a, 0xffd236]],
    [4.8, 3.2, [0x6bb8ff, 0xffd236]],
    [-3.6, -5.0, [0xffd236, 0xfff5e2]],
    [3.5, -4.9, [0xff6b7a, 0xfff5e2]],
    [-0.9, 5.4, [0xffd236, 0xff8278]],
    [1.4, 5.3, [0x6bb8ff, 0xfff5e2]],
  ];
  flSpots.forEach(([fx, fz, cols]) => {
    const fl = createWildflowerPatch(cols);
    fl.position.set(fx, 0, fz);
    group.add(fl);
  });

  // Floating golden pollen motes
  const pCount = 56;
  const positions = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    positions[i * 3 + 0] = (Math.random() - 0.5) * 14.5;
    positions[i * 3 + 1] = 0.7 + Math.random() * 4.2;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 12.5;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const pollen = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({ color: 0xffe485, size: 0.11, transparent: true, opacity: 0.75, depthWrite: false })
  );
  group.add(pollen);

  // =========================================================================
  // EXPANSIVE LIVING COUNTRYSIDE VALLEY (eliminates floating-in-void look!)
  // =========================================================================

  // 1. Smooth emerald knoll skirt grounding the orchard into the valley floor (no stretched stripes)
  const hillSkirt = new THREE.Mesh(
    new THREE.CylinderGeometry(7.08, 10.2, 1.38, 48),
    new THREE.MeshStandardMaterial({
      color: 0x3b8f38,
      roughness: 0.90,
    })
  );
  hillSkirt.position.y = -0.84;
  hillSkirt.receiveShadow = true;
  group.add(hillSkirt);

  // Subtle decorative mossy rocks nestled around the orchard knoll edge
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x7c877c, roughness: 0.92 });
  [
    [-8.4, -1.28, 3.2, 0.65],
    [-9.1, -1.36, 2.4, 0.42],
    [8.6, -1.28, 3.6, 0.62],
    [9.3, -1.38, 2.6, 0.38],
    [-4.8, -1.34, 7.6, 0.48],
    [5.2, -1.34, 7.4, 0.46],
  ].forEach(([rx, ry, rz, sc]) => {
    const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(sc, 0), rockMat);
    rk.scale.set(1.25, 0.72, 1.0);
    rk.position.set(rx, ry, rz);
    rk.castShadow = true;
    rk.receiveShadow = true;
    group.add(rk);
  });

  // 2. Vast rolling valley meadow stretching to the golden horizon
  const valleyFloor = new THREE.Mesh(
    new THREE.CircleGeometry(82, 56),
    new THREE.MeshStandardMaterial({ color: 0x4ca344, roughness: 0.92 })
  );
  valleyFloor.rotation.x = -Math.PI / 2;
  valleyFloor.position.y = -1.52;
  valleyFloor.receiveShadow = true;
  group.add(valleyFloor);

  // 3. Winding turquoise brook sweeping visibly around BOTH sides and behind the orchard
  const riverMat = new THREE.MeshStandardMaterial({
    color: 0x35b6d4,
    emissive: 0x104c61,
    emissiveIntensity: 0.18,
    roughness: 0.14,
    metalness: 0.28,
  });
  const bankMat = new THREE.MeshStandardMaterial({ color: 0xdcc28f, roughness: 0.92 });
  const riverCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-28, 0, -4.0),
    new THREE.Vector3(-17, 0, -3.2),
    new THREE.Vector3(-11.4, 0, -7.8),
    new THREE.Vector3(-5.0, 0, -11.4),
    new THREE.Vector3(4.5, 0, -11.2),
    new THREE.Vector3(11.4, 0, -7.2),
    new THREE.Vector3(13.2, 0, -0.5),
    new THREE.Vector3(16.8, 0, 5.2),
    new THREE.Vector3(26, 0, 8.2),
  ]);
  const bankGeo = new THREE.TubeGeometry(riverCurve, 64, 2.25, 8, false);
  bankGeo.scale(1, 0.05, 1);
  const bankMesh = new THREE.Mesh(bankGeo, bankMat);
  bankMesh.position.y = -1.52;
  bankMesh.receiveShadow = true;
  group.add(bankMesh);

  const riverGeo = new THREE.TubeGeometry(riverCurve, 64, 1.55, 8, false);
  riverGeo.scale(1, 0.07, 1);
  const riverMesh = new THREE.Mesh(riverGeo, riverMat);
  riverMesh.position.y = -1.44;
  riverMesh.receiveShadow = true;
  group.add(riverMesh);

  // 4. Warm dirt farm paths + charming open-rail wooden footbridges crossing the brook
  const pathMat = new THREE.MeshStandardMaterial({ color: 0xdab47c, roughness: 0.88 });
  const makeFootBridge = (x: number, z: number, rotY: number) => {
    const bridge = new THREE.Group();
    bridge.position.set(x, -1.40, z);
    bridge.rotation.y = rotY;
    const deck = new THREE.Mesh(new RoundedBoxGeometry(1.75, 0.16, 4.1, 2, 0.04), postMat);
    deck.position.y = 0.22;
    for (const bx of [-0.78, 0.78]) {
      const topRail = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.09, 4.0, 2, 0.02), postMat);
      topRail.position.set(bx, 0.70, 0);
      const midRail = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.07, 4.0, 2, 0.02), postMat);
      midRail.position.set(bx, 0.48, 0);
      bridge.add(topRail, midRail);
      for (const pz of [-1.8, 0, 1.8]) {
        const post = new THREE.Mesh(new RoundedBoxGeometry(0.15, 0.62, 0.15, 1, 0.02), darkWoodMat);
        post.position.set(bx, 0.48, pz);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), mat(0xfff1cc, 0.45));
        cap.position.set(bx, 0.82, pz);
        bridge.add(post, cap);
      }
    }
    bridge.add(deck);
    enableShadows(bridge, true, true);
    return bridge;
  };
  // Right bridge leading toward blue-roofed cottage; left bridge toward coral-roofed cottage
  group.add(makeFootBridge(11.0, -7.2, 0.62));
  group.add(makeFootBridge(-10.8, -7.8, -0.58));

  // Dirt connector path patches on both outer banks leading to cottages
  [
    [-12.2, -9.8, -0.52, 1.4, 3.8],
    [12.3, -9.8, 0.55, 1.4, 4.0],
    [9.4, -4.8, 0.62, 1.35, 3.4],
    [-9.2, -5.2, -0.58, 1.35, 3.4],
  ].forEach(([px, pz, rotY, w, len]) => {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, len), pathMat);
    seg.position.set(px, -1.49, pz);
    seg.rotation.y = rotY;
    seg.receiveShadow = true;
    group.add(seg);
  });

  // 5. Layered low rolling sunlit & misty hills keeping upper ~28% sky open!
  const hillDefs: [number, number, number, number, number, number][] = [
    [-19, -3.6, -24, 15.5, 5.6, 8.2],
    [0,   -3.8, -27, 17.5, 6.2, 8.8],
    [20,  -3.6, -24, 15.5, 5.8, 8.2],
    [-27, -2.9, -4,  11.0, 4.4, 14.0],
    [27,  -2.9, -3,  11.0, 4.3, 14.0],
  ];
  hillDefs.forEach(([x, y, z, sx, sy, sz], i) => {
    const hMat = new THREE.MeshStandardMaterial({
      color: i % 2 === 0 ? 0x4ca645 : 0x5eba4c,
      roughness: 0.90,
    });
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), hMat);
    hill.scale.set(sx, sy, sz);
    hill.position.set(x, y, z);
    hill.receiveShadow = true;
    group.add(hill);
  });

  // Distant hazy sage-teal ridge hills receding beneath golden-hour horizon sky
  const farHillDefs: [number, number, number, number, number, number, number][] = [
    [-29, -4.6, -42, 22, 9.2, 10, 0x4f9c92],
    [-2,  -4.9, -46, 26, 10.2, 11, 0x5ca89a],
    [26,  -4.6, -43, 24, 9.6, 10, 0x49948f],
  ];
  farHillDefs.forEach(([x, y, z, sx, sy, sz, col]) => {
    const fh = new THREE.Mesh(
      new THREE.SphereGeometry(1, 20, 14),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.95 })
    );
    fh.scale.set(sx, sy, sz);
    fh.position.set(x, y, z);
    group.add(fh);
  });

  // Soft glowing golden-hour sun peeking warmly above the eastern ridge (unfogged!)
  const sunHalo = new THREE.Mesh(
    new THREE.SphereGeometry(4.3, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xffd570, transparent: true, opacity: 0.28, depthWrite: false, fog: false })
  );
  sunHalo.position.set(14.5, 7.6, -48.2);
  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(2.35, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xffe896, fog: false })
  );
  sunDisc.position.set(14.5, 7.6, -48);
  group.add(sunHalo, sunDisc);

  // 6. Distant cozy countryside cottages grounded cleanly on the valley floor beyond the brook
  const makeCottage = (roofColor: number, wallColor: number) => {
    const cg = new THREE.Group();
    const body = new THREE.Mesh(new RoundedBoxGeometry(2.3, 1.55, 1.9, 2, 0.08), mat(wallColor, 0.78));
    body.position.y = 0.775;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.85, 1.25, 4), mat(roofColor, 0.60));
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 2.15;
    const chimney = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.78, 0.32, 1, 0.03), mat(0x9e7d63, 0.85));
    chimney.position.set(0.58, 2.38, -0.35);
    const win = new THREE.Mesh(
      new THREE.PlaneGeometry(0.48, 0.48),
      new THREE.MeshStandardMaterial({ color: 0xffe9a6, emissive: 0xffb338, emissiveIntensity: 0.85 })
    );
    win.position.set(-0.44, 0.92, 0.96);
    const door = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.78, 0.08, 1, 0.02), darkWoodMat);
    door.position.set(0.40, 0.39, 0.95);
    cg.add(body, roof, chimney, win, door);
    enableShadows(cg, true, true);
    return cg;
  };
  const cotA = makeCottage(0xd14c3f, 0xfff0d4);
  cotA.position.set(-12.6, -1.52, -12.6);
  cotA.rotation.y = 0.52;
  cotA.scale.setScalar(1.06);
  const cotB = makeCottage(0x4168b5, 0xfae6c8);
  cotB.position.set(12.8, -1.52, -12.8);
  cotB.rotation.y = -0.52;
  cotB.scale.setScalar(1.06);
  group.add(cotA, cotB);

  // 7. Mix of rounded storybook deciduous trees & pines across the valley & hills
  const makeDistantPine = (col: number, sc: number) => {
    const pg = new THREE.Group();
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.0, 6), darkWoodMat);
    tr.position.y = 0.5;
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.6, 8), mat(col, 0.82));
    c1.position.y = 1.5;
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.3, 8), mat(col, 0.80));
    c2.position.y = 2.25;
    pg.add(tr, c1, c2);
    pg.scale.setScalar(sc);
    return pg;
  };
  const makeDistantRoundTree = (col: number, sc: number) => {
    const rg = new THREE.Group();
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.20, 1.05, 7), darkWoodMat);
    tr.position.y = 0.52;
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.82, 10, 8), mat(col, 0.78));
    crown.position.y = 1.45;
    const side = new THREE.Mesh(new THREE.SphereGeometry(0.56, 8, 7), mat(col, 0.76));
    side.position.set(0.45, 1.25, 0.15);
    rg.add(tr, crown, side);
    rg.scale.setScalar(sc);
    return rg;
  };
  const treeSpots: [number, number, number, number, number, "pine" | "round"][] = [
    [-16.8, -1.52, -11.8, 0x2f7d42, 1.15, "pine"],
    [-15.2, -1.52, -7.8,  0x4ea84f, 0.96, "round"],
    [-10.2, -1.52, -15.8, 0x266b38, 1.25, "pine"],
    [-7.8,  -1.52, -14.8, 0x56b352, 0.92, "round"],
    [8.2,   -1.52, -14.6, 0x4ea84f, 0.94, "round"],
    [15.4,  -1.52, -11.2, 0x2f7d42, 1.18, "pine"],
    [16.8,  -1.52, -7.2,  0x56b352, 0.98, "round"],
    [6.6,   -1.52, -16.8, 0x266b38, 1.28, "pine"],
    [-2.4,  -0.25, -20.5, 0x2f7d42, 1.12, "pine"],
    [2.2,   -0.25, -21.0, 0x43964a, 1.04, "round"],
    [-13.5, -1.52, 1.2,   0x4ea84f, 0.95, "round"],
    [11.4,  -1.52, 2.4,   0x2f7d42, 0.94, "pine"],
  ];
  treeSpots.forEach(([x, y, z, col, sc, kind]) => {
    const t = kind === "pine" ? makeDistantPine(col, sc) : makeDistantRoundTree(col, sc);
    t.position.set(x, y, z);
    group.add(t);
  });

  // 8. Fluffy stylized clouds drifting gently above the distant ridges (unfogged cream-gold!)
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xfff8ef,
    emissive: 0xffd9b3,
    emissiveIntensity: 0.34,
    roughness: 0.95,
    fog: false,
  });
  const makeCloud = (sc: number) => {
    const cl = new THREE.Group();
    [[-1.1, 0, 0, 0.85], [0, 0.35, 0, 1.15], [1.15, 0.05, 0, 0.80], [0.55, -0.1, 0.3, 0.72]].forEach(([x, y, z, r]) => {
      const p = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), cloudMat);
      p.position.set(x, y, z);
      cl.add(p);
    });
    cl.scale.setScalar(sc);
    return cl;
  };
  const clouds: THREE.Group[] = [];
  [
    [-16, 7.6, -29, 1.35],
    [-1,  8.6, -32, 1.55],
    [14,  7.2, -28, 1.25],
    [24,  8.2, -33, 1.10],
  ].forEach(([cx, cy, cz, sc]) => {
    const cl = makeCloud(sc);
    cl.position.set(cx, cy, cz);
    group.add(cl);
    clouds.push(cl);
  });

  return { group, windmillBlades, trees, lanterns, pollen, rushBeam, clouds };
}

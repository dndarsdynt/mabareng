import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { PublicPlayer } from "@party/shared";
import type { GameHostCallbacks, GameInstance, HarvestPlayerHUD } from "../types";
import {
  ARENA_RADIUS,
  BASKET_RING_RADIUS,
  DASH_COOLDOWN,
  DASH_DURATION,
  DASH_SPEED,
  FRUIT_DEFS,
  GOLDEN_RUSH_SEC,
  HARVESTER_PALETTES,
  INVULN_DURATION,
  MAX_CARRY,
  MAX_FRUITS_ON_GROUND,
  PICKUP_RANGE,
  PLAYER_RADIUS,
  PLAYER_SPEED,
  ROUND_DURATION_SEC,
  STUN_DURATION,
  THROW_AUTO_AIM_RANGE,
  type FruitKind,
} from "./config";
import {
  buildOrchardDiorama,
  createBasketStation,
  createFruitMesh,
  createHarvesterMesh,
  makeBasketScoreTexture,
  makeHintTexture,
  makePlayerBadge,
  type BasketRig,
  type HarvesterRig,
} from "./models";
import { HarvestSound } from "./sound";
import { createHarvestTextures } from "./textures";

interface GroundFruit {
  id: number;
  kind: FruitKind;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  landed: boolean;
  mesh: THREE.Group;
  age: number;
  lockTimer: number;
}

interface FlyingFruit {
  kind: FruitKind;
  ownerId: string;
  startX: number;
  startY: number;
  startZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  t: number;
  dur: number;
  scored: boolean;
  mesh: THREE.Group;
}

interface HarvesterEntity {
  player: PublicPlayer;
  isBot: boolean;
  x: number;
  z: number;
  vx: number;
  vz: number;
  knockVx: number;
  knockVz: number;
  facingX: number;
  facingZ: number;
  facingAngle: number;
  dashTimer: number;
  dashCooldown: number;
  dashDirX: number;
  dashDirZ: number;
  stunTimer: number;
  invulnTimer: number;
  squashTimer: number;
  walkPhase: number;
  idlePhase: number;
  blinkTimer: number;
  botThinkTimer: number;
  botRetargetTimer: number;
  botDashTimer: number;
  botTargetId: number | null;
  botWanderAngle: number;
  connected: boolean;
  score: number;
  carrying: FruitKind[];
  basketX: number;
  basketZ: number;
  basket: BasketRig;
  rig: HarvesterRig;
  hintSprite: THREE.Sprite;
  hintKey: string;
}

interface Particle3D {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

export interface HarvestMountOptions {
  botIds?: string[];
}

export function mountHarvest3DGame(
  container: HTMLElement,
  participants: PublicPlayer[],
  muted: boolean,
  cb: GameHostCallbacks,
  opts?: HarvestMountOptions
): GameInstance {
  const botSet = new Set(opts?.botIds ?? []);
  const soundFx = new HarvestSound();
  soundFx.setMuted(muted);

  const width = Math.max(320, container.clientWidth);
  const height = Math.max(200, container.clientHeight);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.00;
  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  const textures = createHarvestTextures();
  const scene = new THREE.Scene();
  scene.background = textures.skyBackdrop;
  scene.fog = new THREE.Fog(0xcfe8e8, 30, 74);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.30;

  // Grounded cinematic 3/4 countryside POV with open horizon sky, clouds, hills & brook
  const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 130);
  const fitCamera = (w: number, h: number) => {
    const aspect = w / Math.max(1, h);
    camera.aspect = aspect;
    const scale = aspect < 1.55 ? 1.55 / aspect : 1;
    camera.position.set(0.2, 8.2 * scale, 17.0 * scale);
    camera.lookAt(0, 1.75, -1.2);
    camera.updateProjectionMatrix();
  };
  fitCamera(width, height);

  // High-contrast 3/4 golden-hour warm-key / cool-sky-fill lighting (zero flatness!)
  const hemi = new THREE.HemisphereLight(0xfff0d0, 0x26381c, 0.38);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffc66e, 2.45);
  sun.position.set(12.5, 9.0, 5.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 38;
  sun.shadow.camera.left = -10.5;
  sun.shadow.camera.right = 10.5;
  sun.shadow.camera.top = 10.5;
  sun.shadow.camera.bottom = -10.5;
  sun.shadow.bias = -0.0002;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);

  const rimFill = new THREE.DirectionalLight(0x66a3ff, 0.84);
  rimFill.position.set(-10.5, 5.5, -5.0);
  scene.add(rimFill);

  const diorama = buildOrchardDiorama(textures);
  scene.add(diorama.group);

  // Spawn players (2 to 6) evenly around the orchard + matching wicker baskets
  const list = participants.slice(0, 6);
  const harvesters = new Map<string, HarvesterEntity>();
  const hintTexCache = new Map<string, THREE.CanvasTexture>();

  list.forEach((p, idx) => {
    const palette = HARVESTER_PALETTES[idx % HARVESTER_PALETTES.length];
    const angle = (idx / Math.max(1, list.length)) * Math.PI * 2 + Math.PI / 6;
    const bx = Math.cos(angle) * BASKET_RING_RADIUS;
    const bz = Math.sin(angle) * BASKET_RING_RADIUS;

    const basket = createBasketStation(palette, textures);
    basket.group.position.set(bx, 0, bz);
    scene.add(basket.group);

    const sx = Math.cos(angle) * 2.85;
    const sz = Math.sin(angle) * 2.85;
    const rig = createHarvesterMesh(palette, p.nickname, textures, idx);
    rig.root.position.set(sx, 0, sz);
    scene.add(rig.root);

    const hintSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ transparent: true, depthTest: false, opacity: 0.98 })
    );
    hintSprite.scale.set(2.08, 0.53, 1);
    hintSprite.position.set(0, 2.52, 0);
    hintSprite.renderOrder = 23;
    hintSprite.visible = false;
    rig.root.add(hintSprite);

    harvesters.set(p.id, {
      player: p,
      isBot: botSet.has(p.id),
      x: sx,
      z: sz,
      vx: 0,
      vz: 0,
      knockVx: 0,
      knockVz: 0,
      facingX: -Math.cos(angle),
      facingZ: -Math.sin(angle),
      facingAngle: Math.atan2(-Math.cos(angle), -Math.sin(angle)),
      dashTimer: 0,
      dashCooldown: 0,
      dashDirX: 0,
      dashDirZ: 1,
      stunTimer: 0,
      invulnTimer: 0,
      squashTimer: 0,
      walkPhase: idx * 1.1,
      idlePhase: idx * 1.5,
      blinkTimer: 1.6 + idx * 0.7,
      botThinkTimer: 0.25 + idx * 0.15,
      botRetargetTimer: 0.1 + idx * 0.12,
      botDashTimer: 3.5 + idx * 1.4,
      botTargetId: null,
      botWanderAngle: angle + Math.PI * 0.5,
      connected: p.connected,
      score: 0,
      carrying: [],
      basketX: bx,
      basketZ: bz,
      basket,
      rig,
      hintSprite,
      hintKey: "",
    });
  });

  // Dynamic game entities
  const fruits: GroundFruit[] = [];
  const flying: FlyingFruit[] = [];
  const particles: Particle3D[] = [];
  const pGeo = new THREE.SphereGeometry(0.09, 8, 6);
  let fruitSeq = 1;

  let timeRemaining = ROUND_DURATION_SEC;
  let spawnTimer = 0.6;
  let starTimer = 11.0;
  let rushAnnounced = false;
  let starBeamTimer = 0;
  let feedbackText: string | null = null;
  let feedbackTimer = 0;
  let hudEmitTimer = 0;
  let isPaused = false;
  let finished = false;
  let destroyed = false;
  let elapsed = 0;
  let shakeTimer = 0;

  const setFeedback = (msg: string, dur = 1.6) => {
    feedbackText = msg;
    feedbackTimer = dur;
  };

  const spawnBurst = (wx: number, wy: number, wz: number, color: number, count = 8) => {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(
        pGeo,
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.94 })
      );
      m.position.set(wx, wy, wz);
      scene.add(m);
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const spd = 1.4 + Math.random() * 2.1;
      particles.push({
        mesh: m,
        vx: Math.cos(a) * spd,
        vy: 2.1 + Math.random() * 1.9,
        vz: Math.sin(a) * spd,
        life: 0.48 + Math.random() * 0.14,
        maxLife: 0.58,
      });
    }
  };

  const spawnFruit = (forced?: FruitKind, at?: { x: number; y: number; z: number; vx?: number; vy?: number; vz?: number; lock?: number }) => {
    if (!forced && fruits.length >= MAX_FRUITS_ON_GROUND) return;
    let kind: FruitKind = forced ?? "apple";
    if (!forced) {
      const r = Math.random();
      kind = r < 0.48 ? "apple" : r < 0.80 ? "orange" : "melon";
    }
    const mesh = createFruitMesh(kind, textures);
    let x = at?.x ?? 0;
    let z = at?.z ?? 0;
    if (!at) {
      if (kind === "star") {
        x = (Math.random() - 0.5) * 1.1;
        z = (Math.random() - 0.5) * 1.1;
      } else {
        const a = Math.random() * Math.PI * 2;
        const rad = 1.0 + Math.random() * 3.1;
        x = Math.cos(a) * rad;
        z = Math.sin(a) * rad;
      }
    }
    const y = at?.y ?? (kind === "star" ? 5.6 : 4.2);
    mesh.position.set(x, y, z);
    scene.add(mesh);

    fruits.push({
      id: fruitSeq++,
      kind,
      x,
      y,
      z,
      vx: at?.vx ?? 0,
      vy: at?.vy ?? 0,
      vz: at?.vz ?? 0,
      landed: false,
      mesh,
      age: 0,
      lockTimer: at?.lock ?? 0,
    });
    if (kind === "star") {
      starBeamTimer = 3.2;
      soundFx.playStarSpawn();
      setFeedback("Bintang Emas jatuh di tengah! (+60)", 1.9);
    }
  };

  // Seed initial lively orchard fruit spread
  spawnFruit("apple", { x: -1.6, y: 1.5, z: -0.9 });
  spawnFruit("apple", { x: 1.5, y: 1.8, z: 0.8 });
  spawnFruit("orange", { x: 0.2, y: 2.0, z: -1.7 });
  spawnFruit("orange", { x: -0.9, y: 1.7, z: 1.6 });
  spawnFruit("melon", { x: 0.0, y: 2.2, z: 0.1 });

  const refreshStack = (h: HarvesterEntity) => {
    while (h.rig.stackAnchor.children.length > 0) {
      h.rig.stackAnchor.remove(h.rig.stackAnchor.children[0]);
    }
    let y = 0;
    h.carrying.forEach((kind, i) => {
      const m = createFruitMesh(kind, textures);
      m.position.set(0, y, 0);
      m.scale.setScalar(kind === "melon" ? 0.92 : 0.88);
      m.rotation.y = i * 0.6;
      h.rig.stackAnchor.add(m);
      y += kind === "melon" ? 0.56 : 0.44;
    });
    // Keep name pill floating cleanly above the highest stacked fruit!
    h.rig.nameSprite.position.y = Math.max(2.02, 1.72 + y);
  };

  const updateBasketVisual = (h: HarvesterEntity, addedKind: FruitKind) => {
    const mat = h.basket.scoreSprite.material as THREE.SpriteMaterial;
    mat.map?.dispose();
    mat.map = makeBasketScoreTexture(h.score, h.rig.badgeHex);
    mat.needsUpdate = true;

    if (h.basket.pileGroup.children.length < 10) {
      const m = createFruitMesh(addedKind, textures);
      const idx = h.basket.pileGroup.children.length;
      const a = idx * 2.1;
      m.scale.setScalar(0.62);
      m.position.set(Math.cos(a) * 0.24, Math.min(0.24, idx * 0.03), Math.sin(a) * 0.24);
      h.basket.pileGroup.add(m);
    }
  };

  const handleActionA = (h: HarvesterEntity) => {
    if (h.stunTimer > 0) return;

    // 1. If carrying fruit and close enough to own basket, arc-throw it right in!
    const distBasket = Math.hypot(h.x - h.basketX, h.z - h.basketZ);
    if (h.carrying.length > 0 && distBasket <= THROW_AUTO_AIM_RANGE) {
      const kind = h.carrying.pop()!;
      refreshStack(h);
      soundFx.playThrow();
      h.squashTimer = 0.14;
      const mesh = createFruitMesh(kind, textures);
      mesh.position.set(h.x, 1.5, h.z);
      scene.add(mesh);
      flying.push({
        kind,
        ownerId: h.player.id,
        startX: h.x,
        startY: 1.5,
        startZ: h.z,
        targetX: h.basketX,
        targetY: 0.72,
        targetZ: h.basketZ,
        t: 0,
        dur: Math.max(0.24, Math.min(0.46, distBasket * 0.085)),
        scored: true,
        mesh,
      });
      return;
    }

    // 2. Otherwise try to pick up closest ground fruit
    if (h.carrying.length < MAX_CARRY) {
      let bestIdx = -1;
      let bestDist = PICKUP_RANGE;
      for (let i = 0; i < fruits.length; i++) {
        const f = fruits[i];
        if (!f.landed || f.lockTimer > 0) continue;
        const d = Math.hypot(f.x - h.x, f.z - h.z);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      if (bestIdx >= 0) {
        const [f] = fruits.splice(bestIdx, 1);
        scene.remove(f.mesh);
        h.carrying.push(f.kind);
        refreshStack(h);
        h.squashTimer = 0.12;
        soundFx.playPickup(h.carrying.length);
        spawnBurst(f.x, 0.35, f.z, FRUIT_DEFS[f.kind].color, 6);
        return;
      }
    }

    // 3. If hands full & far from basket, lob top fruit forward
    if (h.carrying.length > 0) {
      const kind = h.carrying.pop()!;
      refreshStack(h);
      soundFx.playThrow();
      spawnFruit(kind, {
        x: h.x + h.facingX * 0.65,
        y: 1.35,
        z: h.z + h.facingZ * 0.65,
        vx: h.facingX * 4.8,
        vy: 3.2,
        vz: h.facingZ * 4.8,
        lock: 0.35,
      });
    }
  };

  const handleActionB = (h: HarvesterEntity) => {
    if (h.stunTimer > 0 || h.dashCooldown > 0) return;
    h.dashTimer = DASH_DURATION;
    h.dashCooldown = DASH_COOLDOWN;
    h.dashDirX = h.facingX;
    h.dashDirZ = h.facingZ;
    h.squashTimer = 0.16;
    soundFx.playDash();
    spawnBurst(h.x, 0.25, h.z, 0xfff3d4, 6);
  };

  const applyHint = (h: HarvesterEntity, text: string, keyLabel: string, keyColor: string) => {
    const key = `${keyLabel}:${text}`;
    if (h.hintKey !== key) {
      let tex = hintTexCache.get(key);
      if (!tex) {
        tex = makeHintTexture(text, keyLabel, keyColor);
        hintTexCache.set(key, tex);
      }
      const mat = h.hintSprite.material as THREE.SpriteMaterial;
      mat.map = tex;
      mat.needsUpdate = true;
      h.hintKey = key;
    }
    h.hintSprite.position.y = h.rig.nameSprite.position.y + 0.52 + Math.sin(elapsed * 5) * 0.03;
    h.hintSprite.visible = true;
  };

  const emitHUD = () => {
    if (!cb.onHarvestHudUpdate) return;
    const all = [...harvesters.values()];
    const maxScore = Math.max(0, ...all.map((x) => x.score));
    const players: HarvestPlayerHUD[] = all
      .map((h) => ({
        id: h.player.id,
        nickname: h.player.nickname,
        colorHex: h.rig.badgeHex,
        score: h.score,
        carryingCount: h.carrying.length,
        isLeader: maxScore > 0 && h.score === maxScore,
        connected: h.connected,
      }))
      .sort((a, b) => b.score - a.score);
    cb.onHarvestHudUpdate({
      timeRemainingSec: timeRemaining,
      durationSec: ROUND_DURATION_SEC,
      isGoldenRush: timeRemaining <= GOLDEN_RUSH_SEC,
      players,
      feedbackText,
    });
  };
  emitHUD();

  let lastW = width;
  let lastH = height;
  const syncSize = () => {
    if (destroyed) return;
    const nw = Math.max(320, Math.round(container.clientWidth));
    const nh = Math.max(200, Math.round(container.clientHeight));
    if (nw !== lastW || nh !== lastH) {
      lastW = nw;
      lastH = nh;
      renderer.setSize(nw, nh);
      fitCamera(nw, nh);
    }
  };
  const ro = new ResizeObserver(syncSize);
  ro.observe(container);
  requestAnimationFrame(syncSize);

  const updateBotAI = (bot: HarvesterEntity, dt: number) => {
    bot.botThinkTimer -= dt;
    bot.botRetargetTimer -= dt;
    bot.botDashTimer -= dt;
    const distBasket = Math.hypot(bot.x - bot.basketX, bot.z - bot.basketZ);
    const allBots = [...harvesters.values()];

    // Softly blend velocity & facing for smooth, non-twitchy steering
    const steerToward = (desX: number, desZ: number, rate = 6.5) => {
      const k = 1 - Math.exp(-rate * dt);
      bot.vx += (desX - bot.vx) * k;
      bot.vz += (desZ - bot.vz) * k;
      const mag = Math.hypot(bot.vx, bot.vz);
      if (mag > 0.14) {
        bot.facingX = bot.vx / mag;
        bot.facingZ = bot.vz / mag;
      }
    };

    // Gentle separation force so bots curve cleanly around other players instead of clumping & jittering
    const separation = (): [number, number] => {
      let sx = 0;
      let sz = 0;
      for (const other of allBots) {
        if (other.player.id === bot.player.id || !other.connected) continue;
        const dx = bot.x - other.x;
        const dz = bot.z - other.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.001 && d < 1.35) {
          const w = (1.35 - d) / 1.35;
          sx += (dx / d) * w * 0.85;
          sz += (dz / d) * w * 0.85;
        }
      }
      return [sx, sz];
    };

    const [sepX, sepZ] = separation();

    // Go score if full, carrying a Golden Star, or round is almost over
    const shouldScore =
      bot.carrying.length >= MAX_CARRY ||
      bot.carrying.includes("star") ||
      (bot.carrying.length > 0 && timeRemaining < 8);

    if (shouldScore) {
      bot.botTargetId = null;
      const dx = bot.basketX - bot.x;
      const dz = bot.basketZ - bot.z;
      const d = Math.hypot(dx, dz) || 1;
      const speed = distBasket < THROW_AUTO_AIM_RANGE ? 0.45 : 0.92;
      const desX = (dx / d) * speed + sepX * 0.4;
      const desZ = (dz / d) * speed + sepZ * 0.4;
      const dm = Math.hypot(desX, desZ);
      steerToward(dm > 1 ? desX / dm : desX, dm > 1 ? desZ / dm : desZ, 6.2);

      if (distBasket <= THROW_AUTO_AIM_RANGE - 0.55 && bot.botThinkTimer <= 0) {
        handleActionA(bot);
        bot.botThinkTimer = 0.42;
      }
      return;
    }

    // Keep current target sticky (hysteresis) so bots never thrash between two fruits every frame
    let targetFruit = bot.botTargetId != null
      ? fruits.find((f) => f.id === bot.botTargetId && f.landed && f.lockTimer <= 0) ?? null
      : null;

    const scoreFruit = (f: GroundFruit): number => {
      const d = Math.hypot(f.x - bot.x, f.z - bot.z);
      let crowded = 0;
      for (const other of allBots) {
        if (!other.isBot || other.player.id === bot.player.id) continue;
        if (other.botTargetId === f.id || Math.hypot(f.x - other.x, f.z - other.z) + 0.4 < d) {
          crowded += 12;
        }
      }
      return FRUIT_DEFS[f.kind].points * 1.35 - d * 8.5 - crowded;
    };

    if (!targetFruit || bot.botRetargetTimer <= 0) {
      let bestFruit: GroundFruit | null = targetFruit;
      let bestScore = targetFruit ? scoreFruit(targetFruit) + 14 : -Infinity; // +14 stickiness bonus
      for (const f of fruits) {
        if (!f.landed || f.lockTimer > 0) continue;
        const val = scoreFruit(f) + (f.kind === "star" ? 28 : 0);
        if (val > bestScore) {
          bestScore = val;
          bestFruit = f;
        }
      }
      if (bestFruit?.id !== bot.botTargetId) {
        bot.botTargetId = bestFruit ? bestFruit.id : null;
        bot.botRetargetTimer = 0.55 + Math.random() * 0.25;
      }
      targetFruit = bestFruit;
    }

    if (targetFruit) {
      const dx = targetFruit.x - bot.x;
      const dz = targetFruit.z - bot.z;
      const d = Math.hypot(dx, dz) || 1;
      // Gentle arrival braking near pickup distance prevents overshooting & wiggling
      const pace = d < 1.15 ? 0.52 + (d / 1.15) * 0.42 : 0.94;
      const desX = (dx / d) * pace + sepX * 0.55;
      const desZ = (dz / d) * pace + sepZ * 0.55;
      const dm = Math.hypot(desX, desZ);
      steerToward(dm > 1 ? desX / dm : desX, dm > 1 ? desZ / dm : desZ, 6.8);

      if (d < PICKUP_RANGE - 0.08 && bot.botThinkTimer <= 0) {
        handleActionA(bot);
        bot.botThinkTimer = 0.34;
        bot.botTargetId = null;
        bot.botRetargetTimer = 0.2;
      } else if (
        d > 3.1 &&
        (targetFruit.kind === "star" || targetFruit.kind === "melon") &&
        bot.botDashTimer <= 0 &&
        bot.dashCooldown <= 0
      ) {
        handleActionB(bot);
        bot.botDashTimer = 4.8 + Math.random() * 3.0;
      }
      return;
    }

    // Calm gentle wandering around the sunny inner orchard when no fruits are on the ground
    bot.botWanderAngle += dt * 0.55;
    const goalX = Math.cos(bot.botWanderAngle) * 2.3;
    const goalZ = Math.sin(bot.botWanderAngle) * 2.3;
    const wx = goalX - bot.x;
    const wz = goalZ - bot.z;
    const wd = Math.hypot(wx, wz) || 1;
    const wanderX = (wx / wd) * 0.42 + sepX * 0.4;
    const wanderZ = (wz / wd) * 0.42 + sepZ * 0.4;
    steerToward(wanderX, wanderZ, 4.0);
  };

  let rafId = 0;
  let lastNow = performance.now();

  const loop = (now: number) => {
    if (destroyed) return;
    rafId = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - lastNow) / 1000);
    lastNow = now;
    elapsed += dt;

    // Living orchard diorama animation
    diorama.windmillBlades.rotation.z -= dt * (timeRemaining <= GOLDEN_RUSH_SEC ? 1.8 : 0.85);
    diorama.trees.forEach((t, i) => {
      t.rotation.z = Math.sin(elapsed * 1.2 + i * 1.3) * 0.024;
    });
    diorama.lanterns.forEach((l, i) => {
      (l.material as THREE.MeshStandardMaterial).emissiveIntensity =
        1.3 + Math.sin(elapsed * 2.4 + i) * 0.28;
    });
    diorama.pollen.position.y = Math.sin(elapsed * 0.5) * 0.18;
    diorama.pollen.rotation.y = elapsed * 0.03;
    diorama.clouds.forEach((cl, i) => {
      cl.position.x += dt * (0.28 + (i % 2) * 0.12);
      if (cl.position.x > 34) cl.position.x = -34;
    });

    if (!isPaused && !finished) {
      timeRemaining = Math.max(0, timeRemaining - dt);
      const isRush = timeRemaining <= GOLDEN_RUSH_SEC;

      if (isRush && !rushAnnounced) {
        rushAnnounced = true;
        scene.background = textures.skyRush;
        scene.fog = new THREE.Fog(0xf0ad7e, 28, 70);
        sun.color.setHex(0xffae5c);
        sun.intensity = 2.45;
        soundFx.playRushStart();
        setFeedback("PANEN RAYA! Bintang Emas berjatuhan!", 2.4);
      }

      const beamMat = diorama.rushBeam.material as THREE.MeshBasicMaterial;
      if (starBeamTimer > 0) {
        starBeamTimer -= dt;
        beamMat.opacity = Math.min(0.28, starBeamTimer * 0.12);
      } else {
        beamMat.opacity = isRush ? 0.10 + Math.sin(elapsed * 4) * 0.04 : 0;
      }

      if (timeRemaining <= 0) {
        finished = true;
        soundFx.playFinish();
        const all = [...harvesters.values()];
        const topScore = Math.max(0, ...all.map((x) => x.score));
        const winners = all.filter((x) => x.score === topScore);
        const winnerNames = winners.map((x) => x.player.nickname).join(" & ");
        cb.onFinish({
          gameId: "rebut-panen",
          mode: "competitive",
          score: topScore,
          winnerPlayerIds: winners.map((x) => x.player.id),
          summaryText:
            winners.length > 1
              ? `Seri seru! ${winnerNames} meraih ${topScore} poin!`
              : `${winnerNames} juara kebun dengan ${topScore} poin!`,
          completedAt: Date.now(),
        });
      }

      // Fruit spawning
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnFruit();
        spawnTimer = isRush ? 0.95 + Math.random() * 0.45 : 1.7 + Math.random() * 0.7;
      }
      starTimer -= dt;
      if (starTimer <= 0) {
        spawnFruit("star");
        starTimer = isRush ? 6.5 : 15.0;
      }

      if (feedbackTimer > 0) {
        feedbackTimer -= dt;
        if (feedbackTimer <= 0) feedbackText = null;
      }

      // Update ground fruits (falling + bouncing)
      for (let i = fruits.length - 1; i >= 0; i--) {
        const f = fruits[i];
        f.age += dt;
        if (f.lockTimer > 0) f.lockTimer -= dt;
        if (!f.landed) {
          f.vy -= 14.5 * dt;
          f.x += f.vx * dt;
          f.y += f.vy * dt;
          f.z += f.vz * dt;
          if (f.y <= 0) {
            f.y = 0;
            if (Math.abs(f.vy) > 2.6) {
              f.vy = -f.vy * 0.34;
              f.vx *= 0.55;
              f.vz *= 0.55;
            } else {
              f.vy = 0;
              f.vx = 0;
              f.vz = 0;
              f.landed = true;
            }
          }
          // Keep bounced fruit inside fence
          const rad = Math.hypot(f.x, f.z);
          if (rad > ARENA_RADIUS - 0.5) {
            const s = (ARENA_RADIUS - 0.5) / rad;
            f.x *= s;
            f.z *= s;
          }
        }
        f.mesh.position.set(f.x, f.y + (f.kind === "star" && f.landed ? 0.14 + Math.sin(elapsed * 4 + f.id) * 0.08 : 0), f.z);
        if (f.kind === "star") {
          f.mesh.rotation.y += dt * 2.2;
        }
      }

      // Update arcing flying fruits into baskets
      for (let i = flying.length - 1; i >= 0; i--) {
        const ff = flying[i];
        ff.t += dt;
        const p = Math.min(1, ff.t / ff.dur);
        const lx = THREE.MathUtils.lerp(ff.startX, ff.targetX, p);
        const lz = THREE.MathUtils.lerp(ff.startZ, ff.targetZ, p);
        const ly = THREE.MathUtils.lerp(ff.startY, ff.targetY, p) + Math.sin(p * Math.PI) * 2.4;
        ff.mesh.position.set(lx, ly, lz);
        ff.mesh.rotation.x += dt * 8;
        ff.mesh.rotation.z += dt * 6;
        if (p >= 1) {
          scene.remove(ff.mesh);
          flying.splice(i, 1);
          const owner = harvesters.get(ff.ownerId);
          if (owner && ff.scored) {
            const pts = FRUIT_DEFS[ff.kind].points;
            owner.score += pts;
            updateBasketVisual(owner, ff.kind);
            soundFx.playScore(pts);
            spawnBurst(ff.targetX, 0.95, ff.targetZ, FRUIT_DEFS[ff.kind].color, pts >= 60 ? 14 : 9);
            if (pts >= 60) {
              setFeedback(`${owner.player.nickname} setor Bintang Emas! +${pts}`, 1.8);
            }
          }
        }
      }

      // Update harvesters
      const all = [...harvesters.values()];
      for (const h of all) {
        if (h.dashCooldown > 0) h.dashCooldown -= dt;
        if (h.stunTimer > 0) h.stunTimer -= dt;
        if (h.invulnTimer > 0) h.invulnTimer -= dt;
        if (h.squashTimer > 0) h.squashTimer -= dt;
        h.idlePhase += dt * 2.6;
        h.hintSprite.visible = false;

        // Blink
        h.blinkTimer -= dt;
        const eyeY = h.blinkTimer <= 0.11 ? 0.18 : 1.0;
        if (h.blinkTimer <= 0) h.blinkTimer = 2.4 + Math.random() * 2.5;
        h.rig.leftEye.scale.y = eyeY;
        h.rig.rightEye.scale.y = eyeY;

        // Basket ring pulses when owner carries fruit
        h.basket.targetRing.visible = h.carrying.length > 0;
        if (h.carrying.length > 0) {
          const ps = 1.0 + Math.sin(elapsed * 7) * 0.08;
          h.basket.targetRing.scale.set(ps, ps, 1);
        }
        h.basket.flagMesh.rotation.y = Math.sin(elapsed * 3.5 + h.basketX) * 0.18;

        if (!h.connected) continue;

        if (h.isBot && h.stunTimer <= 0) {
          updateBotAI(h, dt);
        }

        const speedScale = h.carrying.includes("melon") ? 0.88 : 1.0;
        let mx = h.vx * PLAYER_SPEED * speedScale + h.knockVx;
        let mz = h.vz * PLAYER_SPEED * speedScale + h.knockVz;
        if (h.stunTimer > 0) {
          mx = h.knockVx;
          mz = h.knockVz;
        } else if (h.dashTimer > 0) {
          h.dashTimer -= dt;
          mx = h.dashDirX * DASH_SPEED;
          mz = h.dashDirZ * DASH_SPEED;
        }

        h.knockVx *= Math.pow(0.06, dt);
        h.knockVz *= Math.pow(0.06, dt);

        h.x += mx * dt;
        h.z += mz * dt;

        // Keep inside circular orchard fence
        const distCenter = Math.hypot(h.x, h.z);
        if (distCenter > ARENA_RADIUS - PLAYER_RADIUS) {
          const s = (ARENA_RADIUS - PLAYER_RADIUS) / distCenter;
          h.x *= s;
          h.z *= s;
        }

        const moving = Math.hypot(mx, mz) > 0.25;
        if (moving) h.walkPhase += dt * 15;
        const bobY = moving ? Math.abs(Math.sin(h.walkPhase)) * 0.10 : Math.sin(h.idlePhase) * 0.015;
        const swing = moving ? Math.sin(h.walkPhase) * 0.12 : 0;
        h.rig.leftFoot.position.z = 0.02 + swing;
        h.rig.rightFoot.position.z = 0.02 - swing;
        h.rig.leftHand.position.set(-0.39, h.carrying.length > 0 ? 0.72 : 0.52, h.carrying.length > 0 ? 0.12 : 0.22 - swing * 0.5);
        h.rig.rightHand.position.set(0.39, h.carrying.length > 0 ? 0.72 : 0.52, h.carrying.length > 0 ? 0.12 : 0.22 + swing * 0.5);

        const targetAngle = Math.atan2(h.facingX, h.facingZ);
        let diff = targetAngle - h.facingAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        h.facingAngle += diff * Math.min(1, dt * 10.5);

        const sq = h.squashTimer > 0 ? 1.15 : 1.0;
        h.rig.root.position.set(h.x, 0, h.z);
        h.rig.bodyGroup.position.y = bobY;
        h.rig.bodyGroup.rotation.y = h.facingAngle;
        h.rig.bodyGroup.scale.set(sq, h.squashTimer > 0 ? 0.86 : 1.0, sq);

        // Show subtle contextual hint ONLY for human players!
        if (!h.isBot) {
          const distBasket = Math.hypot(h.x - h.basketX, h.z - h.basketZ);
          if (h.carrying.length > 0 && distBasket <= THROW_AUTO_AIM_RANGE) {
            applyHint(h, "Setor!", "A", "#28996B");
          } else if (h.carrying.length < MAX_CARRY) {
            const near = fruits.find((f) => f.landed && f.lockTimer <= 0 && Math.hypot(f.x - h.x, f.z - h.z) < PICKUP_RANGE);
            if (near) {
              applyHint(h, FRUIT_DEFS[near.kind].label, "A", "#3558d9");
            }
          }
        }
      }

      // Harvester-vs-harvester push + Dash Bump steal!
      for (let i = 0; i < all.length; i++) {
        for (let j = i + 1; j < all.length; j++) {
          const a = all[i];
          const b = all[j];
          const dx = b.x - a.x;
          const dz = b.z - a.z;
          const d = Math.hypot(dx, dz) || 0.001;
          const minD = PLAYER_RADIUS * 2;
          if (d < minD) {
            const nx = dx / d;
            const nz = dz / d;
            const push = (minD - d) * 0.5;
            a.x -= nx * push;
            a.z -= nz * push;
            b.x += nx * push;
            b.z += nz * push;

            const tryBump = (attacker: HarvesterEntity, victim: HarvesterEntity, dirX: number, dirZ: number) => {
              if (attacker.dashTimer <= 0 || victim.invulnTimer > 0) return;
              victim.knockVx = dirX * 9.5;
              victim.knockVz = dirZ * 9.5;
              victim.stunTimer = STUN_DURATION;
              victim.invulnTimer = INVULN_DURATION;
              victim.squashTimer = 0.2;
              attacker.dashTimer = 0;
              soundFx.playBump();
              shakeTimer = 0.16;
              spawnBurst((attacker.x + victim.x) / 2, 0.7, (attacker.z + victim.z) / 2, 0xffe46b, 10);
              if (victim.carrying.length > 0) {
                const dropped = victim.carrying.pop()!;
                refreshStack(victim);
                spawnFruit(dropped, {
                  x: victim.x,
                  y: 1.55,
                  z: victim.z,
                  vx: -dirX * 3.0 + (Math.random() - 0.5) * 1.5,
                  vy: 4.5,
                  vz: -dirZ * 3.0 + (Math.random() - 0.5) * 1.5,
                  lock: 0.3,
                });
                setFeedback(`${attacker.player.nickname} menyenggol ${victim.player.nickname}!`, 1.2);
              }
            };
            tryBump(a, b, nx, nz);
            tryBump(b, a, -nx, -nz);
          }
        }
      }

      // Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          scene.remove(p.mesh);
          (p.mesh.material as THREE.Material).dispose();
          particles.splice(i, 1);
          continue;
        }
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.vy -= 6.5 * dt;
        (p.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, p.life / p.maxLife);
      }

      if (shakeTimer > 0) {
        shakeTimer -= dt;
        camera.position.x = 0.2 + (Math.random() - 0.5) * 0.22;
      } else {
        camera.position.x = 0.2;
      }

      hudEmitTimer -= dt;
      if (hudEmitTimer <= 0) {
        hudEmitTimer = 0.14;
        emitHUD();
      }
    }

    renderer.render(scene, camera);
  };
  rafId = requestAnimationFrame(loop);

  return {
    handleInput: (playerId, event) => {
      if (finished || isPaused) return;
      const h = harvesters.get(playerId);
      if (!h || !h.connected || h.isBot) return;
      if (event.type === "joystick") {
        h.vx = event.payload.x;
        h.vz = event.payload.y;
        const mag = Math.hypot(h.vx, h.vz);
        if (mag > 0.15) {
          h.facingX = h.vx / mag;
          h.facingZ = h.vz / mag;
        }
      } else if (event.type === "button" && event.payload.pressed) {
        if (event.payload.buttonId === "action_a") handleActionA(h);
        else if (event.payload.buttonId === "action_b") handleActionB(h);
      }
    },
    handlePlayerDisconnected: (playerId) => {
      const h = harvesters.get(playerId);
      if (!h) return;
      h.connected = false;
      h.vx = 0;
      h.vz = 0;
      h.rig.root.remove(h.rig.nameSprite);
      h.rig.nameSprite = makePlayerBadge(`${h.player.nickname} (putus)`, h.rig.badgeHex);
      h.rig.nameSprite.position.set(0, 2.02, 0);
      h.rig.root.add(h.rig.nameSprite);
      while (h.carrying.length > 0) {
        const dropped = h.carrying.pop()!;
        spawnFruit(dropped, { x: h.x, y: 1.4, z: h.z, vx: (Math.random() - 0.5) * 2.5, vy: 3.4, vz: (Math.random() - 0.5) * 2.5 });
      }
      refreshStack(h);
    },
    handlePlayerReconnected: (playerId) => {
      const h = harvesters.get(playerId);
      if (!h) return;
      h.connected = true;
      h.rig.root.remove(h.rig.nameSprite);
      h.rig.nameSprite = makePlayerBadge(h.player.nickname, h.rig.badgeHex);
      h.rig.nameSprite.position.set(0, 2.02, 0);
      h.rig.root.add(h.rig.nameSprite);
    },
    setMuted: (m) => soundFx.setMuted(m),
    pause: () => { isPaused = true; },
    resume: () => { isPaused = false; },
    destroy: () => {
      destroyed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      hintTexCache.forEach((t) => t.dispose());
      hintTexCache.clear();
      envRT.dispose();
      pmrem.dispose();
      textures.dispose();
      renderer.dispose();
    },
  };
}

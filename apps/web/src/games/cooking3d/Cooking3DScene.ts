import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { ForwardedInput, PublicPlayer } from "@party/shared";
import type { ActiveOrderHUD, GameHostCallbacks, GameInstance } from "../types";
import {
  buildLevelGrid,
  BURN_DURATION_SEC,
  CHEF_SPAWNS,
  CHOP_DURATION_SEC,
  COOK_DURATION_SEC,
  EXPIRED_PENALTY_POINTS,
  FAST_BONUS_POINTS,
  GRID_COLS,
  GRID_ROWS,
  MAX_ACTIVE_ORDERS,
  ROUND_DURATION_SEC,
  type StationKind,
} from "../cooking/level";
import {
  canAddToPlate,
  getBurntResult,
  getChoppedResult,
  getCookedResult,
  getItemLabel,
  isBurntItem,
  isChoppableRaw,
  isCookableRaw,
  isCookedItem,
  plateMatchesRecipe,
  RECIPES,
  type HeldObject,
  type RecipeDef,
} from "../cooking/recipes";
import { CookingSound } from "../cooking/sound";
import { buildKitchenDiorama } from "./environment";
import {
  CHEF_PALETTES_3D,
  createChefMesh,
  createHeldObjectMesh,
  createStationMesh,
  makeHintTexture,
  makeNameSprite,
  type ChefRig,
} from "./models";
import { createKitchenTextures } from "./textures";

interface ChefEntity3D {
  player: PublicPlayer;
  x: number;
  z: number;
  vx: number;
  vz: number;
  facingX: number;
  facingZ: number;
  facingAngle: number;
  holdingA: boolean;
  dashTimer: number;
  dashCooldown: number;
  dashDirX: number;
  dashDirZ: number;
  walkPhase: number;
  idlePhase: number;
  blinkTimer: number;
  squashTimer: number;
  connected: boolean;
  held: HeldObject | null;
  rig: ChefRig;
}

interface StationState3D {
  col: number;
  row: number;
  kind: StationKind;
  placed: HeldObject | null;
  chopProgress: number;
  cookTime: number;
  highlightMesh: THREE.Mesh;
  hintSprite: THREE.Sprite;
  hintKey: string;
  itemAnchor: THREE.Group;
  burnerGlow?: THREE.Mesh;
  panGroup?: THREE.Group;
  knifeGroup?: THREE.Group;
  barBg?: THREE.Mesh;
  barFill?: THREE.Mesh;
  steamTimer: number;
  activeChop: boolean;
}

interface Particle3D {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  grow: number;
}

interface ActiveOrder3D {
  uid: string;
  recipe: RecipeDef;
  remainingSec: number;
}

const CHEF_SPEED = 3.6;
const DASH_SPEED = 8.2;
const DASH_DURATION = 0.16;
const DASH_COOLDOWN = 1.1;
const CHEF_RADIUS = 0.32;

const OFFSET_X = -GRID_COLS / 2 + 0.5;
const OFFSET_Z = -GRID_ROWS / 2 + 0.5;

export function mountCooking3DGame(
  container: HTMLElement,
  participants: PublicPlayer[],
  muted: boolean,
  cb: GameHostCallbacks
): GameInstance {
  const soundFx = new CookingSound();
  soundFx.setMuted(muted);

  const width = Math.max(320, container.clientWidth);
  const height = Math.max(200, container.clientHeight);

  // Renderer with soft PCF shadows, ACES filmic tone mapping & PMREM reflections
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  const textures = createKitchenTextures();

  const scene = new THREE.Scene();
  scene.background = textures.skyBackdrop;
  scene.fog = new THREE.Fog(0x284361, 25, 44);

  // Subtle PBR specular reflections for brass, steel, ceramic & egg yolks
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.36;

  // Sculptural 3/4 cinema camera framing the spacious 14x8 kitchen cleanly below ticket rail
  const camera = new THREE.PerspectiveCamera(39, width / height, 0.1, 75);
  const fitCamera = (w: number, h: number) => {
    const aspect = w / Math.max(1, h);
    camera.aspect = aspect;
    const baseDist = aspect < 1.55 ? 20.0 * (1.55 / aspect) : 18.8;
    camera.position.set(0.35, baseDist * 0.64, baseDist * 0.80);
    camera.lookAt(0, 1.38, -0.18);
    camera.updateProjectionMatrix();
  };
  fitCamera(width, height);

  // Sculptural warm-key / cool-fill lighting for true 3D volume (never flat!)
  const hemi = new THREE.HemisphereLight(0xfff0d4, 0x3b261d, 0.44);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffca7a, 2.25);
  sun.position.set(11.5, 9.2, 5.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 36;
  sun.shadow.camera.left = -11.5;
  sun.shadow.camera.right = 11.5;
  sun.shadow.camera.top = 8.8;
  sun.shadow.camera.bottom = -8.8;
  sun.shadow.bias = -0.0002;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);

  const rimFill = new THREE.DirectionalLight(0x6fa8ff, 0.76);
  rimFill.position.set(-10.0, 5.5, -4.5);
  scene.add(rimFill);

  // Cozy warm pools under range hood & serve pass-through
  const hoodLight = new THREE.PointLight(0xffb44c, 2.2, 6.8, 1.4);
  hoodLight.position.set(-4.5, 2.02, -3.35);
  scene.add(hoodLight);

  const serveLight = new THREE.PointLight(0xffcf6e, 2.0, 6.2, 1.4);
  serveLight.position.set(5.0, 2.30, -3.05);
  scene.add(serveLight);

  // Cutaway miniature café diorama (walls, window, hood, shelves, lamps, plants, dust)
  const diorama = buildKitchenDiorama(textures);
  scene.add(diorama.group);

  // Build textured 12x7 ceramic kitchen floor & stations
  const grid = buildLevelGrid();
  const stations = new Map<string, StationState3D>();
  const tileMatA = new THREE.MeshStandardMaterial({
    map: textures.floorLight,
    bumpMap: textures.floorBump,
    bumpScale: 0.018,
    roughness: 0.62,
  });
  const tileMatB = new THREE.MeshStandardMaterial({
    map: textures.floorDark,
    bumpMap: textures.floorBump,
    bumpScale: 0.018,
    roughness: 0.64,
  });
  const tileGeo = new THREE.BoxGeometry(1.0, 0.08, 1.0);

  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const wx = c + OFFSET_X;
      const wz = r + OFFSET_Z;
      const floorTile = new THREE.Mesh(tileGeo, (r + c) % 2 === 0 ? tileMatA : tileMatB);
      floorTile.position.set(wx, -0.04, wz);
      floorTile.receiveShadow = true;
      scene.add(floorTile);

      const kind = grid[r][c];
      if (kind === "floor") continue;

      const isIsland = (r === 3 || r === 4) && c >= 4 && c <= 9;
      const built = createStationMesh(kind, textures, isIsland);
      built.group.position.set(wx, 0, wz);
      scene.add(built.group);

      stations.set(`${c},${r}`, {
        col: c,
        row: r,
        kind,
        placed: null,
        chopProgress: 0,
        cookTime: 0,
        highlightMesh: built.highlightMesh,
        hintSprite: built.hintSprite,
        hintKey: "",
        itemAnchor: built.itemAnchor,
        burnerGlow: built.burnerGlow,
        panGroup: built.panGroup,
        knifeGroup: built.knifeGroup,
        barBg: built.barBg,
        barFill: built.barFill,
        steamTimer: 0,
        activeChop: false,
      });
    }
  }

  // Spawn Chefs
  const chefs = new Map<string, ChefEntity3D>();
  participants.slice(0, 4).forEach((p, idx) => {
    const sp = CHEF_SPAWNS[idx];
    const rig = createChefMesh(CHEF_PALETTES_3D[idx % CHEF_PALETTES_3D.length], p.nickname, textures);
    rig.root.position.set(sp.col + OFFSET_X, 0, sp.row + OFFSET_Z);
    scene.add(rig.root);

    chefs.set(p.id, {
      player: p,
      x: sp.col + 0.5,
      z: sp.row + 0.5,
      vx: 0,
      vz: 0,
      facingX: 0,
      facingZ: 1,
      facingAngle: 0,
      holdingA: false,
      dashTimer: 0,
      dashCooldown: 0,
      dashDirX: 0,
      dashDirZ: 1,
      walkPhase: idx * 1.3,
      idlePhase: idx * 1.7,
      blinkTimer: 1.8 + idx * 0.9,
      squashTimer: 0,
      connected: p.connected,
      held: null,
      rig,
    });
  });

  // Game state
  const orders: ActiveOrder3D[] = [];
  let orderSeq = 1;
  let orderSpawnTimer = 2.0;
  let timeRemaining = ROUND_DURATION_SEC;
  let score = 0;
  let ordersServed = 0;
  let feedbackText: string | null = null;
  let feedbackTimer = 0;
  let hudEmitTimer = 0;
  let isPaused = false;
  let finished = false;
  let destroyed = false;
  let chopSoundTimer = 0;
  let shakeTimer = 0;
  let elapsed = 0;

  const particles: Particle3D[] = [];
  const pGeo = new THREE.SphereGeometry(0.08, 8, 6);

  const spawnBurst = (wx: number, wy: number, wz: number, color: number, count = 8, grow = 0.0) => {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(
        pGeo,
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92 })
      );
      m.position.set(wx, wy, wz);
      scene.add(m);
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 1.1 + Math.random() * 1.4;
      particles.push({
        mesh: m,
        vx: Math.cos(ang) * spd,
        vy: 1.6 + Math.random() * 1.4,
        vz: Math.sin(ang) * spd,
        life: 0.45 + Math.random() * 0.15,
        maxLife: 0.55,
        grow,
      });
    }
  };

  const spawnSteam = (wx: number, wz: number, dark = false) => {
    const m = new THREE.Mesh(
      pGeo,
      new THREE.MeshBasicMaterial({
        color: dark ? 0x524844 : 0xffffff,
        transparent: true,
        opacity: dark ? 0.65 : 0.52,
      })
    );
    m.position.set(wx + (Math.random() - 0.5) * 0.22, 1.18, wz + (Math.random() - 0.5) * 0.22);
    scene.add(m);
    particles.push({
      mesh: m,
      vx: (Math.random() - 0.5) * 0.22,
      vy: 1.1,
      vz: (Math.random() - 0.5) * 0.22,
      life: 0.9,
      maxLife: 0.9,
      grow: 1.45,
    });
  };

  const spawnOrder = (forced?: RecipeDef) => {
    if (orders.length >= MAX_ACTIVE_ORDERS) return;
    const recipe = forced ?? RECIPES[Math.floor(Math.random() * RECIPES.length)];
    orders.push({ uid: `ord-${orderSeq++}`, recipe, remainingSec: recipe.durationSec });
  };
  spawnOrder(RECIPES[1]);
  spawnOrder(RECIPES[7]);
  spawnOrder(RECIPES[8]);

  const setFeedback = (text: string) => {
    feedbackText = text;
    feedbackTimer = 1.6;
  };

  const refreshAnchor = (anchor: THREE.Group, obj: HeldObject | null) => {
    while (anchor.children.length > 0) {
      anchor.remove(anchor.children[0]);
    }
    if (obj) {
      anchor.add(createHeldObjectMesh(obj));
    }
  };

  const refreshStation = (st: StationState3D) => {
    refreshAnchor(st.itemAnchor, st.placed);

    if (st.burnerGlow) {
      const m = st.burnerGlow.material as THREE.MeshStandardMaterial;
      if (st.placed?.kind === "item" && isCookableRaw(st.placed.item)) {
        m.emissiveIntensity = 1.6;
        m.color.setHex(0xff9f5c);
      } else if (st.placed?.kind === "item" && isCookedItem(st.placed.item)) {
        m.emissiveIntensity = 2.1;
        m.color.setHex(0xff6b35);
      } else if (st.placed?.kind === "item" && isBurntItem(st.placed.item)) {
        m.emissiveIntensity = 0.8;
        m.color.setHex(0x8c3024);
      } else {
        m.emissiveIntensity = 0;
        m.color.setHex(0x452f29);
      }
    }

    if (!st.barBg || !st.barFill) return;
    const fillMat = st.barFill.material as THREE.MeshBasicMaterial;
    if (st.kind === "board" && st.placed?.kind === "item" && isChoppableRaw(st.placed.item) && st.chopProgress > 0) {
      const pct = Math.min(1, st.chopProgress / CHOP_DURATION_SEC);
      st.barBg.visible = true;
      st.barFill.visible = true;
      st.barFill.scale.x = Math.max(0.04, pct);
      st.barFill.position.x = -0.38 * (1 - pct);
      fillMat.color.setHex(0x4f67d6);
      return;
    }
    if (st.kind === "stove" && st.placed?.kind === "item" && isCookableRaw(st.placed.item)) {
      const pct = Math.min(1, st.cookTime / COOK_DURATION_SEC);
      st.barBg.visible = true;
      st.barFill.visible = true;
      st.barFill.scale.x = Math.max(0.04, pct);
      st.barFill.position.x = -0.38 * (1 - pct);
      fillMat.color.setHex(0xe6a638);
      return;
    }
    if (st.kind === "stove" && st.placed?.kind === "item" && isCookedItem(st.placed.item)) {
      const warnPct = Math.max(0, 1 - (st.cookTime - COOK_DURATION_SEC) / (BURN_DURATION_SEC - COOK_DURATION_SEC));
      st.barBg.visible = true;
      st.barFill.visible = true;
      st.barFill.scale.x = Math.max(0.04, warnPct);
      st.barFill.position.x = -0.38 * (1 - warnPct);
      fillMat.color.setHex(warnPct < 0.35 ? 0xd94b4b : 0x3ea182);
      return;
    }
    st.barBg.visible = false;
    st.barFill.visible = false;
  };

  // Directional forward-cone targeting so players ALWAYS select the counter their arrow points at!
  const findTargetCell = (chef: ChefEntity3D): { col: number; row: number } | null => {
    const baseC = Math.floor(chef.x);
    const baseR = Math.floor(chef.z);
    let best: { col: number; row: number } | null = null;
    let bestScore = -Infinity;

    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dc === 0 && dr === 0) continue;
        const c = baseC + dc;
        const r = baseR + dr;
        if (c < 0 || c >= GRID_COLS || r < 0 || r >= GRID_ROWS) continue;
        if (grid[r][c] === "floor") continue;

        const cx = c + 0.5;
        const cz = r + 0.5;
        const dx = cx - chef.x;
        const dz = cz - chef.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 1.24) continue;

        const dirX = dx / (dist || 1);
        const dirZ = dz / (dist || 1);
        const dot = dirX * chef.facingX + dirZ * chef.facingZ;
        if (dot < -0.15 && dist > 0.88) continue;

        const score = dot * 1.45 - dist * 0.55;
        if (score > bestScore) {
          bestScore = score;
          best = { col: c, row: r };
        }
      }
    }
    return best;
  };

  const hintTexCache = new Map<string, THREE.CanvasTexture>();

  const labelForHeld = (obj: HeldObject): string => {
    if (obj.kind === "plate") return obj.contents.length > 0 ? "Hidangan" : "Piring";
    return getItemLabel(obj.item);
  };

  const getStationHint = (st: StationState3D, chef: ChefEntity3D): { text: string; keyA: boolean } | null => {
    if (st.kind === "crate_bread") return !chef.held ? { text: "Roti Tawar", keyA: true } : null;
    if (st.kind === "crate_bun") return !chef.held ? { text: "Burger Bun", keyA: true } : null;
    if (st.kind === "crate_croissant") return !chef.held ? { text: "Croissant", keyA: true } : null;
    if (st.kind === "crate_lettuce") return !chef.held ? { text: "Selada", keyA: true } : null;
    if (st.kind === "crate_onion") return !chef.held ? { text: "Bawang", keyA: true } : null;
    if (st.kind === "crate_tomato") return !chef.held ? { text: "Tomat", keyA: true } : null;
    if (st.kind === "crate_cheese") return !chef.held ? { text: "Keju", keyA: true } : null;
    if (st.kind === "crate_egg") return !chef.held ? { text: "Telur", keyA: true } : null;
    if (st.kind === "crate_patty") return !chef.held ? { text: "Patty", keyA: true } : null;
    if (st.kind === "crate_mushroom") return !chef.held ? { text: "Jamur", keyA: true } : null;
    if (st.kind === "plates") return !chef.held ? { text: "Piring", keyA: true } : null;
    if (st.kind === "trash") return chef.held ? { text: "Buang", keyA: true } : { text: "Sampah", keyA: false };
    if (st.kind === "serve") {
      return chef.held?.kind === "plate"
        ? { text: "Antar!", keyA: true }
        : { text: "Meja Saji", keyA: false };
    }
    if (st.kind === "stove") {
      if (!st.placed) {
        return chef.held?.kind === "item" && isCookableRaw(chef.held.item)
          ? { text: `Masak ${getItemLabel(chef.held.item)}`, keyA: true }
          : { text: "Kompor", keyA: false };
      }
      if (st.placed.kind === "item" && isCookableRaw(st.placed.item)) {
        return { text: "Memasak...", keyA: false };
      }
      if (st.placed.kind === "item" && isCookedItem(st.placed.item)) {
        if (!chef.held) return { text: `Ambil ${getItemLabel(st.placed.item)}`, keyA: true };
        if (chef.held.kind === "plate" && tryCombine(chef.held, st.placed)) {
          return { text: `Rakit`, keyA: true };
        }
        return { text: getItemLabel(st.placed.item), keyA: false };
      }
      if (st.placed.kind === "item" && isBurntItem(st.placed.item)) {
        return !chef.held ? { text: "Buang Gosong!", keyA: true } : { text: "Gosong!", keyA: false };
      }
      return null;
    }
    if (st.kind === "board") {
      if (!st.placed) {
        return chef.held ? { text: "Taruh", keyA: true } : { text: "Talenan", keyA: false };
      }
      if (st.placed.kind === "item" && isChoppableRaw(st.placed.item)) {
        return { text: `Potong ${getItemLabel(st.placed.item)}`, keyA: true };
      }
      if (!chef.held) return { text: labelForHeld(st.placed), keyA: true };
      if (tryCombine(chef.held, st.placed)) return { text: "Rakit", keyA: true };
      return null;
    }
    if (!st.placed) return chef.held ? { text: "Taruh", keyA: true } : null;
    if (!chef.held) return { text: labelForHeld(st.placed), keyA: true };
    if (tryCombine(chef.held, st.placed)) return { text: "Rakit", keyA: true };
    return null;
  };

  const applyStationHint = (st: StationState3D, hint: { text: string; keyA: boolean }) => {
    const key = `${hint.keyA ? "1" : "0"}:${hint.text}`;
    if (st.hintKey !== key) {
      let tex = hintTexCache.get(key);
      if (!tex) {
        tex = makeHintTexture(hint.text, hint.keyA);
        hintTexCache.set(key, tex);
      }
      const mat = st.hintSprite.material as THREE.SpriteMaterial;
      mat.map = tex;
      mat.needsUpdate = true;
      st.hintKey = key;
    }
    const baseY = st.barBg?.visible ? 2.24 : 1.76;
    st.hintSprite.position.y = baseY + Math.sin(elapsed * 4.5) * 0.025;
    st.hintSprite.visible = true;
  };

  const tryCombine = (held: HeldObject, placed: HeldObject): HeldObject | null => {
    if (held.kind === "plate" && placed.kind === "item" && canAddToPlate(held.contents, placed.item)) {
      return { kind: "plate", contents: [...held.contents, placed.item] };
    }
    if (held.kind === "item" && placed.kind === "plate" && canAddToPlate(placed.contents, held.item)) {
      return { kind: "plate", contents: [...placed.contents, held.item] };
    }
    return null;
  };

  const handlePressA = (chef: ChefEntity3D) => {
    const cell = findTargetCell(chef);
    if (!cell) return;
    const st = stations.get(`${cell.col},${cell.row}`);
    if (!st) return;

    chef.squashTimer = 0.14;
    const wx = st.col + OFFSET_X;
    const wz = st.row + OFFSET_Z;

    if (!chef.held) {
      if (st.kind === "crate_bread") { chef.held = { kind: "item", item: "bread" }; soundFx.playPick(); refreshAnchor(chef.rig.holdAnchor, chef.held); return; }
      if (st.kind === "crate_bun") { chef.held = { kind: "item", item: "bun" }; soundFx.playPick(); refreshAnchor(chef.rig.holdAnchor, chef.held); return; }
      if (st.kind === "crate_croissant") { chef.held = { kind: "item", item: "croissant" }; soundFx.playPick(); refreshAnchor(chef.rig.holdAnchor, chef.held); return; }
      if (st.kind === "crate_lettuce") { chef.held = { kind: "item", item: "lettuce_raw" }; soundFx.playPick(); refreshAnchor(chef.rig.holdAnchor, chef.held); return; }
      if (st.kind === "crate_onion") { chef.held = { kind: "item", item: "onion_raw" }; soundFx.playPick(); refreshAnchor(chef.rig.holdAnchor, chef.held); return; }
      if (st.kind === "crate_tomato") { chef.held = { kind: "item", item: "tomato_raw" }; soundFx.playPick(); refreshAnchor(chef.rig.holdAnchor, chef.held); return; }
      if (st.kind === "crate_cheese") { chef.held = { kind: "item", item: "cheese_raw" }; soundFx.playPick(); refreshAnchor(chef.rig.holdAnchor, chef.held); return; }
      if (st.kind === "crate_egg") { chef.held = { kind: "item", item: "egg_raw" }; soundFx.playPick(); refreshAnchor(chef.rig.holdAnchor, chef.held); return; }
      if (st.kind === "crate_patty") { chef.held = { kind: "item", item: "patty_raw" }; soundFx.playPick(); refreshAnchor(chef.rig.holdAnchor, chef.held); return; }
      if (st.kind === "crate_mushroom") { chef.held = { kind: "item", item: "mushroom_raw" }; soundFx.playPick(); refreshAnchor(chef.rig.holdAnchor, chef.held); return; }
      if (st.kind === "plates") { chef.held = { kind: "plate", contents: [] }; soundFx.playPick(); refreshAnchor(chef.rig.holdAnchor, chef.held); return; }
    }

    if (st.kind === "trash" && chef.held) {
      chef.held = null;
      soundFx.playDrop();
      refreshAnchor(chef.rig.holdAnchor, null);
      spawnBurst(wx, 1.0, wz, 0x8c899f, 6);
      return;
    }

    if (st.kind === "serve" && chef.held?.kind === "plate") {
      const idx = orders.findIndex((o) =>
        plateMatchesRecipe(chef.held!.kind === "plate" ? chef.held!.contents : [], o.recipe)
      );
      if (idx >= 0) {
        const ord = orders[idx];
        const fast = ord.remainingSec >= ord.recipe.durationSec * 0.5;
        const gained = ord.recipe.points + (fast ? FAST_BONUS_POINTS : 0);
        score += gained;
        ordersServed++;
        orders.splice(idx, 1);
        chef.held = null;
        refreshAnchor(chef.rig.holdAnchor, null);
        soundFx.playServeOk();
        setFeedback(`${ord.recipe.title} +${gained}${fast ? " (Cepat!)" : ""}`);
        spawnBurst(wx, 1.32, wz, 0xffd166, 12);
        spawnBurst(wx, 1.38, wz, 0x72d49a, 6);
        if (orders.length === 0) spawnOrder();
      } else {
        soundFx.playServeBad();
        setFeedback("Resep belum sesuai pesanan!");
        shakeTimer = 0.2;
      }
      return;
    }

    if (st.kind === "stove") {
      if (!st.placed && chef.held?.kind === "item" && isCookableRaw(chef.held.item)) {
        st.placed = chef.held;
        st.cookTime = 0;
        chef.held = null;
        soundFx.playDrop();
        refreshAnchor(chef.rig.holdAnchor, null);
        refreshStation(st);
        return;
      }
      if (st.placed && !chef.held) {
        chef.held = st.placed;
        st.placed = null;
        st.cookTime = 0;
        soundFx.playPick();
        refreshAnchor(chef.rig.holdAnchor, chef.held);
        refreshStation(st);
        return;
      }
      if (st.placed && chef.held?.kind === "plate") {
        const combined = tryCombine(chef.held, st.placed);
        if (combined) {
          chef.held = combined;
          st.placed = null;
          st.cookTime = 0;
          soundFx.playPick();
          refreshAnchor(chef.rig.holdAnchor, chef.held);
          refreshStation(st);
        }
      }
      return;
    }

    if (st.kind === "counter" || st.kind === "board") {
      if (!st.placed && chef.held) {
        st.placed = chef.held;
        st.chopProgress = 0;
        chef.held = null;
        soundFx.playDrop();
        refreshAnchor(chef.rig.holdAnchor, null);
        refreshStation(st);
        return;
      }
      if (st.placed && !chef.held) {
        if (st.kind === "board" && st.placed.kind === "item" && isChoppableRaw(st.placed.item)) return;
        chef.held = st.placed;
        st.placed = null;
        st.chopProgress = 0;
        soundFx.playPick();
        refreshAnchor(chef.rig.holdAnchor, chef.held);
        refreshStation(st);
        return;
      }
      if (st.placed && chef.held) {
        const combined = tryCombine(chef.held, st.placed);
        if (combined) {
          if (chef.held.kind === "plate") {
            chef.held = combined;
            st.placed = null;
          } else {
            st.placed = combined;
            chef.held = null;
          }
          soundFx.playPick();
          refreshAnchor(chef.rig.holdAnchor, chef.held);
          refreshStation(st);
        }
      }
    }
  };

  const handlePressB = (chef: ChefEntity3D) => {
    if (chef.held) {
      const cell = findTargetCell(chef);
      if (cell) {
        const st = stations.get(`${cell.col},${cell.row}`);
        if (st && (st.kind === "counter" || st.kind === "board") && !st.placed) {
          st.placed = chef.held;
          chef.held = null;
          st.chopProgress = 0;
          soundFx.playDrop();
          refreshAnchor(chef.rig.holdAnchor, null);
          refreshStation(st);
          return;
        }
      }
      return;
    }
    if (chef.dashCooldown <= 0) {
      chef.dashTimer = DASH_DURATION;
      chef.dashCooldown = DASH_COOLDOWN;
      chef.dashDirX = chef.facingX;
      chef.dashDirZ = chef.facingZ;
      chef.squashTimer = 0.16;
      soundFx.playDash();
      spawnBurst(chef.x - GRID_COLS / 2, 0.22, chef.z - GRID_ROWS / 2, 0xfff8ef, 7);
    }
  };

  const isBlocked = (x: number, z: number): boolean => {
    const minC = Math.floor(x - CHEF_RADIUS);
    const maxC = Math.floor(x + CHEF_RADIUS);
    const minR = Math.floor(z - CHEF_RADIUS);
    const maxR = Math.floor(z + CHEF_RADIUS);
    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        if (c < 0 || c >= GRID_COLS || r < 0 || r >= GRID_ROWS) return true;
        if (grid[r][c] !== "floor") return true;
      }
    }
    return false;
  };

  const emitHUD = () => {
    if (!cb.onHudUpdate) return;
    const active: ActiveOrderHUD[] = orders.map((o) => ({
      uid: o.uid,
      recipeId: o.recipe.id,
      title: o.recipe.title,
      ingredients: o.recipe.required,
      points: o.recipe.points,
      remainingSec: Math.max(0, o.remainingSec),
      durationSec: o.recipe.durationSec,
    }));
    cb.onHudUpdate({
      timeRemainingSec: timeRemaining,
      durationSec: ROUND_DURATION_SEC,
      score,
      ordersServed,
      orders: active,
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

  let rafId = 0;
  let lastNow = performance.now();

  const loop = (now: number) => {
    if (destroyed) return;
    rafId = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - lastNow) / 1000);
    lastNow = now;
    elapsed += dt;

    // Gentle living café ambiance (runs even in pause!)
    diorama.pendantLights.forEach((lamp, i) => {
      lamp.rotation.z = Math.sin(elapsed * 1.1 + i * 1.4) * 0.028;
    });
    diorama.bulbMeshes.forEach((b, i) => {
      const m = b.material as THREE.MeshStandardMaterial;
      m.emissiveIntensity = 1.2 + Math.sin(elapsed * 2.2 + i * 0.9) * 0.25;
    });
    diorama.dustPoints.position.y = Math.sin(elapsed * 0.55) * 0.14;
    diorama.dustPoints.rotation.y = elapsed * 0.02;

    if (!isPaused && !finished) {
      timeRemaining = Math.max(0, timeRemaining - dt);
      if (timeRemaining <= 0) {
        finished = true;
        soundFx.playFinish();
        const stars = score >= 750 ? 3 : score >= 450 ? 2 : score >= 200 ? 1 : 0;
        cb.onFinish({
          gameId: "dapur-santai",
          mode: "cooperative",
          score,
          summaryText: `${ordersServed} pesanan diantar (${stars > 0 ? `${stars} bintang` : "pemanasan seru"}).`,
          completedAt: Date.now(),
        });
      }

      orderSpawnTimer -= dt;
      if (orderSpawnTimer <= 0) {
        spawnOrder();
        orderSpawnTimer = 14 + Math.random() * 4;
      }
      for (let i = orders.length - 1; i >= 0; i--) {
        orders[i].remainingSec -= dt;
        if (orders[i].remainingSec <= 0) {
          orders.splice(i, 1);
          score = Math.max(0, score - EXPIRED_PENALTY_POINTS);
          soundFx.playServeBad();
          setFeedback("Pesanan kedaluwarsa (-20)");
          if (orders.length === 0) spawnOrder();
        }
      }
      if (feedbackTimer > 0) {
        feedbackTimer -= dt;
        if (feedbackTimer <= 0) feedbackText = null;
      }

      for (const st of stations.values()) {
        st.highlightMesh.visible = false;
        st.hintSprite.visible = false;
        st.activeChop = false;
      }

      // Update chefs with breathing, blinking, arm carry & walk cycle
      chopSoundTimer -= dt;
      for (const chef of chefs.values()) {
        if (chef.dashCooldown > 0) chef.dashCooldown -= dt;
        if (chef.squashTimer > 0) chef.squashTimer -= dt;
        chef.idlePhase += dt * 2.8;

        // Cute periodic eye blink
        chef.blinkTimer -= dt;
        const blinking = chef.blinkTimer <= 0.11;
        if (chef.blinkTimer <= 0) chef.blinkTimer = 2.6 + Math.random() * 2.4;
        const eyeScaleY = blinking ? 0.18 : 1.0;
        chef.rig.leftEye.scale.y = eyeScaleY;
        chef.rig.rightEye.scale.y = eyeScaleY;

        if (chef.connected) {
          let mx = chef.vx * CHEF_SPEED;
          let mz = chef.vz * CHEF_SPEED;
          if (chef.dashTimer > 0) {
            chef.dashTimer -= dt;
            mx = chef.dashDirX * DASH_SPEED;
            mz = chef.dashDirZ * DASH_SPEED;
          }
          const nx = chef.x + mx * dt;
          const nz = chef.z + mz * dt;
          if (!isBlocked(nx, chef.z)) chef.x = nx;
          if (!isBlocked(chef.x, nz)) chef.z = nz;

          const moving = Math.hypot(mx, mz) > 0.15;
          if (moving) chef.walkPhase += dt * 14.5;
          const bobY = moving
            ? Math.abs(Math.sin(chef.walkPhase)) * 0.085
            : Math.sin(chef.idlePhase) * 0.015;
          const swing = moving ? Math.sin(chef.walkPhase) * 0.115 : 0;
          chef.rig.leftFoot.position.z = 0.02 + swing;
          chef.rig.rightFoot.position.z = 0.02 - swing;

          // Hands reach forward when carrying, gently sway when empty
          const holdZ = chef.held ? 0.42 : 0.22;
          const holdY = chef.held ? 0.56 : 0.50;
          chef.rig.leftHand.position.set(chef.held ? -0.26 : -0.37, holdY, holdZ - swing * 0.45);
          chef.rig.rightHand.position.set(chef.held ? 0.26 : 0.37, holdY, holdZ + swing * 0.45);

          // Subtle cozy head bob tilt while walking
          chef.rig.headGroup.rotation.z = moving ? Math.sin(chef.walkPhase * 0.5) * 0.045 : 0;

          // Smooth shortest-angle rotation
          const targetAngle = Math.atan2(chef.facingX, chef.facingZ);
          let diff = targetAngle - chef.facingAngle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          chef.facingAngle += diff * Math.min(1, dt * 15);

          const sq = (chef.squashTimer > 0 ? 1.13 : 1.0) * 1.26;
          const breathY = (moving ? 1.0 : 1.0 + Math.sin(chef.idlePhase) * 0.018) * 1.26;
          chef.rig.root.position.set(chef.x - GRID_COLS / 2, 0, chef.z - GRID_ROWS / 2);
          chef.rig.bodyGroup.position.y = bobY;
          chef.rig.bodyGroup.rotation.y = chef.facingAngle;
          chef.rig.bodyGroup.scale.set(sq, (chef.squashTimer > 0 ? 0.89 : 1.0) * breathY, sq);

          const cell = findTargetCell(chef);
          if (cell) {
            const st = stations.get(`${cell.col},${cell.row}`);
            if (st) {
              st.highlightMesh.visible = true;
              const pulse = 1.36 + Math.sin(elapsed * 7.2) * 0.05;
              st.highlightMesh.scale.set(pulse, pulse, 1);
              st.highlightMesh.position.y = 1.03 + Math.sin(elapsed * 7.2) * 0.02;

              const hint = getStationHint(st, chef);
              if (hint && (!st.hintSprite.visible || hint.keyA)) {
                applyStationHint(st, hint);
              }

              if (chef.holdingA && st.kind === "board" && st.placed?.kind === "item" && isChoppableRaw(st.placed.item)) {
                st.activeChop = true;
                st.chopProgress += dt;
                chef.rig.rightHand.position.y = 0.54 + Math.abs(Math.sin(elapsed * 22)) * 0.14;
                if (chopSoundTimer <= 0) {
                  soundFx.playChop();
                  chopSoundTimer = 0.28;
                  const burstColor =
                    st.placed.item === "tomato_raw"
                      ? 0xf2524a
                      : st.placed.item === "onion_raw"
                      ? 0xb866a4
                      : st.placed.item === "cheese_raw"
                      ? 0xffd136
                      : 0x78c781;
                  spawnBurst(st.col + OFFSET_X, 1.15, st.row + OFFSET_Z, burstColor, 4);
                }
                if (st.chopProgress >= CHOP_DURATION_SEC) {
                  const res = getChoppedResult(st.placed.item);
                  if (res) st.placed = { kind: "item", item: res };
                  st.chopProgress = 0;
                  soundFx.playReady();
                }
                refreshStation(st);
              }
            }
          }
        }
      }

      // Station animations: stove sizzle/pan jiggle + steam, chopping knife bounce
      for (const st of stations.values()) {
        if (st.knifeGroup) {
          if (st.activeChop) {
            st.knifeGroup.position.set(0.02, 1.20 + Math.abs(Math.sin(elapsed * 22)) * 0.14, 0.06);
            st.knifeGroup.rotation.x = Math.sin(elapsed * 22) * 0.42;
            st.knifeGroup.rotation.y = 0.05;
          } else {
            st.knifeGroup.position.set(0.24, 1.045, 0.05);
            st.knifeGroup.rotation.x = 0;
            st.knifeGroup.rotation.y = 0.22;
          }
        }

        if (st.kind === "stove" && st.placed?.kind === "item" && (isCookableRaw(st.placed.item) || isCookedItem(st.placed.item) || isBurntItem(st.placed.item))) {
          if (st.panGroup) {
            const jiggle = isCookedItem(st.placed.item) ? 0.015 : 0.008;
            st.panGroup.position.x = Math.sin(elapsed * 32) * jiggle;
            st.panGroup.position.z = Math.cos(elapsed * 28) * jiggle;
          }
          if (isCookableRaw(st.placed.item) || isCookedItem(st.placed.item)) {
            st.cookTime += dt;
            st.steamTimer -= dt;
            if (st.steamTimer <= 0) {
              spawnSteam(st.col + OFFSET_X, st.row + OFFSET_Z, false);
              st.steamTimer = isCookedItem(st.placed.item) ? 0.28 : 0.48;
            }
            if (isCookableRaw(st.placed.item) && st.cookTime >= COOK_DURATION_SEC) {
              const cooked = getCookedResult(st.placed.item);
              if (cooked) st.placed = { kind: "item", item: cooked };
              soundFx.playReady();
            } else if (isCookedItem(st.placed.item) && st.cookTime >= BURN_DURATION_SEC) {
              const burnt = getBurntResult(st.placed.item);
              if (burnt) st.placed = { kind: "item", item: burnt };
              soundFx.playServeBad();
            }
            refreshStation(st);
          } else {
            st.steamTimer -= dt;
            if (st.steamTimer <= 0) {
              spawnSteam(st.col + OFFSET_X, st.row + OFFSET_Z, true);
              st.steamTimer = 0.35;
            }
          }
        } else if (st.panGroup) {
          st.panGroup.position.x = 0;
          st.panGroup.position.z = 0;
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
        if (p.grow > 0) {
          p.mesh.scale.addScalar(p.grow * dt);
        } else {
          p.vy -= 5.2 * dt;
        }
        (p.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (p.life / p.maxLife) * 0.85);
      }

      // Subtle camera shake on wrong serve
      if (shakeTimer > 0) {
        shakeTimer -= dt;
        camera.position.x = (Math.random() - 0.5) * 0.18;
      } else {
        camera.position.x = 0;
      }

      hudEmitTimer -= dt;
      if (hudEmitTimer <= 0) {
        hudEmitTimer = 0.12;
        emitHUD();
      }
    }

    renderer.render(scene, camera);
  };
  rafId = requestAnimationFrame(loop);

  return {
    handleInput: (playerId, event) => {
      if (finished || isPaused) return;
      const chef = chefs.get(playerId);
      if (!chef || !chef.connected) return;
      if (event.type === "joystick") {
        chef.vx = event.payload.x;
        chef.vz = event.payload.y;
        const mag = Math.hypot(chef.vx, chef.vz);
        if (mag > 0.15) {
          chef.facingX = chef.vx / mag;
          chef.facingZ = chef.vz / mag;
        }
      } else if (event.type === "button") {
        if (event.payload.buttonId === "action_a") {
          if (event.payload.pressed && !chef.holdingA) handlePressA(chef);
          chef.holdingA = event.payload.pressed;
        } else if (event.payload.buttonId === "action_b" && event.payload.pressed) {
          handlePressB(chef);
        }
      }
    },
    handlePlayerDisconnected: (playerId) => {
      const chef = chefs.get(playerId);
      if (!chef) return;
      chef.connected = false;
      chef.vx = 0;
      chef.vz = 0;
      chef.holdingA = false;
      chef.rig.bodyGroup.scale.setScalar(1.08);
      (chef.rig.playerRing.material as THREE.MeshBasicMaterial).opacity = 0.25;
      chef.rig.root.remove(chef.rig.nameSprite);
      chef.rig.nameSprite = makeNameSprite(`${chef.player.nickname} (putus)`, chef.rig.badgeHex);
      chef.rig.nameSprite.position.set(0, 2.38, 0);
      chef.rig.root.add(chef.rig.nameSprite);

      if (chef.held) {
        const col = Math.floor(chef.x);
        const row = Math.floor(chef.z);
        for (const [cc, rr] of [[col, row - 1], [col, row + 1], [col - 1, row], [col + 1, row]]) {
          const st = stations.get(`${cc},${rr}`);
          if (st && (st.kind === "counter" || st.kind === "board") && !st.placed) {
            st.placed = chef.held;
            chef.held = null;
            refreshStation(st);
            break;
          }
        }
        chef.held = null;
        refreshAnchor(chef.rig.holdAnchor, null);
      }
    },
    handlePlayerReconnected: (playerId) => {
      const chef = chefs.get(playerId);
      if (!chef) return;
      chef.connected = true;
      chef.rig.bodyGroup.scale.setScalar(1.26);
      (chef.rig.playerRing.material as THREE.MeshBasicMaterial).opacity = 0.96;
      chef.rig.root.remove(chef.rig.nameSprite);
      chef.rig.nameSprite = makeNameSprite(chef.player.nickname, chef.rig.badgeHex);
      chef.rig.nameSprite.position.set(0, 2.38, 0);
      chef.rig.root.add(chef.rig.nameSprite);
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

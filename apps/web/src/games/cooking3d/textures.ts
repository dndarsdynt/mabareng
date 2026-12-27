import * as THREE from "three";

export interface KitchenTextures {
  floorLight: THREE.CanvasTexture;
  floorDark: THREE.CanvasTexture;
  floorBump: THREE.CanvasTexture;
  woodOak: THREE.CanvasTexture;
  woodWalnut: THREE.CanvasTexture;
  woodTeal: THREE.CanvasTexture;
  butcherBlock: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  subwayTile: THREE.CanvasTexture;
  subwayBump: THREE.CanvasTexture;
  chalkboard: THREE.CanvasTexture;
  windowSky: THREE.CanvasTexture;
  skyBackdrop: THREE.CanvasTexture;
  awningStripe: THREE.CanvasTexture;
  plinthDeck: THREE.CanvasTexture;
  wovenRug: THREE.CanvasTexture;
  shadowDisc: THREE.CanvasTexture;
  clockFace: THREE.CanvasTexture;
  ticketPaper: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  {
    color = true,
    repeatX = 1,
    repeatY = 1,
  }: { color?: boolean; repeatX?: number; repeatY?: number } = {}
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (color) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createFloorTile(base: string, rim: string, grout: string, speckleA: string, speckleB: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = grout;
  ctx.fillRect(0, 0, 256, 256);

  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, base);
  grad.addColorStop(1, rim);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(10, 10, 236, 236, 20);
  ctx.fill();

  // Tactile bevel highlights
  ctx.strokeStyle = "rgba(255,255,255,0.34)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(16, 16, 224, 224, 15);
  ctx.stroke();

  ctx.strokeStyle = "rgba(92,52,32,0.18)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(12, 12, 232, 232, 18);
  ctx.stroke();

  let seed = base.charCodeAt(1) * 197 + base.charCodeAt(4) * 53;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 200; i++) {
    const x = 18 + rand() * 220;
    const y = 18 + rand() * 220;
    const r = 1.2 + rand() * 2.8;
    ctx.fillStyle = i % 2 === 0 ? speckleA : speckleB;
    ctx.globalAlpha = 0.12 + rand() * 0.14;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  return finalizeTexture(c, { color: true });
}

function createFloorBump(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = "#363636";
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = "#f2f2f2";
  ctx.beginPath();
  ctx.roundRect(10, 10, 236, 236, 20);
  ctx.fill();
  return finalizeTexture(c, { color: false });
}

function createWoodTexture(base: string, grain: string, highlight: string, seam: string, planks = 4): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  const plankH = 256 / planks;
  for (let p = 0; p < planks; p++) {
    const y0 = p * plankH;
    ctx.fillStyle = p % 2 === 0 ? highlight : grain;
    ctx.globalAlpha = 0.16;
    ctx.fillRect(0, y0, 256, plankH);

    ctx.strokeStyle = grain;
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 9; i++) {
      ctx.globalAlpha = 0.16 + (i % 3) * 0.06;
      ctx.beginPath();
      const gy = y0 + (i + 0.5) * (plankH / 9);
      for (let x = 0; x <= 256; x += 14) {
        const wy = gy + Math.sin((x + p * 53 + i * 29) * 0.036) * 2.6;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }

    ctx.globalAlpha = 0.34;
    ctx.fillStyle = seam;
    ctx.fillRect(0, y0, 256, 2.5);
  }
  ctx.globalAlpha = 1;
  return finalizeTexture(c, { color: true });
}

function createButcherBlock(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const strips = [
    "#dea463", "#cf8f4e", "#e6b479", "#c48240",
    "#dba05e", "#cc8c49", "#e4b072", "#c88644",
  ];
  const h = 256 / strips.length;
  strips.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(0, i * h, 256, h);
    const jx = ((i * 89 + 40) % 180) + 30;
    ctx.fillStyle = "rgba(92,50,20,0.28)";
    ctx.fillRect(jx, i * h, 2.5, h);
    ctx.fillRect(0, i * h, 256, 2);
    ctx.fillStyle = "rgba(255,235,205,0.16)";
    ctx.fillRect(0, i * h + 3, 256, 3);
    ctx.fillStyle = "rgba(110,64,26,0.14)";
    ctx.fillRect(0, i * h + h * 0.65, 256, 3);
  });
  return finalizeTexture(c, { color: true });
}

function createWoodBump(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = "#a0a0a0";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 64; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#858585" : "#c4c4c4";
    ctx.globalAlpha = 0.30;
    ctx.fillRect(0, i * 4, 256, 2);
  }
  ctx.globalAlpha = 1;
  return finalizeTexture(c, { color: false });
}

function createSubwayTile(repeatX: number, repeatY: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  // Warm sage-tinted grout
  ctx.fillStyle = "#79a393";
  ctx.fillRect(0, 0, 256, 128);

  const rows = 4;
  const cols = 4;
  const tw = 256 / cols;
  const th = 128 / rows;
  const shades = ["#c8e8d9", "#b7decc", "#d3eee1", "#bfe3d2"];
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : tw / 2;
    for (let col = -1; col <= cols; col++) {
      const x = col * tw + offset + 2.5;
      const y = r * th + 2.5;
      ctx.fillStyle = shades[(Math.abs(r * 3 + col)) % shades.length];
      ctx.beginPath();
      ctx.roundRect(x, y, tw - 5, th - 5, 4);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.48)";
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x + 2, y + 2, tw - 9, th - 9);
    }
  }
  return finalizeTexture(c, { color: true, repeatX, repeatY });
}

function createSubwayBump(repeatX: number, repeatY: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = "#3a3a3a";
  ctx.fillRect(0, 0, 256, 128);
  const rows = 4;
  const cols = 4;
  const tw = 256 / cols;
  const th = 128 / rows;
  ctx.fillStyle = "#e8e8e8";
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : tw / 2;
    for (let col = -1; col <= cols; col++) {
      ctx.beginPath();
      ctx.roundRect(col * tw + offset + 2.5, r * th + 2.5, tw - 5, th - 5, 4);
      ctx.fill();
    }
  }
  return finalizeTexture(c, { color: false, repeatX, repeatY });
}

function createChalkboard(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(768, 384);
  const grad = ctx.createLinearGradient(0, 0, 768, 384);
  grad.addColorStop(0, "#1f342d");
  grad.addColorStop(1, "#162620");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 768, 384);

  // Soft chalk dust glow
  ctx.fillStyle = "rgba(255,244,210,0.06)";
  ctx.beginPath();
  ctx.ellipse(384, 175, 290, 125, -0.05, 0, Math.PI * 2);
  ctx.fill();

  // Double border + corner dots
  ctx.strokeStyle = "#f7dcb0";
  ctx.lineWidth = 5;
  ctx.strokeRect(20, 20, 728, 344);
  ctx.strokeStyle = "rgba(247, 220, 176, 0.45)";
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 32, 704, 320);

  // Coral ribbon banner behind title
  ctx.fillStyle = "#d95b4b";
  ctx.beginPath();
  ctx.roundRect(148, 48, 472, 86, 16);
  ctx.fill();
  ctx.fillStyle = "#fff8e8";
  ctx.font = "800 56px Bricolage Grotesque, Rubik, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("DAPUR SORE", 384, 110);

  // Mini food icons drawn in chalk
  ctx.fillStyle = "#ffd15c";
  ctx.beginPath(); ctx.arc(170, 212, 24, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff8ef";
  ctx.beginPath(); ctx.arc(170, 212, 32, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffb627";
  ctx.beginPath(); ctx.arc(170, 212, 16, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = "#69c97b";
  ctx.beginPath(); ctx.arc(598, 212, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#9ef0ab";
  ctx.beginPath(); ctx.arc(590, 205, 16, 0, Math.PI * 2); ctx.fill();

  // Menu text
  ctx.fillStyle = "#fff5e0";
  ctx.font = "700 40px Rubik, system-ui, sans-serif";
  ctx.fillText("Roti Telur  •  Salad", 384, 224);

  ctx.fillStyle = "#98e6b4";
  ctx.font = "700 32px Rubik, system-ui, sans-serif";
  ctx.fillText("★ Hangat & Barengan ★", 384, 296);

  return finalizeTexture(c, { color: true });
}

function createWindowSky(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 288);
  const grad = ctx.createLinearGradient(0, 0, 0, 288);
  grad.addColorStop(0.0, "#4b8ec2");
  grad.addColorStop(0.45, "#8cc4de");
  grad.addColorStop(0.76, "#f7c288");
  grad.addColorStop(1.0, "#f28e6b");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 288);

  // Warm golden afternoon sun
  const sunGrad = ctx.createRadialGradient(355, 155, 10, 355, 155, 95);
  sunGrad.addColorStop(0, "rgba(255,250,210,1)");
  sunGrad.addColorStop(0.35, "rgba(255,220,130,0.85)");
  sunGrad.addColorStop(1, "rgba(255,190,110,0)");
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, 512, 288);

  // Fluffy pastel clouds
  ctx.fillStyle = "rgba(255, 248, 236, 0.90)";
  const drawCloud = (cx: number, cy: number, s: number) => {
    ctx.beginPath();
    ctx.arc(cx, cy, 24 * s, 0, Math.PI * 2);
    ctx.arc(cx + 22 * s, cy - 8 * s, 20 * s, 0, Math.PI * 2);
    ctx.arc(cx + 46 * s, cy, 22 * s, 0, Math.PI * 2);
    ctx.arc(cx + 22 * s, cy + 6 * s, 20 * s, 0, Math.PI * 2);
    ctx.fill();
  };
  drawCloud(80, 92, 1.0);
  drawCloud(210, 68, 0.72);
  drawCloud(410, 98, 0.85);

  // Distant rolling green café hills & treetops
  ctx.fillStyle = "#3b8a6b";
  ctx.beginPath();
  ctx.moveTo(0, 288);
  ctx.lineTo(0, 226);
  ctx.quadraticCurveTo(130, 178, 260, 222);
  ctx.quadraticCurveTo(395, 258, 512, 208);
  ctx.lineTo(512, 288);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#2b6e55";
  [50, 92, 430, 470].forEach((tx, i) => {
    ctx.beginPath();
    ctx.arc(tx, 226 - (i % 2) * 14, 28, 0, Math.PI * 2);
    ctx.fill();
  });

  return finalizeTexture(c, { color: true });
}

function createAwningStripe(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  const stripes = 8;
  const sw = 256 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#d94f43" : "#fff5e4";
    ctx.fillRect(i * sw, 0, sw, 128);
  }
  // Fabric weave + scalloped bottom shading
  ctx.fillStyle = "rgba(0,0,0,0.06)";
  for (let y = 0; y < 128; y += 6) ctx.fillRect(0, y, 256, 2);
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(1, "rgba(90,26,18,0.22)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);
  return finalizeTexture(c, { color: true });
}

function createSkyBackdrop(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, "#1d3654");
  grad.addColorStop(0.32, "#2f5778");
  grad.addColorStop(0.58, "#6f7d99");
  grad.addColorStop(0.78, "#d9896c");
  grad.addColorStop(1.0, "#f2b879");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 512);
  return finalizeTexture(c, { color: true });
}

function createPlinthDeck(): THREE.CanvasTexture {
  const tex = createWoodTexture("#324c63", "#233647", "#3f5f7a", "#172533", 6);
  tex.repeat.set(3, 2);
  return tex;
}

function createWovenRug(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  // Warm coral woven body
  ctx.fillStyle = "#c9584a";
  ctx.fillRect(0, 0, 512, 256);

  // Cream & gold geometric borders
  ctx.strokeStyle = "#fae6c5";
  ctx.lineWidth = 14;
  ctx.strokeRect(20, 20, 472, 216);
  ctx.strokeStyle = "#f2bc4f";
  ctx.lineWidth = 6;
  ctx.strokeRect(38, 38, 436, 180);

  // Repeating diamond motif
  ctx.fillStyle = "#f5d388";
  for (let x = 92; x <= 420; x += 65) {
    ctx.beginPath();
    ctx.moveTo(x, 128 - 28);
    ctx.lineTo(x + 22, 128);
    ctx.lineTo(x, 128 + 28);
    ctx.lineTo(x - 22, 128);
    ctx.closePath();
    ctx.fill();
  }
  // Tassel edges left/right
  ctx.fillStyle = "#faebd2";
  for (let y = 10; y < 248; y += 16) {
    ctx.fillRect(0, y, 8, 8);
    ctx.fillRect(504, y, 8, 8);
  }
  return finalizeTexture(c, { color: true });
}

function createShadowDisc(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  g.addColorStop(0, "rgba(32,20,12,0.52)");
  g.addColorStop(0.55, "rgba(32,20,12,0.22)");
  g.addColorStop(1, "rgba(32,20,12,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return finalizeTexture(c, { color: true });
}

function createClockFace(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = "#fff8eb";
  ctx.beginPath(); ctx.arc(64, 64, 60, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#324759";
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(64, 64, 54, 0, Math.PI * 2); ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.fillStyle = i % 3 === 0 ? "#d94f43" : "#324759";
    ctx.beginPath();
    ctx.arc(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44, i % 3 === 0 ? 4.5 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // 4:30 "Dapur Sore" hands
  ctx.strokeStyle = "#232f3a";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(64, 64); ctx.lineTo(84, 82); ctx.stroke();
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(64, 64); ctx.lineTo(64, 102); ctx.stroke();
  ctx.fillStyle = "#d94f43";
  ctx.beginPath(); ctx.arc(64, 64, 5, 0, Math.PI * 2); ctx.fill();
  return finalizeTexture(c, { color: true });
}

function createTicketPaper(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64, 96);
  ctx.fillStyle = "#fff8e6";
  ctx.fillRect(0, 0, 64, 96);
  ctx.fillStyle = "#d95b4b";
  ctx.fillRect(0, 0, 64, 16);
  ctx.fillStyle = "#8a7a6a";
  ctx.fillRect(10, 28, 44, 6);
  ctx.fillRect(10, 44, 34, 6);
  ctx.fillRect(10, 60, 40, 6);
  ctx.fillStyle = "#2b8a64";
  ctx.fillRect(10, 76, 26, 8);
  return finalizeTexture(c, { color: true });
}

export function createKitchenTextures(): KitchenTextures {
  const floorLight = createFloorTile("#fae7c5", "#edd2a6", "#9a6646", "#d99d66", "#ffffff");
  const floorDark = createFloorTile("#dc9368", "#c97c52", "#8a5638", "#a85c37", "#ffe4c2");
  const floorBump = createFloorBump();
  const woodOak = createWoodTexture("#b87542", "#8f542a", "#cf8e57", "#4f2c14", 4);
  const woodWalnut = createWoodTexture("#633c20", "#422612", "#7c4e2c", "#29170a", 4);
  const woodTeal = createWoodTexture("#2f806f", "#216154", "#449e8b", "#174239", 4);
  const butcherBlock = createButcherBlock();
  const woodBump = createWoodBump();
  const subwayTile = createSubwayTile(7, 2.2);
  const subwayBump = createSubwayBump(7, 2.2);
  const chalkboard = createChalkboard();
  const windowSky = createWindowSky();
  const skyBackdrop = createSkyBackdrop();
  const awningStripe = createAwningStripe();
  const plinthDeck = createPlinthDeck();
  const wovenRug = createWovenRug();
  const shadowDisc = createShadowDisc();
  const clockFace = createClockFace();
  const ticketPaper = createTicketPaper();

  const all = [
    floorLight, floorDark, floorBump,
    woodOak, woodWalnut, woodTeal, butcherBlock, woodBump,
    subwayTile, subwayBump, chalkboard, windowSky, skyBackdrop,
    awningStripe, plinthDeck, wovenRug, shadowDisc, clockFace, ticketPaper,
  ];

  return {
    floorLight,
    floorDark,
    floorBump,
    woodOak,
    woodWalnut,
    woodTeal,
    butcherBlock,
    woodBump,
    subwayTile,
    subwayBump,
    chalkboard,
    windowSky,
    skyBackdrop,
    awningStripe,
    plinthDeck,
    wovenRug,
    shadowDisc,
    clockFace,
    ticketPaper,
    dispose: () => all.forEach((t) => t.dispose()),
  };
}

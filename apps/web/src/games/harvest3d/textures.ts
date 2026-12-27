import * as THREE from "three";

export interface HarvestTextures {
  grass: THREE.CanvasTexture;
  grassBump: THREE.CanvasTexture;
  stonePath: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  woodCedar: THREE.CanvasTexture;
  woodDark: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  bark: THREE.CanvasTexture;
  foliage: THREE.CanvasTexture;
  foliageBump: THREE.CanvasTexture;
  wicker: THREE.CanvasTexture;
  wickerBump: THREE.CanvasTexture;
  straw: THREE.CanvasTexture;
  earthCliff: THREE.CanvasTexture;
  awningStripe: THREE.CanvasTexture;
  skyBackdrop: THREE.CanvasTexture;
  skyRush: THREE.CanvasTexture;
  shadowDisc: THREE.CanvasTexture;
  melonRind: THREE.CanvasTexture;
  cartSign: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!];
}

function finish(c: HTMLCanvasElement, rx = 1, ry = 1, color = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  if (color) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function seeded(seedInit: number) {
  let s = seedInit >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createMeadowGrass(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = "#3c9438";
  ctx.fillRect(0, 0, 512, 512);

  // Rich mowed lawn stripes (vibrant emerald vs warm sunlit olive-green)
  ctx.fillStyle = "#4fa844";
  for (let i = -512; i < 1024; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 32, 0);
    ctx.lineTo(i + 32 - 512, 512);
    ctx.lineTo(i - 512, 512);
    ctx.closePath();
    ctx.fill();
  }

  const rand = seeded(4219);
  // Subtle dappled sunlit patches
  for (let i = 0; i < 18; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 34 + rand() * 48;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, i % 2 === 0 ? "rgba(130, 212, 78, 0.22)" : "rgba(28, 84, 30, 0.22)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Dense fine grass blade tufts
  for (let i = 0; i < 900; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    ctx.fillStyle = i % 3 === 0 ? "#2b6e29" : i % 3 === 1 ? "#70cc52" : "#96de64";
    ctx.globalAlpha = 0.28 + rand() * 0.26;
    ctx.fillRect(x, y, 2.2, 6 + rand() * 7);
  }
  ctx.globalAlpha = 1;

  // Tiny wild clover & daisy speckles
  for (let i = 0; i < 34; i++) {
    const x = 16 + rand() * 480;
    const y = 16 + rand() * 480;
    ctx.fillStyle = i % 4 === 0 ? "#ff8278" : i % 4 === 1 ? "#ffd84d" : "#fff9e8";
    ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#e88b23";
    ctx.beginPath(); ctx.arc(x, y, 1.3, 0, Math.PI * 2); ctx.fill();
  }
  return finish(c, 2.2, 2.2);
}

function createGrassBump(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = "#787878";
  ctx.fillRect(0, 0, 256, 256);
  const rand = seeded(991);
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#525252" : "#b8b8b8";
    ctx.fillRect(rand() * 256, rand() * 256, 2, 5 + rand() * 5);
  }
  return finish(c, 3, 3, false);
}

function createStonePath(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = "#6e4c2e";
  ctx.fillRect(0, 0, 256, 256);
  const stones = ["#d9aa6e", "#c99254", "#e6bd85", "#bf864a", "#d49e62"];
  for (let r = 0; r < 6; r++) {
    const off = r % 2 === 0 ? 0 : 21;
    for (let col = -1; col < 7; col++) {
      const x = col * 44 + off + 3;
      const y = r * 43 + 3;
      ctx.fillStyle = stones[Math.abs(r * 5 + col) % stones.length];
      ctx.beginPath(); ctx.roundRect(x, y, 38, 37, 10); ctx.fill();
      ctx.strokeStyle = "rgba(255, 240, 205, 0.34)";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(x + 2, y + 2, 34, 33, 8); ctx.stroke();
    }
  }
  return finish(c, 1.2, 1.2);
}

function createStoneBump(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = "#353535";
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = "#ececec";
  for (let r = 0; r < 6; r++) {
    const off = r % 2 === 0 ? 0 : 21;
    for (let col = -1; col < 7; col++) {
      ctx.beginPath(); ctx.roundRect(col * 44 + off + 3, r * 43 + 3, 38, 37, 10); ctx.fill();
    }
  }
  return finish(c, 1.2, 1.2, false);
}

function createWood(base: string, grain: string, dark: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++) {
    const y0 = i * 64;
    ctx.strokeStyle = grain;
    ctx.lineWidth = 2.2;
    ctx.globalAlpha = 0.32;
    for (let g = 0; g < 7; g++) {
      ctx.beginPath();
      const gy = y0 + g * 9 + 4;
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(85, gy + 4, 170, gy - 4, 256, gy);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = dark;
    ctx.fillRect(0, y0, 256, 3);
  }
  ctx.globalAlpha = 1;
  return finish(c, 1, 1);
}

function createWoodBump(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = "#949494";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 64; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#707070" : "#bdbdbd";
    ctx.fillRect(0, i * 4, 256, 2);
  }
  return finish(c, 1, 1, false);
}

function createBark(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = "#6e4222";
  ctx.fillRect(0, 0, 256, 256);
  const rand = seeded(512);
  for (let i = 0; i < 120; i++) {
    const x = rand() * 256;
    const w = 5 + rand() * 9;
    ctx.fillStyle = i % 2 === 0 ? "#4f2c14" : "#8a5730";
    ctx.globalAlpha = 0.55;
    ctx.fillRect(x, 0, w, 256);
  }
  ctx.globalAlpha = 1;
  return finish(c, 1, 1);
}

function createFoliage(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = "#267d38";
  ctx.fillRect(0, 0, 256, 256);
  const rand = seeded(7712);
  const shades = ["#1f6e30", "#2f9442", "#47b54e", "#6fd158", "#8ae065"];
  for (let i = 0; i < 260; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const rx = 10 + rand() * 14;
    const ry = 7 + rand() * 11;
    ctx.fillStyle = shades[i % shades.length];
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  return finish(c, 1.5, 1.5);
}

function createFoliageBump(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = "#606060";
  ctx.fillRect(0, 0, 256, 256);
  const rand = seeded(7712);
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#9e9e9e" : "#dadada";
    ctx.beginPath();
    ctx.ellipse(rand() * 256, rand() * 256, 10 + rand() * 12, 8 + rand() * 10, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  return finish(c, 1.5, 1.5, false);
}

function createWicker(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = "#5c3415";
  ctx.fillRect(0, 0, 256, 128);
  for (let r = 0; r < 8; r++) {
    const off = r % 2 === 0 ? 0 : 16;
    for (let col = -1; col < 10; col++) {
      ctx.fillStyle = (r + col) % 2 === 0 ? "#c9833a" : "#ab6628";
      ctx.beginPath(); ctx.roundRect(col * 32 + off + 2, r * 16 + 2, 28, 12, 4); ctx.fill();
      ctx.fillStyle = "rgba(255,228,175,0.22)";
      ctx.fillRect(col * 32 + off + 5, r * 16 + 3, 22, 3);
    }
  }
  return finish(c, 2, 1);
}

function createWickerBump(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = "#303030";
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = "#ededed";
  for (let r = 0; r < 8; r++) {
    const off = r % 2 === 0 ? 0 : 16;
    for (let col = -1; col < 10; col++) {
      ctx.beginPath(); ctx.roundRect(col * 32 + off + 2, r * 16 + 2, 28, 12, 4); ctx.fill();
    }
  }
  return finish(c, 2, 1, false);
}

function createStraw(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = "#e8bc52";
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? "#cfa038" : "#f7d472";
    ctx.fillRect(0, y, 256, 4);
  }
  for (let x = 0; x < 256; x += 24) {
    ctx.fillStyle = "rgba(115, 76, 18, 0.2)";
    ctx.fillRect(x, 0, 2, 256);
  }
  return finish(c, 2, 2);
}

function createEarthCliff(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, "#7a4c28");
  g.addColorStop(0.45, "#61391c");
  g.addColorStop(1.0, "#3b2212");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);
  const rand = seeded(303);
  for (let i = 0; i < 120; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#8f5e36" : "#4a2a14";
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.ellipse(rand() * 512, rand() * 256, 10 + rand() * 24, 5 + rand() * 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  return finish(c, 3, 1);
}

function createAwning(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#d9473a" : "#fff5e2";
    ctx.fillRect(i * 32, 0, 32, 128);
  }
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(75,20,12,0.28)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);
  return finish(c, 1, 1);
}

function createSky(top: string, mid: string, low: string, horizon: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64, 512);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, top);
  g.addColorStop(0.38, mid);
  g.addColorStop(0.72, low);
  g.addColorStop(1.0, horizon);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 512);
  return finish(c, 1, 1);
}

function createShadowDisc(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  g.addColorStop(0, "rgba(18, 32, 12, 0.62)");
  g.addColorStop(0.55, "rgba(18, 32, 12, 0.28)");
  g.addColorStop(1, "rgba(18, 32, 12, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return finish(c, 1, 1);
}

function createMelonRind(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = "#2b9448";
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = "#145427";
  for (let x = 0; x < 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x + 4, 0);
    ctx.quadraticCurveTo(x + 12, 64, x + 4, 128);
    ctx.lineTo(x + 16, 128);
    ctx.quadraticCurveTo(x + 24, 64, x + 16, 0);
    ctx.closePath();
    ctx.fill();
  }
  return finish(c, 1, 1);
}

function createCartSign(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = "#21332b";
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = "#f2c464";
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 236, 108);
  ctx.fillStyle = "#ffd66b";
  ctx.font = "800 34px Bricolage Grotesque, Rubik, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("PANEN", 128, 58);
  ctx.fillStyle = "#fff6e0";
  ctx.font = "700 26px Rubik, sans-serif";
  ctx.fillText("SEGAR SORE", 128, 96);
  return finish(c, 1, 1);
}

export function createHarvestTextures(): HarvestTextures {
  const grass = createMeadowGrass();
  const grassBump = createGrassBump();
  const stonePath = createStonePath();
  const stoneBump = createStoneBump();
  const woodCedar = createWood("#a8622d", "#753f17", "#47240a");
  const woodDark = createWood("#573116", "#361c0a", "#1f0f04");
  const woodBump = createWoodBump();
  const bark = createBark();
  const foliage = createFoliage();
  const foliageBump = createFoliageBump();
  const wicker = createWicker();
  const wickerBump = createWickerBump();
  const straw = createStraw();
  const earthCliff = createEarthCliff();
  const awningStripe = createAwning();
  const skyBackdrop = createSky("#4ea2ea", "#9cd2f7", "#ffe4b8", "#ffc573");
  const skyRush = createSky("#4d3278", "#a84a6e", "#f07a4d", "#ffcf5c");
  const shadowDisc = createShadowDisc();
  const melonRind = createMelonRind();
  const cartSign = createCartSign();

  const all = [
    grass, grassBump, stonePath, stoneBump,
    woodCedar, woodDark, woodBump, bark,
    foliage, foliageBump, wicker, wickerBump,
    straw, earthCliff, awningStripe, skyBackdrop,
    skyRush, shadowDisc, melonRind, cartSign,
  ];
  return {
    grass, grassBump, stonePath, stoneBump,
    woodCedar, woodDark, woodBump, bark,
    foliage, foliageBump, wicker, wickerBump,
    straw, earthCliff, awningStripe, skyBackdrop,
    skyRush, shadowDisc, melonRind, cartSign,
    dispose: () => all.forEach((t) => t.dispose()),
  };
}

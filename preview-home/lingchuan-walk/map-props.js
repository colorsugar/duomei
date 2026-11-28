// ============================================================================
// 灵川全境地图 · 纸艺小景（立体书式的满山剪纸树、村落小屋）
// - 林地按真实高程密度（map-props.json，由 scripts/build-lingchuan-paper.py 生成）铺满山坡
// - 树种按十二乡画境换：海洋银杏、潮田桃花、大境雪松、潭下柑橘、三街红枫、大圩凤尾竹……
// - 真实村落点位（OpenStreetMap）上摆白墙青瓦的桂北小屋
// - 全部程序绘制成白边剪纸贴图，零额外图片下载；每种一张 InstancedMesh
// ============================================================================

import { REALMS } from './map-atmo.js';
import { TOWNSHIPS } from './map-townships.js';

function mulberry32(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// 剪纸贴图：先画形状，再整体外扩一圈白纸边 + 底部投影
// ---------------------------------------------------------------------------
const TEX_W = 128;
const TEX_H = 160;

function paperCut(draw) {
  const inner = document.createElement('canvas');
  inner.width = TEX_W;
  inner.height = TEX_H;
  const g = inner.getContext('2d');
  draw(g);
  const out = document.createElement('canvas');
  out.width = TEX_W;
  out.height = TEX_H;
  const o = out.getContext('2d');
  // 白纸边：形状轮廓向外扩 3px
  o.save();
  o.shadowColor = '#FFFDF6';
  for (const [dx, dy] of [[-3, 0], [3, 0], [0, -3], [0, 3], [-2, -2], [2, 2], [-2, 2], [2, -2]]) {
    o.drawImage(inner, dx, dy);
  }
  o.globalCompositeOperation = 'source-in';
  o.fillStyle = '#FFFBF0';
  o.fillRect(0, 0, TEX_W, TEX_H);
  o.restore();
  o.drawImage(inner, 0, 0);
  // 纸纹
  o.globalCompositeOperation = 'source-atop';
  const r = mulberry32(7);
  for (let i = 0; i < 260; i++) {
    o.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(60,40,20,0.05)';
    o.fillRect(r() * TEX_W, r() * TEX_H, 1 + r() * 3, 1);
  }
  return out;
}

function trunk(g, col = '#7A5234', w = 7, top = 92) {
  g.fillStyle = col;
  g.beginPath();
  g.moveTo(64 - w * 0.5, 152);
  g.lineTo(64 - w * 0.35, top);
  g.lineTo(64 + w * 0.35, top);
  g.lineTo(64 + w * 0.5, 152);
  g.closePath();
  g.fill();
}

function blobCrown(g, base, light, dark, dots, dotCol) {
  const r = mulberry32(base.length * 31 + light.length);
  const lobes = [[64, 62, 38], [40, 78, 26], [88, 78, 26], [52, 44, 24], [78, 46, 24], [64, 92, 28]];
  g.fillStyle = dark;
  for (const [x, y, rr] of lobes) {
    g.beginPath();
    g.arc(x + 2, y + 4, rr, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = base;
  for (const [x, y, rr] of lobes) {
    g.beginPath();
    g.arc(x, y, rr, 0, Math.PI * 2);
    g.fill();
  }
  // 受光的一侧
  g.fillStyle = light;
  for (const [x, y, rr] of lobes.slice(0, 4)) {
    g.beginPath();
    g.arc(x - rr * 0.25, y - rr * 0.3, rr * 0.55, 0, Math.PI * 2);
    g.fill();
  }
  // 剪纸叶脉刻线
  g.strokeStyle = dark;
  g.lineWidth = 2;
  g.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const x = 34 + r() * 60;
    const y = 36 + r() * 62;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + 5, y - 6, x + 10, y - 3);
    g.stroke();
  }
  if (dots) {
    g.fillStyle = dotCol;
    for (let i = 0; i < dots; i++) {
      g.beginPath();
      g.arc(30 + r() * 68, 34 + r() * 70, 2.6 + r() * 2.2, 0, Math.PI * 2);
      g.fill();
    }
  }
}

function pine(g, base, light, dark, snow) {
  trunk(g, '#6B4A30', 6, 120);
  const tiers = [[132, 46], [108, 40], [84, 33], [60, 25], [38, 17]];
  for (const [y, hw] of tiers) {
    g.fillStyle = dark;
    g.beginPath();
    g.moveTo(64, y - hw * 1.25);
    g.lineTo(64 + hw + 2, y + 3);
    g.lineTo(64 - hw + 2, y + 3);
    g.closePath();
    g.fill();
    g.fillStyle = base;
    g.beginPath();
    g.moveTo(64, y - hw * 1.3);
    g.lineTo(64 + hw, y);
    g.lineTo(64 - hw, y);
    g.closePath();
    g.fill();
    g.fillStyle = light;
    g.beginPath();
    g.moveTo(64, y - hw * 1.3);
    g.lineTo(64 - hw, y);
    g.lineTo(64 - hw * 0.3, y);
    g.closePath();
    g.fill();
    if (snow) {
      g.fillStyle = '#FFFFFF';
      g.beginPath();
      g.moveTo(64, y - hw * 1.3);
      g.lineTo(64 + hw * 0.55, y - hw * 0.55);
      g.lineTo(64 + hw * 0.2, y - hw * 0.45);
      g.lineTo(64 - hw * 0.1, y - hw * 0.6);
      g.lineTo(64 - hw * 0.6, y - hw * 0.5);
      g.closePath();
      g.fill();
    }
  }
}

const KINDS = {
  round: (g) => { trunk(g); blobCrown(g, '#79B35E', '#A3D07A', '#4F8A46'); },
  ginkgo: (g) => { trunk(g, '#6E4A2A'); blobCrown(g, '#F0BC2E', '#FFE07A', '#C98A16', 14, '#FFF0A8'); },
  peach: (g) => { trunk(g, '#6E4636'); blobCrown(g, '#F4A7BC', '#FFD3DF', '#D97893', 18, '#FFFFFF'); },
  orange: (g) => { trunk(g); blobCrown(g, '#5E9E4E', '#86C068', '#3E7438', 16, '#FF8E1E'); },
  maple: (g) => { trunk(g, '#6A3E26'); blobCrown(g, '#E06A3A', '#F7A15A', '#A9402A', 8, '#FFD08A'); },
  pine: (g) => pine(g, '#3F7F5B', '#5FA477', '#2A5E44'),
  snowpine: (g) => pine(g, '#4D7C72', '#8DB1A8', '#355C55', true),
  bamboo: (g) => {
    const r = mulberry32(11);
    for (let i = 0; i < 6; i++) {
      const x = 40 + i * 9 + r() * 4;
      const lean = (r() - 0.5) * 18;
      g.strokeStyle = i % 2 ? '#5C9A52' : '#7CB862';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(x, 152);
      g.quadraticCurveTo(x + lean * 0.3, 90, x + lean, 22);
      g.stroke();
      g.fillStyle = '#6FAF5A';
      for (let k = 0; k < 6; k++) {
        const y = 30 + k * 16 + r() * 6;
        const xx = x + lean * (1 - (y - 22) / 130);
        g.beginPath();
        g.ellipse(xx + 9, y, 11, 3.2, -0.5, 0, Math.PI * 2);
        g.ellipse(xx - 9, y + 5, 11, 3.2, 0.5, 0, Math.PI * 2);
        g.fill();
      }
    }
  },
  willow: (g) => {
    trunk(g, '#6E5236', 7, 70);
    g.strokeStyle = '#8CC46A';
    g.lineWidth = 3;
    g.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      const x = 30 + i * 4.4;
      g.beginPath();
      g.moveTo(64, 46);
      g.quadraticCurveTo(x, 36, x - 2 + (i % 3), 112 + (i % 4) * 8);
      g.stroke();
    }
    g.fillStyle = '#A8D682';
    g.beginPath();
    g.ellipse(64, 46, 30, 16, 0, 0, Math.PI * 2);
    g.fill();
  },
  guihua: (g) => { trunk(g, '#5E4030', 8, 96); blobCrown(g, '#4E8F4A', '#78B65E', '#336B3A', 26, '#F4B81E'); },
  banyan: (g) => {
    // 榕树：宽冠 + 垂下的气根
    trunk(g, '#6B5340', 12, 84);
    g.strokeStyle = '#8A6A4E';
    g.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      const x = 28 + i * 12;
      g.beginPath();
      g.moveTo(x, 84);
      g.lineTo(x + (i % 2 ? 2 : -2), 126 + (i % 3) * 8);
      g.stroke();
    }
    blobCrown(g, '#3F8A4A', '#6DB25E', '#2A6638');
  },
  apt: (g) => {
    // 城区楼房：多层浅色楼 + 一排排窗 + 屋顶水箱
    g.fillStyle = '#E9E2D2';
    g.fillRect(34, 40, 60, 110);
    g.fillStyle = '#D3C9B4';
    g.fillRect(34, 40, 12, 110);
    g.fillStyle = '#B8553F';
    g.fillRect(30, 34, 68, 8);
    g.fillStyle = '#8F9AA3';
    g.fillRect(70, 24, 14, 12);
    for (let y = 52; y < 140; y += 18) {
      for (let x = 52; x < 90; x += 15) {
        g.fillStyle = (x + y) % 3 === 0 ? '#FFD27A' : '#6F8CA3';
        g.fillRect(x, y, 9, 11);
      }
    }
  },
  shop: (g) => {
    // 骑楼商铺：三层 + 青瓦檐 + 红灯笼
    g.fillStyle = '#F2E4C6';
    g.fillRect(22, 70, 84, 80);
    g.fillStyle = '#4A5560';
    g.fillRect(16, 62, 96, 10);
    g.fillStyle = '#C9553A';
    g.fillRect(22, 112, 84, 6);
    g.fillStyle = '#7A5A3E';
    for (let x = 30; x < 100; x += 24) g.fillRect(x, 124, 14, 26);
    for (let x = 30; x < 100; x += 24) {
      g.fillStyle = '#6F8CA3';
      g.fillRect(x, 82, 14, 18);
    }
    g.fillStyle = '#E0412C';
    g.beginPath();
    g.arc(30, 120, 5, 0, Math.PI * 2);
    g.arc(98, 120, 5, 0, Math.PI * 2);
    g.fill();
  },
  house: (g) => {
    // 桂北白墙青瓦：马头墙 + 小窗
    g.fillStyle = '#F4EEE2';
    g.fillRect(26, 84, 76, 64);
    g.fillStyle = '#E2D8C6';
    g.fillRect(26, 84, 14, 64);
    g.fillStyle = '#4A5560';
    g.beginPath();
    g.moveTo(18, 88);
    g.lineTo(64, 52);
    g.lineTo(110, 88);
    g.closePath();
    g.fill();
    g.fillStyle = '#66737E';
    g.fillRect(18, 84, 92, 6);
    g.fillStyle = '#3B3330';
    g.fillRect(56, 116, 16, 32);
    g.fillStyle = '#FFD27A';
    g.fillRect(36, 100, 12, 10);
    g.fillRect(80, 100, 12, 10);
  },
  woodhouse: (g) => {
    // 瑶家木楼：杉木板壁 + 吊脚
    g.fillStyle = '#7A5338';
    g.fillRect(22, 132, 6, 18);
    g.fillRect(100, 132, 6, 18);
    g.fillStyle = '#A8754C';
    g.fillRect(20, 78, 88, 56);
    g.strokeStyle = '#86593A';
    g.lineWidth = 2;
    for (let x = 28; x < 108; x += 9) {
      g.beginPath();
      g.moveTo(x, 80);
      g.lineTo(x, 132);
      g.stroke();
    }
    g.fillStyle = '#3F3A36';
    g.beginPath();
    g.moveTo(10, 82);
    g.lineTo(64, 46);
    g.lineTo(118, 82);
    g.closePath();
    g.fill();
    g.fillStyle = '#FFCF73';
    g.fillRect(50, 96, 28, 14);
  },
};

// 每境树种配比
const REALM_TREES = {
  lantian: { pine: 4, bamboo: 3, round: 3 },
  gongping: { pine: 5, round: 3, bamboo: 2 },
  jiuwu: { round: 4, willow: 3, bamboo: 3 },
  sanjie: { maple: 4, round: 4, pine: 2 },
  tanxia: { orange: 6, round: 4 },
  'lingchuan-zhen': { willow: 5, round: 5 },
  dingjiang: { round: 5, willow: 3, orange: 2 },
  lingtian: { maple: 4, round: 4, pine: 2 },
  haiyang: { ginkgo: 7, round: 2, pine: 1 },
  daxu: { bamboo: 5, round: 3, willow: 2 },
  chaotian: { peach: 6, orange: 2, round: 2 },
  dajing: { snowpine: 6, pine: 4 },
  'guilin-city': { guihua: 4, banyan: 2, round: 3, willow: 2, orange: 1 },
  yanshan: { round: 4, peach: 2, orange: 2, bamboo: 2 },
  lingui: { round: 4, willow: 3, bamboo: 3 },
  yangshuo: { bamboo: 5, round: 3, willow: 2 },
  lipu: { round: 5, bamboo: 3, orange: 2 },
  pingle: { round: 4, bamboo: 4, willow: 2 },
  gongcheng: { peach: 5, round: 3, orange: 2 },
  yongfu: { round: 5, bamboo: 3, pine: 2 },
  longsheng: { pine: 4, bamboo: 4, round: 2 },
  ziyuan: { maple: 3, pine: 4, round: 3 },
  'xing-an': { willow: 3, round: 4, bamboo: 3 },
  quanzhou: { round: 4, pine: 3, willow: 3 },
  guanyang: { pine: 5, round: 3, bamboo: 2 },
};
// 城区小景（楼房聚类 + 滨水垂柳），数据在 map-props.json 的 city 键，由 scripts/build-city-props.py 生成
const CITY_TREES = { guihua: 5, banyan: 2, round: 3, orange: 1 };
const CITY_HOUSES = { apt: 4, shop: 3, house: 3 };
const LC_WARM = new Set(['house2', 'woodhouse']); // 灵川窗灯：暖黄（原白点是过曝）
const REALM_HOUSE = { lantian: 'woodhouse', dajing: 'woodhouse', gongping: 'woodhouse', longsheng: 'woodhouse' };

// 夜晚窗灯：只画窗，R 通道 = 每扇窗自己的点亮先后（0..1），G 通道 = 窗的遮罩
// 灵川村房：同一个房形另开一份材质，只为窗灯颜色（市区的 house 窗灯不变）
KINDS.house2 = KINDS.house;
const WINDOWS = {
  apt: () => {
    const r = [];
    for (let y = 52; y < 140; y += 18) for (let x = 52; x < 90; x += 15) r.push([x, y, 9, 11]);
    return r;
  },
  shop: () => [[30, 82, 14, 18], [54, 82, 14, 18], [78, 82, 14, 18], [25, 115, 10, 10], [93, 115, 10, 10]],
  house: () => [[36, 100, 12, 10], [80, 100, 12, 10]],
  woodhouse: () => [[50, 96, 28, 14]],
};
// 近景(z20)屋顶盖住墙面：窗放大，并在屋面加一盏老虎窗，夜里才看得见
WINDOWS.house2 = () => [[32, 94, 18, 14], [78, 94, 18, 14], [56, 66, 16, 12]];
function windowTexture(THREE, kind, seed) {
  const c = document.createElement('canvas');
  c.width = TEX_W;
  c.height = TEX_H;
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, TEX_W, TEX_H);
  const r = mulberry32(seed);
  for (const [x, y, w, h] of WINDOWS[kind]()) {
    g.fillStyle = `rgb(${Math.floor(r() * 255)},255,0)`;
    g.fillRect(x, y, w, h);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  return tex;
}

export function createMapProps({ THREE, scene, lonLatToWorld, sampleElevation, standees, isMobile, mapW, mapD, maxAniso, nightU = { value: 0 } }) {
  const group = new THREE.Group();
  group.name = 'lc-props';
  scene.add(group);

  const realmW = REALMS.map((r) => {
    const w = lonLatToWorld(r.lon, r.lat);
    return { id: r.id, x: w.x, z: w.z, w2: r.weight * 4.0 };
  });
  const realmAt = (x, z) => {
    let best = realmW[0];
    let bd = Infinity;
    for (const r of realmW) {
      const d = (r.x - x) ** 2 + (r.z - z) ** 2 - r.w2;
      if (d < bd) {
        bd = d;
        best = r;
      }
    }
    return best.id;
  };

  const mats = {};
  for (const [k, fn] of Object.entries(KINDS)) {
    const tex = new THREE.CanvasTexture(paperCut(fn));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(4, maxAniso || 1);
    mats[k] = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
    if (WINDOWS[k]) {
      const winTex = windowTexture(THREE, k, 31 + k.length);
      const m = mats[k];
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uNight = nightU;
        sh.uniforms.uWinMap = { value: winTex };
        const warm = LC_WARM.has(k);
        sh.uniforms.uWinCol = { value: warm ? new THREE.Color(1.0, 0.56, 0.12) : new THREE.Color(1.0, 0.78, 0.42) };
        sh.uniforms.uWinI = { value: warm ? 0.95 : 1.5 };
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nvarying float vWinPh;')
          .replace('#include <project_vertex>', '#include <project_vertex>\nvWinPh = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);');
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying float vWinPh;\nuniform vec3 uWinCol;\nuniform float uWinI;\nuniform float uNight;\nuniform sampler2D uWinMap;')
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{
  vec4 w = texture2D(uWinMap, vMapUv);
  float thr = 0.05 + fract(w.r + vWinPh) * 0.95;
  float lit = smoothstep(thr, thr + 0.1, uNight * 1.08) * step(0.5, w.g);
  totalEmissiveRadiance += uWinCol * lit * uWinI;
}`);
      };
      m.customProgramCacheKey = () => 'lc-props-win-v3' + (LC_WARM.has(k) ? 'w' : '');
    }
  }

  const avoid = [];
  for (const st of standees) avoid.push([st.wx, st.wz, 0.62]);
  // 立绘南侧（镜头一侧）留得更宽，免得前排树挡住立绘
  const blockedStandee = (x, z, k) => avoid.some(([ax, az, r]) => {
    const dz = z - az;
    const ez = dz > 0 ? dz / 1.9 : dz;
    return (ax - x) ** 2 + ez * ez < (r * k) ** 2;
  });
  // 区/乡镇名标签：字横向宽，周围让开一圈房和树（椭圆，横 0.5 竖 0.24 世界单位）
  const labels = [];
  for (const t of TOWNSHIPS) {
    if (typeof t.lon !== 'number' || typeof t.lat !== 'number') continue;
    const w = lonLatToWorld(t.lon, t.lat);
    labels.push([w.x, w.z]);
  }
  const nearLabel = (x, z) => labels.some(([lx, lz]) => ((x - lx) / 0.5) ** 2 + ((z - lz) / 0.24) ** 2 < 1);
  const blocked = (x, z, k = 1) => nearLabel(x, z) || blockedStandee(x, z, k);

  const items = {}; // kind -> [{x,z,h,yaw,flip}]
  const push = (kind, x, z, h, yaw, flip) => {
    (items[kind] ||= []).push({ x, z, h, yaw, flip });
  };
  const pickKind = (table, r) => {
    let sum = 0;
    for (const v of Object.values(table)) sum += v;
    let t = r * sum;
    for (const [k, v] of Object.entries(table)) {
      t -= v;
      if (t <= 0) return k;
    }
    return 'round';
  };

  let built = false;
  let meshes = [];

  async function load() {
    let data;
    try {
      const res = await fetch('./map-props.json', { cache: 'force-cache' });
      data = await res.json();
    } catch {
      return;
    }
    const [GW, GH] = data.grid;
    const cw = mapW / GW;
    const ch = mapD / GH;
    const rnd = mulberry32(450323);
    // 密度按每格面积换算（旧格 0.5 单位见方），保证同一缩放下树林疏密不变
    const density = (isMobile ? 2.4 : 3.6) * (cw * ch) / 0.25 * 0.62;
    for (let gy = 0; gy < GH; gy++) {
      for (let gx = 0; gx < GW; gx++) {
        const i = gy * GW + gx;
        const f = data.forest[i];
        const low = data.lowland[i];
        let n = Math.round(f * density + low * density * 0.18 + (rnd() - 0.5));
        if (n <= 0) continue;
        const cx = -mapW / 2 + (gx + 0.5) * cw;
        const cz = -mapD / 2 + (gy + 0.5) * ch;
        const realm = realmAt(cx, cz);
        const table = REALM_TREES[realm] || REALM_TREES.lingtian;
        for (let k = 0; k < n; k++) {
          const x = cx + (rnd() - 0.5) * cw;
          const z = cz + (rnd() - 0.5) * ch;
          if (blocked(x, z)) continue;
          const kind = pickKind(table, rnd());
          push(kind, x, z, 0.36 + rnd() * 0.2, (rnd() - 0.5) * 0.5, rnd() < 0.5);
        }
      }
    }
    // 灵川各境：村落多放几间、旁边成丛种树，田间另撒稀疏散树；手机减半
    const LC = new Set(['lantian', 'gongping', 'jiuwu', 'sanjie', 'tanxia', 'lingchuan-zhen', 'dingjiang', 'lingtian', 'haiyang', 'daxu', 'chaotian', 'dajing']);
    const rl = mulberry32(450324);
    const mobL = isMobile ? 0.5 : 1;
    for (const [lon, lat, size] of data.villages) {
      const w = lonLatToWorld(lon, lat);
      const realm = realmAt(w.x, w.z);
      const isLc = LC.has(realm);
      const hk = REALM_HOUSE[realm] || (isLc ? 'house2' : 'house');
      const nh = size === 3 ? 7 : size === 2 ? 4 : 2;
      if (isLc) {
        const tableL = REALM_TREES[realm] || REALM_TREES.lingtian;
        const extraH = Math.round((size === 3 ? 6 : size === 2 ? 4 : 2) * mobL);
        for (let k = 0; k < extraH; k++) {
          const a = rl() * Math.PI * 2;
          const rr = 0.1 + rl() * (size === 3 ? 0.45 : 0.25);
          const x = w.x + Math.cos(a) * rr;
          const z = w.z + Math.sin(a) * rr * 0.8;
          if (blocked(x, z)) continue;
          push(hk, x, z, 0.2 + rl() * 0.06, (rl() - 0.5) * 0.6, rl() < 0.5);
        }
        // 村边一丛树（村口风水树的意思），丛内 3-4 棵
        const ga = rl() * Math.PI * 2;
        const gx = w.x + Math.cos(ga) * 0.32;
        const gz = w.z + Math.sin(ga) * 0.26;
        for (let k = 0, nt = Math.round((size >= 2 ? 4 : 2) * mobL); k < nt; k++) {
          const x = gx + (rl() - 0.5) * 0.2;
          const z = gz + (rl() - 0.5) * 0.16;
          if (!blocked(x, z)) push(pickKind(tableL, rl()), x, z, 0.34 + rl() * 0.14, (rl() - 0.5) * 0.4, rl() < 0.5);
        }
        // 田间散树：村外 0.5-1.3，每村 0-1 棵，疏
        if (rl() < 0.6 * mobL + 0.2) {
          const a = rl() * Math.PI * 2;
          const rr = 0.5 + rl() * 0.8;
          const x = w.x + Math.cos(a) * rr;
          const z = w.z + Math.sin(a) * rr * 0.8;
          if (!blocked(x, z)) push(pickKind(tableL, rl()), x, z, 0.32 + rl() * 0.12, 0, rl() < 0.5);
        }
      }
      for (let k = 0; k < nh; k++) {
        const a = rnd() * Math.PI * 2;
        const rr = 0.08 + rnd() * (size === 3 ? 0.4 : 0.2);
        const x = w.x + Math.cos(a) * rr;
        const z = w.z + Math.sin(a) * rr * 0.8;
        if (blocked(x, z)) continue;
        push(hk, x, z, 0.2 + rnd() * 0.06, (rnd() - 0.5) * 0.6, rnd() < 0.5);
      }
      const table = REALM_TREES[realm] || REALM_TREES.lingtian;
      for (let k = 0; k < 2; k++) {
        const x = w.x + (rnd() - 0.5) * 0.3;
        const z = w.z + (rnd() - 0.5) * 0.24;
        if (!blocked(x, z)) push(pickKind(table, rnd()), x, z, 0.34 + rnd() * 0.12, 0, rnd() < 0.5);
      }
    }

    // 灵川各境中心周围补村落：3-4 个小村团（每团 3-6 间房 + 村口树），田间只撒稀疏树；
    // 只落在有林或低地的格子上（水面格两者皆 0），避开立绘和区名标签
    const landAt = (x, z) => {
      const gx = Math.floor((x + mapW / 2) / cw);
      const gz = Math.floor((z + mapD / 2) / ch);
      if (gx < 0 || gz < 0 || gx >= GW || gz >= GH) return false;
      const i = gz * GW + gx;
      return data.forest[i] > 0 || data.lowland[i] > 0;
    };
    for (const r of REALMS) {
      if (!LC.has(r.id)) continue;
      const c = lonLatToWorld(r.lon, r.lat);
      const tb = REALM_TREES[r.id] || REALM_TREES.lingtian;
      const hk = REALM_HOUSE[r.id] || 'house2';
      for (let h = 0; h < 4; h++) {
        const ha = rl() * Math.PI * 2;
        const hr = 0.3 + rl() * 0.9;
        const hx = c.x + Math.cos(ha) * hr;
        const hz = c.z + Math.sin(ha) * hr * 0.8;
        for (let k = 0, n = Math.round((3 + Math.floor(rl() * 4)) * mobL); k < n; k++) {
          const x = hx + (rl() - 0.5) * 0.4;
          const z = hz + (rl() - 0.5) * 0.3;
          if (!blocked(x, z) && landAt(x, z)) push(hk, x, z, 0.2 + rl() * 0.06, (rl() - 0.5) * 0.6, rl() < 0.5);
        }
        for (let k = 0, n = Math.round(2 * mobL); k < n; k++) {
          const x = hx + (rl() - 0.5) * 0.6;
          const z = hz + (rl() - 0.5) * 0.5;
          if (!blocked(x, z) && landAt(x, z)) push(pickKind(tb, rl()), x, z, 0.34 + rl() * 0.14, 0, rl() < 0.5);
        }
      }
      for (let k = 0, n = Math.round(10 * mobL); k < n; k++) {
        const a = rl() * Math.PI * 2;
        const rr = 0.2 + Math.sqrt(rl()) * 1.4;
        const x = c.x + Math.cos(a) * rr;
        const z = c.z + Math.sin(a) * rr * 0.8;
        if (!blocked(x, z) && landAt(x, z)) push(pickKind(tb, rl()), x, z, 0.32 + rl() * 0.12, 0, rl() < 0.5);
      }
    }

    // 灵川各境再补一轮（z12-z20 近景别太空）：更多成团村房（house/woodhouse 带夜间窗灯）、
    // 竹林/树丛、田埂散树。独立随机序列，不挪动已有树屋；落在有林或低地格上（避水），
    // 房与树各自按小格限量，避开立绘（blocked 圈加宽）和区名标签；手机减半。
    {
      const r2 = mulberry32(450325);
      const occ2 = new Map();
      const room2 = (x, z, t, cap) => {
        const k = `${t}${Math.floor(x / 0.1)},${Math.floor(z / 0.1)}`;
        const c = occ2.get(k) || 0;
        if (c >= cap) return false;
        occ2.set(k, c + 1);
        return true;
      };
      const ok2 = (x, z) => !blocked(x, z, 0.8) && landAt(x, z);
      const ring = (c, rmin, rspan) => {
        const a = r2() * Math.PI * 2;
        const rr = rmin + Math.sqrt(r2()) * rspan;
        return [c.x + Math.cos(a) * rr, c.z + Math.sin(a) * rr * 0.8];
      };
      for (const r of REALMS) {
        if (!LC.has(r.id)) continue;
        const c = lonLatToWorld(r.lon, r.lat);
        const tb = REALM_TREES[r.id] || REALM_TREES.lingtian;
        const hk = REALM_HOUSE[r.id] || 'house2';
        // 村团：4-6 间挤在一小团里，团旁一两棵树
        for (let h = 0, nh = Math.round(18 * mobL); h < nh; h++) {
          const [hx, hz] = ring(c, 0.15, 1.3);
          for (let k = 0, n = 4 + Math.floor(r2() * 3); k < n; k++) {
            const x = hx + (r2() - 0.5) * 0.28;
            const z = hz + (r2() - 0.5) * 0.22;
            if (ok2(x, z) && room2(x, z, 'h', 3)) push(hk, x, z, 0.2 + r2() * 0.06, (r2() - 0.5) * 0.6, r2() < 0.5);
          }
          for (let k = 0; k < 2; k++) {
            const x = hx + (r2() - 0.5) * 0.4;
            const z = hz + (r2() - 0.5) * 0.3;
            if (ok2(x, z) && room2(x, z, 't', 2)) push(pickKind(tb, r2()), x, z, 0.32 + r2() * 0.12, 0, r2() < 0.5);
          }
        }
        // 竹林：6-8 株竹成一丛；树丛：5 棵
        for (let g = 0, ng = Math.round(14 * mobL); g < ng; g++) {
          const [gx, gz] = ring(c, 0.15, 1.5);
          const bamboo = g % 2 === 0;
          for (let k = 0, n = bamboo ? 6 + Math.floor(r2() * 3) : 5; k < n; k++) {
            const x = gx + (r2() - 0.5) * 0.22;
            const z = gz + (r2() - 0.5) * 0.18;
            if (ok2(x, z) && room2(x, z, 't', 6)) push(bamboo ? 'bamboo' : pickKind(tb, r2()), x, z, 0.3 + r2() * 0.12, (r2() - 0.5) * 0.3, r2() < 0.5);
          }
        }
        // 田埂散树：整片稀疏撒开
        for (let k = 0, n = Math.round(90 * mobL); k < n; k++) {
          const [x, z] = ring(c, 0.15, 1.7);
          if (ok2(x, z) && room2(x, z, 't', 2)) push(pickKind(tb, r2()), x, z, 0.3 + r2() * 0.12, 0, r2() < 0.5);
        }
      }
    }

    // 灵川四镇真实居民地（map-props.json 的 lc：OSM 建筑/居民地面形，每 ~130m 格一点，
    // 权重 n 越大房越多）。按真实坐标补成片村房，避开立绘和区名标签，夜里沿用窗灯。
    // 独立随机序列，不动已有树屋。房与树各自按小格限量，手机减半。
    if (Array.isArray(data.lc)) {
      const rlc = mulberry32(450330);
      const mobLc = isMobile ? 0.5 : 1;
      const occL = new Map();
      const roomL = (x, z, t, cap) => {
        const k = `${t}${Math.floor(x / 0.04)},${Math.floor(z / 0.04)}`;
        const c = occL.get(k) || 0;
        if (c >= cap) return false;
        occL.set(k, c + 1);
        return true;
      };
      for (const [lon, lat, n] of data.lc) {
        const w = lonLatToWorld(lon, lat);
        const realm = realmAt(w.x, w.z);
        const hk = REALM_HOUSE[realm] || 'house2';
        const tb = REALM_TREES[realm] || REALM_TREES.lingtian;
        // 每格 ~130m：权重 9 的中心镇一格铺到 5 间，稀格 2 间；立绘避让圈比树小
        const nh = Math.max(2, Math.round((3 + n * 1.1) * mobLc));
        for (let k = 0; k < nh; k++) {
          const x = w.x + (rlc() - 0.5) * 0.08;
          const z = w.z + (rlc() - 0.5) * 0.065;
          if (blocked(x, z, 0.2) || !roomL(x, z, 'h', 8)) continue;
          push(hk, x, z, 0.24 + rlc() * 0.05, (rlc() - 0.5) * 0.6, rlc() < 0.5);
        }
        // 密集格旁一两棵村口树
        const nt = n >= 5 ? Math.round(2 * mobLc) : rlc() < 0.4 ? 1 : 0;
        for (let k = 0; k < nt; k++) {
          const x = w.x + (rlc() - 0.5) * 0.2;
          const z = w.z + (rlc() - 0.5) * 0.16;
          if (blocked(x, z, 0.8) || !roomL(x, z, 't', 2)) continue;
          push(pickKind(tb, rlc()), x, z, 0.32 + rlc() * 0.12, 0, rlc() < 0.5);
        }
      }
    }

    if (data.city) {
      // 独立随机序列，不影响灵川等地已有树屋的位置
      const rc = mulberry32(450300);
      const mob = isMobile ? 0.5 : 1;
      // 城区立绘密（20 多张挤在 ~3km 内），沿用 0.62 的避让圈会把整个中部清空，
      // 只剩东缘一条带；城区用小圈（仍偏南加宽），立绘脚下照样留空
      const CK = 0.55;
      // 块状疏密：低频噪声分出一片一片的树丛，丛间留空，不排成带
      const patch = (x, z) => Math.sin(x * 9.1 + 1.7) * Math.cos(z * 7.3 - 0.6) + 0.6 * Math.sin((x + z) * 17.3 + 2.1);
      // 每 ~0.12 见方限量：树、房各自封顶，东侧楼多的街区不再挤成一团
      const occ = new Map();
      const room = (x, z, t, cap) => {
        const k = `${t}${Math.floor(x / 0.12)},${Math.floor(z / 0.12)}`;
        const c = occ.get(k) || 0;
        if (c >= cap) return false;
        occ.set(k, c + 1);
        return true;
      };
      const waterW = data.city.water.map(([lo, la]) => lonLatToWorld(lo, la));
      const nearWater = (x, z) => waterW.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 0.0081);
      for (const [lon, lat, n] of data.city.blocks) {
        const w = lonLatToWorld(lon, lat);
        // OSM 楼数东密西疏（七星区一列占大半），按楼数放会排成一条带；改按 √n 压平
        const nh = Math.round((2 + Math.min(4, Math.ceil(Math.sqrt(n) / 2))) * mob);
        for (let k = 0; k < nh; k++) {
          const x = w.x + (rc() - 0.5) * 0.15;
          const z = w.z + (rc() - 0.5) * 0.12;
          if (blocked(x, z, CK) || !room(x, z, 'h', 3)) continue;
          const kind = pickKind(CITY_HOUSES, rc());
          push(kind, x, z, (kind === 'apt' ? 0.2 : 0.15) + rc() * 0.07, (rc() - 0.5) * 0.4, rc() < 0.5);
        }
        // 一半街区成丛（树挤在一小团里），另一半几乎无树，丛与丛之间留空
        const grove = rc() < 0.22 && patch(w.x, w.z) > 0;
        const nt = grove ? Math.round(4 * mob) : (rc() < 0.25 ? 1 : 0);
        const gx = w.x + (rc() - 0.5) * 0.3;
        const gz = w.z + (rc() - 0.5) * 0.26;
        for (let k = 0; k < nt; k++) {
          const x = gx + (rc() - 0.5) * 0.12;
          const z = gz + (rc() - 0.5) * 0.1;
          if (blocked(x, z, CK) || !room(x, z, 't', 2)) continue;
          push(pickKind(CITY_TREES, rc()), x, z, 0.22 + rc() * 0.1, (rc() - 0.5) * 0.4, rc() < 0.5);
        }
      }
      // 河湖岸：数据已按 ~240m 稀疏成一行，垂柳为主，间植桂花；位置略抖开，不成直线
      for (const [lon, lat] of data.city.water) {
        if (rc() > 0.8) continue;
        const w = lonLatToWorld(lon, lat);
        const x = w.x + (rc() - 0.5) * 0.2;
        const z = w.z + (rc() - 0.5) * 0.2;
        if (patch(x, z) < 0.2 && rc() < 0.75) continue;
        if (blocked(x, z, CK) || !room(x, z, 't', 2)) continue;
        push(rc() < 0.72 ? 'willow' : 'guihua', x, z, 0.34 + rc() * 0.12, (rc() - 0.5) * 0.4, rc() < 0.5);
      }
      // 市区中部补点（街区外圈，z12 不空）：房子成小簇，树成丛；避开立绘和水面
      const cen = lonLatToWorld(110.2945, 25.2795);
      const nFill = Math.round(170 * mob);
      for (let k = 0; k < nFill; k++) {
        const ang = rc() * Math.PI * 2;
        const r = 0.24 + Math.sqrt(rc()) * 0.9;
        const x = cen.x + Math.cos(ang) * r;
        const z = cen.z + Math.sin(ang) * r * 0.8;
        if (blocked(x, z, CK) || nearWater(x, z)) continue;
        if (rc() < 0.5) {
          if (!room(x, z, 'h', 3)) continue;
          const kind = pickKind(CITY_HOUSES, rc());
          push(kind, x, z, (kind === 'apt' ? 0.2 : 0.15) + rc() * 0.07, (rc() - 0.5) * 0.4, rc() < 0.5);
        } else if (patch(x, z) > 0.3 && room(x, z, 't', 2)) {
          push(pickKind(CITY_TREES, rc()), x, z, 0.22 + rc() * 0.1, (rc() - 0.5) * 0.4, rc() < 0.5);
        }
      }
    }

    const geo = new THREE.PlaneGeometry(TEX_W / TEX_H, 1);
    geo.translate(0, 0.5, 0);
    for (const [kind, list] of Object.entries(items)) {
      const mesh = new THREE.InstancedMesh(geo, mats[kind], list.length);
      mesh.frustumCulled = false;
      mesh.userData.list = list;
      group.add(mesh);
      meshes.push(mesh);
    }
    built = true;
    syncHeights();
  }

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e3 = new THREE.Euler();
  const v3 = new THREE.Vector3();
  const s3 = new THREE.Vector3();
  let grow = 0.5;
  function writeMatrices() {
    for (const mesh of meshes) {
      const list = mesh.userData.list;
      for (let i = 0; i < list.length; i++) {
        const it = list[i];
        e3.set(0, it.yaw, 0);
        q.setFromEuler(e3);
        v3.set(it.x, it.y, it.z);
        s3.set(it.h * (it.flip ? -1 : 1), it.h * grow, it.h);
        m4.compose(v3, q, s3);
        mesh.setMatrixAt(i, m4);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  function syncHeights() {
    if (!built) return;
    for (const mesh of meshes) {
      for (const it of mesh.userData.list) it.y = sampleElevation(it.x, it.z) - 0.004;
    }
    writeMatrices();
  }

  // 总览时小景压低成一层细密纹理；放大后逐渐立起
  function update(zoom) {
    if (!built) return;
    const g = 0.3 + 0.7 * Math.min(1, Math.max(0, (zoom - 1.0) / 1.8));
    if (Math.abs(g - grow) < 0.015) return;
    grow = g;
    writeMatrices();
  }

  load();
  return { group, syncHeights, update, patch: (fn) => Object.values(mats).forEach(fn) };
}

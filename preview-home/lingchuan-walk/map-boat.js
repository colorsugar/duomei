// ============================================================================
// 漓江纸艺游船 · 立体书里的小船沿河慢慢开
// - 路径取 map-water.json 的 line（漓江中线，只读）；到头后折返，掉头时船身慢慢转过去
// - 船身 = 立起的剪纸侧面 + 水面上的剪纸船底；随波上下轻晃、左右微摇，后面拖一条淡淡的尾迹
// - 只借 xikhar/papercraft paper-life 「float（水上漂）」的想法，没有拷贝代码；图案全部程序绘制，不写任何店名
// - 放大到 SHOW_ZOOM 以上并且镜头靠近江面才显示；手机（isMobile）贴图减半、尾迹更短、不做摇摆以外的额外更新
// ============================================================================

const SHOW_ZOOM = 5.5;   // 低于此倍数不显示
const FULL_ZOOM = 8.0;   // 高于此倍数完全显示
const NEAR_DIST = 3.0;   // 镜头焦点离船超过此距离（世界单位）则整体隐藏
const BOAT_LEN = 0.13;  // 世界单位（夸张放大，立体书比例；漓江宽约 0.01）
const SPEED = 0.014;     // 世界单位 / 秒
const WATER_LIFT = 0.035;

function makeTex(THREE, w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// 白纸边：先画粗白线描边，再填色
function paperPath(g, build, fill, edge = 9) {
  g.save();
  g.lineJoin = 'round';
  g.shadowColor = 'rgba(40,30,10,0.35)';
  g.shadowBlur = 8; g.shadowOffsetY = 3;
  g.strokeStyle = '#FFFDF6'; g.lineWidth = edge;
  build(g); g.stroke();
  g.restore();
  g.fillStyle = fill;
  build(g); g.fill();
}

function sideTexture(THREE, scale) {
  const W = 512 * scale; const H = 256 * scale;
  return makeTex(THREE, W, H, (g, w, h) => {
    g.scale(scale, scale);
    // 船体：红漆，弧形
    paperPath(g, (c) => {
      c.beginPath(); c.moveTo(30, 170); c.quadraticCurveTo(80, 215, 150, 218);
      c.lineTo(370, 218); c.quadraticCurveTo(450, 212, 485, 150); c.lineTo(420, 170); c.closePath();
    }, '#C8493A');
    // 船舱：米黄墙 + 青瓦顶
    paperPath(g, (c) => { c.beginPath(); c.rect(150, 110, 210, 62); }, '#F2E3BC');
    paperPath(g, (c) => {
      c.beginPath(); c.moveTo(130, 112); c.lineTo(180, 72); c.lineTo(330, 72); c.lineTo(380, 112); c.closePath();
    }, '#3E6F78');
    // 舱窗
    g.fillStyle = '#7FB7C2';
    for (let i = 0; i < 4; i++) g.fillRect(170 + i * 46, 126, 30, 28);
    // 船头小旗
    paperPath(g, (c) => { c.beginPath(); c.moveTo(450, 160); c.lineTo(450, 90); c.lineTo(490, 105); c.lineTo(450, 118); c.closePath(); }, '#E9B13C', 5);
    // 船身金线
    g.strokeStyle = '#E9B13C'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(70, 186); g.quadraticCurveTo(100, 196, 150, 197); g.lineTo(370, 197); g.stroke();
  });
}

function hullTexture(THREE, scale) {
  const W = 512 * scale; const H = 160 * scale;
  return makeTex(THREE, W, H, (g) => {
    g.scale(scale, scale);
    paperPath(g, (c) => {
      c.beginPath(); c.moveTo(20, 80); c.quadraticCurveTo(110, 20, 260, 20);
      c.quadraticCurveTo(430, 20, 492, 80); c.quadraticCurveTo(430, 140, 260, 140);
      c.quadraticCurveTo(110, 140, 20, 80); c.closePath();
    }, '#8F3A2F', 10);
    g.fillStyle = '#C8493A';
    g.fillRect(120, 58, 280, 44);
  });
}

function wakeTexture(THREE) {
  return makeTex(THREE, 256, 128, (g, w, h) => {
    const gr = g.createLinearGradient(w, 0, 0, 0); // 右（船尾）浓，向左（远处）淡
    gr.addColorStop(0, 'rgba(255,255,255,0.75)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(w, h / 2 - 6); g.lineTo(0, 6); g.lineTo(0, h - 6); g.lineTo(w, h / 2 + 6); g.closePath(); g.fill();
  });
}

export function createBoat({ THREE, scene, lonLatToWorld, sampleElevation, isMobile = false, dataUrl = './map-water.json' }) {
  const group = new THREE.Group();
  group.visible = false;
  group.renderOrder = 20;
  scene.add(group);

  const ts = isMobile ? 0.5 : 1;
  const common = { transparent: true, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 };

  const hull = new THREE.Mesh(new THREE.PlaneGeometry(BOAT_LEN, BOAT_LEN * 0.31), new THREE.MeshBasicMaterial({ map: hullTexture(THREE, ts), ...common }));
  hull.rotation.x = -Math.PI / 2;
  const side = new THREE.Mesh(new THREE.PlaneGeometry(BOAT_LEN, BOAT_LEN * 0.5), new THREE.MeshBasicMaterial({ map: sideTexture(THREE, ts), alphaTest: 0.05, ...common }));
  side.position.y = BOAT_LEN * 0.25;
  const wakeLen = BOAT_LEN * (isMobile ? 1.6 : 2.4);
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(wakeLen, BOAT_LEN * 0.42), new THREE.MeshBasicMaterial({ map: wakeTexture(THREE), ...common }));
  wake.rotation.x = -Math.PI / 2;
  wake.position.set(-BOAT_LEN * 0.5 - wakeLen * 0.5 + 0.01, -0.004, 0);
  const boat = new THREE.Group(); // 摇摆层
  boat.add(hull, side);
  const holder = new THREE.Group(); // 位置 + 朝向层
  holder.add(wake, boat);
  holder.traverse((o) => { o.renderOrder = 20; });
  group.add(holder);

  let pts = null; // 路径点
  let cum = null; // 累计长度
  let total = 0;
  let dist = 0;
  let dir = 1;
  let heading = 0;
  let headingInit = false;

  fetch(dataUrl).then((r) => r.json()).then((data) => {
    const l = data.line && data.line[0] && data.line[0][1];
    if (!l || l.length < 4) return;
    const raw = [];
    for (let i = 0; i < l.length; i += 2) {
      const w = lonLatToWorld(data.o[0] + l[i] / data.k, data.o[1] + l[i + 1] / data.k);
      raw.push({ x: w.x, z: w.z });
    }
    pts = raw;
    cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
    total = cum[cum.length - 1];
    dist = total * 0.5;
  }).catch(() => {});

  function at(d) {
    let i = 1;
    while (i < cum.length - 1 && cum[i] < d) i++;
    const seg = cum[i] - cum[i - 1] || 1;
    const t = Math.min(1, Math.max(0, (d - cum[i - 1]) / seg));
    const a = pts[i - 1]; const b = pts[i];
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, dx: b.x - a.x, dz: b.z - a.z };
  }

  function update(dt, time, { zoom, tx, tz }) {
    if (!pts) return;
    const zf = Math.min(1, Math.max(0, (zoom - SHOW_ZOOM) / (FULL_ZOOM - SHOW_ZOOM)));
    // 先算位置，再判断镜头是否靠近；不可见时只推进位置，几乎零开销
    dist += SPEED * dir * Math.min(dt, 0.1);
    if (dist > total) { dist = total; dir = -1; }
    if (dist < 0) { dist = 0; dir = 1; }
    const p = at(dist);
    const near = Math.hypot(p.x - tx, p.z - tz) < NEAR_DIST;
    group.visible = zf > 0 && near;
    if (!group.visible) return;

    const target = Math.atan2(-p.dz * dir, p.dx * dir); // 船头朝前进方向（局部 +x）
    if (!headingInit) { heading = target; headingInit = true; }
    let dh = target - heading;
    dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    heading += dh * Math.min(1, dt * 1.2); // 掉头慢慢转
    holder.rotation.y = heading;

    const bob = Math.sin(time * 1.6) * 0.0025;
    holder.position.set(p.x, sampleElevation(p.x, p.z) + WATER_LIFT + bob, p.z);
    boat.rotation.x = Math.sin(time * 1.15 + 1.3) * 0.045; // 左右微摇
    boat.rotation.z = Math.sin(time * 0.9) * 0.025;        // 前后微点
    const s = 0.6 + 0.4 * zf;
    holder.scale.setScalar(s);
    const op = zf;
    hull.material.opacity = side.material.opacity = wake.material.opacity = op;
  }

  return { group, update };
}

// DooL 도트 공방 — 레이어별 스프라이트 PNG 편집기
// 원본: NEWMINJUN/HotelOfTheDead tools/pixelrig/paint/app.js (유민준). 캔버스·도구·팔레트 부분을 가져와
// GAIN-Z(tools/dot-studio)를 거쳐 DooL 규격(캐릭터 24×32 레이어 + 펫 20×20, 기준색 치환 미리보기)에 맞게 옮겼다.
import { SPRITE_WIDTH as CW, SPRITE_HEIGHT as CH, PET_WIDTH, PET_HEIGHT, LAYER_ORDER, KEY_COLORS, OUTLINE_COLOR, buildSwapTable } from '/pixel/palette.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const CELL = 32;

// 위 탭 순서. 캐릭터 레이어 다음에 펫과 펫 소품을 따로 둔다
const TABS = ['body', 'hair', 'outfit', 'bottom', 'shoes', 'accessory', 'pet', 'pet_accessory', 'furniture', 'wall', 'floor', 'letter'];
const LAYER_LABEL = { body: '몸', hair: '헤어', outfit: '의상', bottom: '하의', shoes: '신발', accessory: '액세서리', pet: '펫', pet_accessory: '펫 소품', furniture: '가구', wall: '벽지', floor: '바닥', letter: '편지지' };
// 캐릭터 레이어 (기준색을 쓰고, 다른 레이어를 겹쳐 본다)
const isCharLayer = (layer) => LAYER_ORDER.includes(layer);
// 가구·벽지·바닥·편지지는 캐릭터·펫과 상관없이 혼자 그린다
const isRoomLayer = (layer) => ['furniture', 'wall', 'floor', 'letter'].includes(layer);
// 그림마다 크기가 다른 레이어 (크기 바꾸기 칸이 보인다)
const isFreeSize = (layer) => ['furniture', 'wall', 'floor'].includes(layer);
// 벽지·바닥 타일 세로 길이 규칙 (앱 screens/home/roomLayout.js의 decorateRoom)
const TILE_PERIOD = { wall: 20, floor: 12 };
// 펫·펫 소품은 캐릭터와 따로 그린다
const isPetLayer = (layer) => layer === 'pet' || layer === 'pet_accessory';
// 레이어마다 캔버스 크기 (펫 20×20, 펫 소품은 16×10 칸에 그리고 저장할 때 그림 범위만 잘린다)
const PET_ACC_SIZE = [16, 10];
// 가구는 그림마다 크기가 달라서 파일 크기를 따르고 (새 그림은 32×32), 편지지는 96×128
const LAYER_SIZE = { pet: [PET_WIDTH, PET_HEIGHT], pet_accessory: PET_ACC_SIZE, furniture: [32, 32], wall: [8, 20], floor: [32, 12], letter: [96, 128] };
const sizeOf = (layer) => LAYER_SIZE[layer] || [CW, CH];
const spriteSize = (layer, name) => S.sizes[`${layer}/${name}`] || sizeOf(layer);
// 편지지 줄칸 규칙 (frontend/src/pixel/letterPaper.js와 같은 값)
const LETTER = { top: 28, band: 8, bottom: 100, textX: 9, textRight: 87 };
let [W, H] = sizeOf('body');
// 목록에 같이 보여 줄 이름 (파일명은 영문)
const NICK = {
  'body/FEMALE': '여자', 'body/MALE': '남자',
  'pet/PENG': '펭', 'pet/HAM': '햄찌', 'pet/OTTER': '달수', 'pet/REDPANDA': '레디', 'pet/HEDGEHOG': '도치', 'pet/CAPY': '바라',
};
const nameLabel = (layer, name) => (NICK[`${layer}/${name}`] ? `${NICK[`${layer}/${name}`]} · ${name}` : name);
const pvSelectId = (layer) => 'pv' + layer[0].toUpperCase() + layer.slice(1);

// 미리보기에서 레이어마다 그림을 고르는 칸 (레이어가 늘어도 자동으로 생김)
for (const layer of [...LAYER_ORDER, 'pet']) {
  const label = document.createElement('label');
  label.textContent = `${LAYER_LABEL[layer] || layer} `;
  const sel = document.createElement('select'); sel.id = pvSelectId(layer);
  label.appendChild(sel);
  $('#pvLayerSelects').appendChild(label);
}
const KEY_LABEL = {
  SKIN: '피부', SKIN_SHADOW: '피부 그림자',
  HAIR: '헤어', HAIR_LIGHT: '헤어 밝음', HAIR_DARK: '헤어 그림자',
  OUTFIT: '의상', OUTFIT_DARK: '의상 그림자', OUTFIT_LINE: '의상 선',
};
const FIXED_COLORS = [
  OUTLINE_COLOR, '#3a2622', '#fea396', '#c76a6a', '#ffffff',   // 외곽선, 눈, 볼, 입, 흰색
  '#2d5874', '#27405c',   // 반바지, 반바지 그림자
];

// ---------- 상태 ----------
const S = {
  sprites: {}, sizes: {}, layer: 'body', name: null,   // sizes: 크기가 그림마다 다른 레이어의 그림 크기 ('furniture/BED' -> [w, h])
  room: null,   // 가구 미리보기에 까는 방 그림 (Image)
  grid: blank(), saved: null,
  tool: 'pen', mirror: false, others: true, showGrid: true,
  color: KEY_COLORS.SKIN.color, recent: [],
  zoom: 18, pan: { x: 0, y: 0 },
  undo: [], redo: [],
  sel: null,    // 선택 영역 { x, y, w, h, float, base }. float가 있으면 떼어 낸 칸이 base 위에 떠 있는 상태
  clip: null,   // 복사한 칸 { x, y, g } (스프라이트·레이어를 바꿔도 유지)
  others_cache: {},   // `${layer}/${name}` -> grid
  // 미리보기에 겹칠 기본 스프라이트 (편집하면 그 스프라이트로 바뀜)
  petAnchors: { anchors: {}, accessory: {}, offsets: {} },   // 펫 단계별 머리·목 자리, 소품마다 씌우는 자리 (서버가 앱 코드에서 읽어 줌)
  accAnchor: 'neck',   // 지금 그리는 펫 소품을 씌우는 자리 (앱에 등록된 소품이면 그 값)
  pv: { body: 'FEMALE', outfit: 'TEE_FEMALE', hair: 'BOB', pet: 'PENG',
        skinColor: '#FFD6B0', hairColor: '#794B36', outfitColor: '#FFFFFF' },
};
function blank(w = W, h = H) { return Array.from({ length: h }, () => Array(w).fill(null)); }
const clone = (g) => g.map((r) => [...r]);
const same = (a, b) => a.every((row, y) => row.every((c, x) => c === b[y][x]));
const isDirty = () => !S.saved || !same(S.grid, S.saved);

// ---------- 색 ----------
const hex2 = (n) => n.toString(16).padStart(2, '0');
const lum = (c) => { const n = parseInt(c.slice(1), 16); return (n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11; };
const norm = (c) => c.toLowerCase();
const mixHex = (a, b, t) => '#' + [1, 3, 5].map((i) => hex2(Math.round(parseInt(a.slice(i, i + 2), 16) + (parseInt(b.slice(i, i + 2), 16) - parseInt(a.slice(i, i + 2), 16)) * t))).join('');
const lighter = (c) => mixHex(c, '#fff4e0', 0.2);
const darker = (c) => mixHex(c, '#1a1020', 0.2);

function rgbaToGrid(rgba, w, h) {
  const g = blank(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (rgba[i + 3] >= 128) g[y][x] = '#' + hex2(rgba[i]) + hex2(rgba[i + 1]) + hex2(rgba[i + 2]);
  }
  return g;
}
// 크기는 격자에서 읽는다 (펫 20×20 · 캐릭터 24×32)
function gridToRGBA(g) {
  const w = g[0].length;
  const out = new Uint8ClampedArray(w * g.length * 4);
  g.forEach((row, y) => row.forEach((c, x) => {
    if (!c) return;
    const n = parseInt(c.slice(1), 16), i = (y * w + x) * 4;
    out[i] = n >> 16; out[i + 1] = (n >> 8) & 255; out[i + 2] = n & 255; out[i + 3] = 255;
  }));
  return out;
}
function b64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function pngUrlToGrid(url, w, h) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const cx = c.getContext('2d'); cx.drawImage(img, 0, 0);
      resolve(rgbaToGrid(cx.getImageData(0, 0, w, h).data, w, h));
    };
    img.onerror = reject;
    img.src = url;
  });
}

// ---------- 서버 ----------
async function api(path, opts) {
  const r = await fetch(path, opts);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || r.statusText);
  return j;
}
setInterval(() => fetch('/api/ping').catch(() => {}), 2000);
fetch('/api/ping');

async function loadGrid(layer, name) {
  const key = `${layer}/${name}`;
  if (S.others_cache[key]) return S.others_cache[key];
  const [w, h] = spriteSize(layer, name);
  const g = await pngUrlToGrid(`/api/sprite/${layer}/${name}?t=${Date.now()}`, w, h).catch(() => blank(w, h));
  S.others_cache[key] = g;
  return g;
}

// ---------- 알림 ----------
function toast(msg, kind = '', ms = 2600) {
  const t = document.createElement('div'); t.className = 'toast ' + kind; t.textContent = msg;
  $('#toasts').appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 260); }, ms);
}

// ---------- 그림 캔버스 ----------
const paint = $('#paint'), pctx = paint.getContext('2d');
const wrap = $('#canvasWrap'), area = $('#canvasArea'), cursor = $('#cursor');

function drawCell(ctx, x, y, c) { ctx.fillStyle = c; ctx.fillRect(x * CELL, y * CELL, CELL, CELL); }
function drawPaint() {
  pctx.clearRect(0, 0, paint.width, paint.height);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) drawCell(pctx, x, y, (x + y) % 2 ? '#e9ebf0' : '#dfe2e8');
  // 다른 레이어: 실제 색으로 아래/위에 깔아서 맥락을 보여줌 (펫은 혼자 그림)
  if (S.others && isCharLayer(S.layer)) {
    const table = buildSwapTable(S.pv);
    const swap = (c) => { const n = parseInt(c.slice(1), 16); const k = `${n >> 16},${(n >> 8) & 255},${n & 255}`; const s = table.get(k); return s ? `rgb(${s[0]},${s[1]},${s[2]})` : c; };
    for (const layer of LAYER_ORDER) {
      if (layer === S.layer) { pctx.globalAlpha = 1; S.grid.forEach((row, y) => row.forEach((c, x) => c && drawCell(pctx, x, y, c))); continue; }
      const name = S.pv[layer]; const g = name && S.others_cache[`${layer}/${name}`];
      if (!g) continue;
      pctx.globalAlpha = LAYER_ORDER.indexOf(layer) < LAYER_ORDER.indexOf(S.layer) ? 0.55 : 0.3;
      g.forEach((row, y) => row.forEach((c, x) => c && drawCell(pctx, x, y, swap(c))));
    }
    pctx.globalAlpha = 1;
  } else {
    S.grid.forEach((row, y) => row.forEach((c, x) => c && drawCell(pctx, x, y, c)));
  }
  if (S.showGrid) {
    pctx.fillStyle = 'rgba(0,0,0,.07)';
    for (let x = 1; x < W; x++) pctx.fillRect(x * CELL - 1, 0, 2, H * CELL);
    for (let y = 1; y < H; y++) pctx.fillRect(0, y * CELL - 1, W * CELL, 2);
    pctx.fillStyle = 'rgba(45,91,255,.25)';
    pctx.fillRect(W / 2 * CELL - 1, 0, 2, H * CELL);
  }
  // 편지지: 머리·꼬리 경계와, 늘릴 때 반복되는 첫 줄칸 묶음, 글씨 자리를 표시
  if (S.layer === 'letter') {
    pctx.fillStyle = 'rgba(45,91,255,.10)';
    pctx.fillRect(0, LETTER.top * CELL, W * CELL, LETTER.band * CELL);
    pctx.fillStyle = 'rgba(45,91,255,.6)';
    for (const y of [LETTER.top, LETTER.bottom]) pctx.fillRect(0, y * CELL - 2, W * CELL, 4);
    pctx.fillStyle = 'rgba(255,120,60,.45)';
    for (const x of [LETTER.textX, LETTER.textRight]) pctx.fillRect(x * CELL - 1, LETTER.top * CELL, 2, (LETTER.bottom - LETTER.top) * CELL);
  }
  if (S.sel) {
    const { x, y, w, h } = S.sel;
    pctx.save();
    pctx.lineWidth = 3;
    pctx.fillStyle = 'rgba(45,91,255,.08)'; pctx.fillRect(x * CELL, y * CELL, w * CELL, h * CELL);
    pctx.strokeStyle = '#fff'; pctx.strokeRect(x * CELL + 1.5, y * CELL + 1.5, w * CELL - 3, h * CELL - 3);
    pctx.setLineDash([8, 6]); pctx.strokeStyle = '#2d5bff'; pctx.strokeRect(x * CELL + 1.5, y * CELL + 1.5, w * CELL - 3, h * CELL - 3);
    pctx.restore();
  }
}

function applyZoom(animate = true) {
  wrap.classList.toggle('no-anim', !animate);
  paint.style.width = W * S.zoom + 'px';
  paint.style.height = H * S.zoom + 'px';
  wrap.style.transform = `translate(${S.pan.x}px, ${S.pan.y}px)`;
  cursor.style.width = cursor.style.height = S.zoom + 'px';
  $('#zLabel').textContent = Math.round(S.zoom / 18 * 100) + '%';
}
function fitZoom() {
  const r = area.getBoundingClientRect();
  S.zoom = Math.max(2, Math.floor(Math.min((r.height - 90) / H, (r.width - 120) / W)));   // 편지지처럼 큰 그림도 한 화면에 들어오게
  S.pan = { x: 0, y: 0 };
  applyZoom();
}
function setZoom(z, cx, cy) {
  const old = S.zoom;
  S.zoom = Math.max(2, Math.min(56, z));
  if (cx !== undefined) {
    const r = area.getBoundingClientRect();
    const ox = cx - (r.left + r.width / 2) - S.pan.x, oy = cy - (r.top + r.height / 2) - S.pan.y;
    S.pan.x -= ox * (S.zoom / old - 1); S.pan.y -= oy * (S.zoom / old - 1);
  }
  applyZoom();
}
function cellAt(e, clamp = true) {
  const r = paint.getBoundingClientRect();
  const x = Math.floor((e.clientX - r.left) / r.width * W), y = Math.floor((e.clientY - r.top) / r.height * H);
  if (!clamp) return { x, y };
  return x >= 0 && x < W && y >= 0 && y < H ? { x, y } : null;
}
function moveCursor(c) {
  if (!c) { cursor.classList.remove('show'); return; }
  cursor.classList.add('show');
  cursor.style.transform = `translate(${c.x * S.zoom}px, ${c.y * S.zoom}px)`;
}

// ---------- 그리기 ----------
function pushUndo() {
  S.undo.push(clone(S.grid));
  if (S.undo.length > 120) S.undo.shift();
  S.redo = [];
  updateUndoButtons();
}
function setPx(g, x, y, c) {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  g[y][x] = c;
  if (S.mirror) g[y][W - 1 - x] = c;
}
function line(g, a, b, c) {
  let { x: x0, y: y0 } = a; const { x: x1, y: y1 } = b;
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    setPx(g, x0, y0, c);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}
function flood(g, x, y, c) {
  const target = g[y][x]; if (target === c) return;
  const st = [[x, y]];
  while (st.length) {
    const [px, py] = st.pop();
    if (px < 0 || px >= W || py < 0 || py >= H || g[py][px] !== target) continue;
    g[py][px] = c;
    st.push([px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1]);
  }
}
// 그림 전체를 (dx, dy)칸 옮긴 새 격자. 밖으로 나간 칸은 버린다
function shifted(g, dx, dy) {
  const out = blank();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const nx = x + dx, ny = y + dy;
    if (g[y][x] && nx >= 0 && nx < W && ny >= 0 && ny < H) out[ny][nx] = g[y][x];
  }
  return out;
}
const cutsOff = (g, dx, dy) => g.some((row, y) => row.some((c, x) => c && (x + dx < 0 || x + dx >= W || y + dy < 0 || y + dy >= H)));
function nudge(dx, dy) {
  if (!S.name) return;
  if (cutsOff(S.grid, dx, dy)) { toast('가장자리에 닿아서 더 옮기면 잘려요. 이동 도구(V)로 드래그하면 옮길 수 있어요'); return; }
  pushUndo(); S.grid = shifted(S.grid, dx, dy); changed();
}

// ---------- 선택 영역 · 복사 붙여넣기 ----------
const clampCell = (c) => ({ x: Math.max(0, Math.min(W - 1, c.x)), y: Math.max(0, Math.min(H - 1, c.y)) });
const rectOf = (a, b) => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x) + 1, h: Math.abs(a.y - b.y) + 1, float: null, base: null });
const selContains = (c) => { const r = S.sel; return r && c.x >= r.x && c.x < r.x + r.w && c.y >= r.y && c.y < r.y + r.h; };
const extract = (g, r) => Array.from({ length: r.h }, (_, j) => Array.from({ length: r.w }, (_, i) => g[r.y + j]?.[r.x + i] ?? null));
function stamp(base, float, x, y) {
  const out = clone(base);
  float.forEach((row, j) => row.forEach((c, i) => { if (c && x + i >= 0 && x + i < W && y + j >= 0 && y + j < H) out[y + j][x + i] = c; }));
  return out;
}
// 선택한 칸을 떼어 내서 띄운다. 띄운 동안은 캔버스 밖으로 나갔다 돌아와도 잘리지 않음
function lift() {
  const r = S.sel; if (r.float) return;
  r.float = extract(S.grid, r); r.base = clone(S.grid);
  for (let j = 0; j < r.h; j++) for (let i = 0; i < r.w; i++) r.base[r.y + j][r.x + i] = null;
}
function moveSel(x, y) { S.sel.x = x; S.sel.y = y; S.grid = stamp(S.sel.base, S.sel.float, x, y); changed(); }
function deselect() { if (!S.sel) return; S.sel = null; drawPaint(); }
function copySel(cut = false) {
  if (!S.name) return;
  const r = S.sel || { x: 0, y: 0, w: W, h: H };
  const g = r.float ? clone(r.float) : extract(S.grid, r);
  if (!g.flat().some(Boolean)) { toast('선택한 곳이 비어 있어요'); return; }
  S.clip = { x: r.x, y: r.y, g };
  if (cut && S.sel) { deleteSel(); toast('잘라냈어요. Ctrl+V로 붙여넣으세요'); return; }
  toast(S.sel ? `복사했어요 (${r.w}×${r.h})` : '선택 영역이 없어서 그림 전체를 복사했어요');
}
function deleteSel() {
  if (!S.name || !S.sel) return;
  pushUndo(); lift();
  S.grid = S.sel.base; S.sel = null; changed();
}
function paste() {
  if (!S.name) return;
  if (!S.clip) { toast('먼저 Ctrl+C로 복사하세요'); return; }
  pushUndo();
  const { x, y, g } = S.clip;
  S.sel = { x, y, w: g[0].length, h: g.length, float: clone(g), base: clone(S.grid) };
  setTool('move');
  moveSel(x, y);
  toast('붙여넣었어요. 드래그나 방향키로 옮기고 Esc로 내려놓으세요');
}
function selectAll() { if (!S.name) return; S.sel = rectOf({ x: 0, y: 0 }, { x: W - 1, y: H - 1 }); setTool('select'); drawPaint(); }

function changed() {
  S.others_cache[`${S.layer}/${S.name}`] = S.grid;
  drawPaint(); renderUsed(); renderStatus(); renderListThumb(); drawPreview();
}

let stroke = null, panDrag = null, moveDrag = null, selDrag = null, selMove = null, spaceDown = false, lastPt = null;
area.addEventListener('contextmenu', (e) => e.preventDefault());
area.addEventListener('pointerdown', (e) => {
  if (!S.name) { toast('왼쪽에서 스프라이트를 고르거나 추가하세요'); return; }
  if (e.button === 1 || spaceDown) {
    panDrag = { x: e.clientX, y: e.clientY, px: S.pan.x, py: S.pan.y };
    area.classList.add('panning'); wrap.classList.add('no-anim'); area.setPointerCapture(e.pointerId); return;
  }
  if (e.button === 0 && !e.altKey && (S.tool === 'move' || S.tool === 'select')) {
    const p = cellAt(e, false);
    if (S.sel && (S.tool === 'move' || selContains(p))) {
      // 선택 영역 옮기기 (이동 도구는 어디를 잡아도, 선택 도구는 영역 안을 잡으면)
      pushUndo(); lift();
      selMove = { start: p, ox: S.sel.x, oy: S.sel.y, moved: false };
    } else if (S.tool === 'select') {
      const a = clampCell(p);
      selDrag = { a, moved: false }; S.sel = rectOf(a, a); drawPaint();
    } else {
      // 선택이 없으면 그림 전체를 옮긴다. 드래그하는 동안은 원본(base)에서 옮긴 결과를 보여 줘서, 밖으로 나갔다 돌아와도 잘리지 않는다
      pushUndo();
      moveDrag = { base: clone(S.grid), start: p, dx: 0, dy: 0 };
    }
    area.setPointerCapture(e.pointerId); return;
  }
  const c = cellAt(e); if (!c) return;
  if (S.sel && !e.altKey && S.tool !== 'picker') S.sel = null;   // 그리기 시작하면 떠 있던 선택은 그 자리에 내려놓음
  const g = S.grid;
  const tool = e.button === 2 ? 'eraser' : e.altKey ? 'picker' : S.tool;
  if (tool === 'picker') { if (g[c.y][c.x]) pickColor(g[c.y][c.x]); return; }
  pushUndo();
  if (tool === 'fill') { flood(g, c.x, c.y, S.color); changed(); addRecent(S.color); return; }
  const col = tool === 'eraser' ? null : S.color;
  if (e.shiftKey && lastPt) line(g, lastPt, c, col); else setPx(g, c.x, c.y, col);
  if (col) addRecent(col);
  stroke = { col, last: c }; lastPt = c;
  area.setPointerCapture(e.pointerId);
  changed();
});
area.addEventListener('pointermove', (e) => {
  if (panDrag) { S.pan.x = panDrag.px + e.clientX - panDrag.x; S.pan.y = panDrag.py + e.clientY - panDrag.y; applyZoom(false); return; }
  if (selDrag) {
    const b = clampCell(cellAt(e, false));
    if (b.x !== selDrag.a.x || b.y !== selDrag.a.y) selDrag.moved = true;
    S.sel = rectOf(selDrag.a, b); drawPaint(); moveCursor(null); return;
  }
  if (selMove) {
    const p = cellAt(e, false), x = selMove.ox + p.x - selMove.start.x, y = selMove.oy + p.y - selMove.start.y;
    if (x !== S.sel.x || y !== S.sel.y) { selMove.moved = true; moveSel(x, y); }
    moveCursor(null); return;
  }
  if (moveDrag) {
    const p = cellAt(e, false), dx = p.x - moveDrag.start.x, dy = p.y - moveDrag.start.y;
    if (dx !== moveDrag.dx || dy !== moveDrag.dy) { moveDrag.dx = dx; moveDrag.dy = dy; S.grid = shifted(moveDrag.base, dx, dy); changed(); }
    moveCursor(null); return;
  }
  const c = cellAt(e); moveCursor(c);
  if (stroke && c && (c.x !== stroke.last.x || c.y !== stroke.last.y)) {
    line(S.grid, stroke.last, c, stroke.col); stroke.last = c; lastPt = c; changed();
  }
});
const endStroke = () => {
  stroke = null;
  if (panDrag) { panDrag = null; area.classList.remove('panning'); }
  if (moveDrag) {
    if (!moveDrag.dx && !moveDrag.dy) { S.undo.pop(); updateUndoButtons(); }   // 안 움직였으면 되돌리기 기록도 남기지 않음
    else if (cutsOff(moveDrag.base, moveDrag.dx, moveDrag.dy)) toast('캔버스 밖으로 나간 칸은 잘렸어요 (Ctrl+Z로 되돌리기)');
    moveDrag = null;
  }
  if (selDrag) { if (!selDrag.moved) deselect(); selDrag = null; }   // 드래그 없이 클릭만 하면 선택 해제
  if (selMove) { if (!selMove.moved) { S.undo.pop(); updateUndoButtons(); } selMove = null; }
};
area.addEventListener('pointerup', endStroke);
area.addEventListener('pointercancel', endStroke);
area.addEventListener('pointerleave', () => moveCursor(null));
area.addEventListener('wheel', (e) => { e.preventDefault(); setZoom(Math.round(S.zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15)), e.clientX, e.clientY); }, { passive: false });

function undo(redo = false) {
  const from = redo ? S.redo : S.undo, to = redo ? S.undo : S.redo;
  if (!from.length) return;
  to.push(clone(S.grid));
  S.sel = null;
  S.grid = from.pop();
  changed(); updateUndoButtons();
}
function updateUndoButtons() { $('#tUndo').disabled = !S.undo.length; $('#tRedo').disabled = !S.redo.length; }

// ---------- 도구 · 색 ----------
function setTool(t) {
  S.tool = t;
  area.classList.toggle('moving', t === 'move');
  $$('.tool[data-tool]').forEach((b) => b.classList.toggle('on', b.dataset.tool === t));
}
function toggle(key, btn) {
  S[key] = !S[key]; $(btn).classList.toggle('on', S[key]);
  drawPaint();
}
function pickColor(c, fromUser = true) {
  S.color = norm(c);
  $('#curSwatch').style.background = c;
  $('#colorInput').value = S.color;
  $('#hexInput').value = S.color.toUpperCase();
  $$('.sw').forEach((s) => s.classList.toggle('on', s.dataset.c === S.color));
  $$('.key').forEach((k) => k.classList.toggle('on', k.dataset.c === S.color));
  if (fromUser && S.tool !== 'pen' && S.tool !== 'fill') setTool('pen');
}
function addRecent(c) {
  c = norm(c);
  if (S.recent[0] === c) return;
  S.recent = [c, ...S.recent.filter((x) => x !== c)].slice(0, 12);
  renderSwatches($('#recentColors'), S.recent);
}
function swatch(c) {
  c = norm(c);
  const b = document.createElement('button'); b.className = 'sw' + (c === S.color ? ' on' : '');
  b.style.background = c; b.dataset.c = c; b.title = c.toUpperCase();
  b.onclick = () => pickColor(c);
  return b;
}
function renderSwatches(el, colors) {
  el.innerHTML = '';
  if (!colors.length) { el.innerHTML = '<span class="empty">아직 없음</span>'; return; }
  colors.forEach((c) => el.appendChild(swatch(c)));
}
function renderKeys() {
  const box = $('#keyColors'); box.innerHTML = '';
  // 현재 레이어에 맞는 기준색을 먼저
  const prefer = { body: 'SKIN', hair: 'HAIR', outfit: 'OUTFIT' }[S.layer];
  const entries = Object.entries(KEY_COLORS).sort(([a], [b]) => (b.startsWith(prefer || '~') - a.startsWith(prefer || '~')));
  for (const [key, def] of entries) {
    const el = document.createElement('button'); el.className = 'key' + (norm(def.color) === S.color ? ' on' : '');
    el.dataset.c = norm(def.color); el.title = def.color;
    el.innerHTML = `<i style="background:${def.color}"></i><span>${KEY_LABEL[key] || key}</span>`;
    el.onclick = () => pickColor(def.color);
    box.appendChild(el);
  }
}
function renderUsed() {
  const set = new Set(S.grid.flat().filter(Boolean));
  renderSwatches($('#usedColors'), [...set].sort((a, b) => lum(a) - lum(b)));
}

// ---------- 레이어 · 목록 ----------
function renderLayerTabs() {
  const box = $('#layerTabs'); box.innerHTML = '';
  for (const layer of TABS) {
    const b = document.createElement('button'); b.textContent = LAYER_LABEL[layer] || layer; b.classList.toggle('on', layer === S.layer);
    if (isPetLayer(layer)) b.classList.add('pet');
    b.onclick = () => selectLayer(layer);
    box.appendChild(b);
  }
  $('#layerLabel').textContent = LAYER_LABEL[S.layer] || S.layer;
}
function renderList() {
  const ul = $('#sprites'); ul.innerHTML = '';
  for (const name of S.sprites[S.layer] || []) {
    const li = document.createElement('li'); li.classList.toggle('on', name === S.name); li.dataset.name = name;
    const c = document.createElement('canvas');
    const [tw, th] = spriteSize(S.layer, name); sizeThumb(c, tw, th);
    const label = document.createElement('span'); label.textContent = nameLabel(S.layer, name);
    const del = document.createElement('button'); del.className = 'del'; del.textContent = '삭제'; del.title = '파일 삭제';
    del.onclick = (e) => { e.stopPropagation(); removeSprite(name); };
    li.append(c, label, del);
    li.onclick = () => selectSprite(name);
    ul.appendChild(li);
    loadGrid(S.layer, name).then((g) => { sizeThumb(c, g[0].length, g.length); c.getContext('2d').putImageData(new ImageData(gridToRGBA(g), g[0].length, g.length), 0, 0); });
  }
}
function renderListThumb() {
  const li = $(`#sprites li[data-name="${S.name}"]`); if (!li) return;
  const c = li.querySelector('canvas'); sizeThumb(c, W, H);
  c.getContext('2d').putImageData(new ImageData(gridToRGBA(S.grid), W, H), 0, 0);
}
// 목록 그림: 실제 크기로 그리고, 큰 그림(가구·편지지)은 화면에서만 48칸 안으로 줄인다
function sizeThumb(c, w, h) {
  if (c.width !== w) c.width = w;
  if (c.height !== h) c.height = h;
  const k = Math.min(1, 48 / Math.max(w, h));
  c.style.width = Math.round(w * k) + 'px'; c.style.height = Math.round(h * k) + 'px';
}
// 그림 칸 크기를 바꾼다 (가구는 그림마다 크기가 다르다)
function setCanvasSize(w, h) {
  $('#sizeW').value = w; $('#sizeH').value = h;
  if (w === W && h === H) return;
  [W, H] = [w, h];
  paint.width = W * CELL; paint.height = H * CELL;
  fitZoom();
}
// 가구 크기 바꾸기: 아래·가운데를 기준으로 늘리거나 줄인다 (가구는 바닥에 서 있으니까). 되돌리기 기록은 지운다
function resizeSprite() {
  if (!S.name || !isFreeSize(S.layer)) return;
  const w = Number($('#sizeW').value), h = Number($('#sizeH').value);
  if (!(w >= 1 && h >= 1 && w <= 128 && h <= 184)) { toast('크기는 1×1부터 128×184까지예요', 'err'); return; }
  const period = TILE_PERIOD[S.layer];
  if (period && (w > 32 || period % h)) { toast(`${LAYER_LABEL[S.layer]} 무늬는 가로 32칸 이하, 세로는 ${period}의 약수(${[1, 2, 3, 4, 5, 6, 10, 12, 20].filter((n) => period % n === 0).join('·')})로 그려요`, 'err', 4000); return; }
  if (w === W && h === H) return;
  const dx = Math.floor((w - W) / 2), dy = h - H;
  const cut = S.grid.some((row, y) => row.some((c, x) => c && (x + dx < 0 || x + dx >= w || y + dy < 0 || y + dy >= h)));
  if (cut && !window.confirm('줄이면 바깥 그림이 잘려요. 바꿀까요?')) return;
  const g = blank(w, h);
  S.grid.forEach((row, y) => row.forEach((c, x) => { if (c && x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h) g[y + dy][x + dx] = c; }));
  S.sel = null; S.undo = []; S.redo = [];
  setCanvasSize(w, h);
  S.grid = g;
  changed();
  updateUndoButtons();
  toast(S.layer === 'furniture' ? `${w}×${h}로 바꿨어요. 저장하면 앱의 가구 크기도 같이 고쳐져요` : `${w}×${h}로 바꿨어요`);
}
function renderStatus() {
  const el = $('#status');
  if (!S.name) { el.textContent = ''; return; }
  el.textContent = isDirty() ? `${S.layer}/${S.name}.png · 저장 안 됨` : `${S.layer}/${S.name}.png · 저장됨`;
  el.classList.toggle('dirty', isDirty());
}

async function selectLayer(layer) {
  if (!(await confirmDiscard())) return;
  S.layer = layer; S.name = null; S.sel = null; S.saved = null; S.undo = []; S.redo = [];
  [W, H] = sizeOf(layer);
  paint.width = W * CELL; paint.height = H * CELL;
  S.grid = blank();
  $('#keySec').hidden = !isCharLayer(layer);   // 펫·펫 소품·가구·편지지는 사용자 색이 없어서 기준색을 안 씀
  $('#accAnchorRow').hidden = layer !== 'pet_accessory';
  $('#sizeRow').hidden = !isFreeSize(layer);
  $('#pvLayerSelects').hidden = isRoomLayer(layer);
  $$('.pv-char').forEach((el) => { el.hidden = !isCharLayer(layer); });
  $('#pvNote').hidden = !isRoomLayer(layer);
  $('#pvNote').textContent = {
    furniture: '앱에서 처음 놓는 자리(방 가운데)에 놓아 봐요. 색을 바꿀 수 있는 부분은 frontend/src/pixel/furnitureColors.js에 등록해요',
    wall: '방 윗벽에 반복해서 깔아 봐요 (창문은 그대로). 가로 32칸 이하, 세로는 20의 약수로 그려요',
    floor: '방 바닥에 반복해서 깔아 봐요. 가로 32칸 이하, 세로는 12의 약수로 그려요',
    letter: '줄칸이 9줄일 때 모습이에요. 파란 칸(첫 줄칸 묶음)은 편지가 길어지면 반복되고, 주황 선 사이에 글씨가 들어가요',
  }[layer] || '';
  renderLayerTabs(); renderList(); renderKeys(); renderUsed(); renderStatus(); updateUndoButtons();
  const first = (S.sprites[layer] || [])[0];
  if (first) await selectSprite(first); else drawPaint();
  fitZoom();
  // 기준색이 있는 레이어면 그 기본색을 바로 집어 준다
  const prefer = { body: 'SKIN', hair: 'HAIR', outfit: 'OUTFIT' }[layer];
  if (prefer) pickColor(KEY_COLORS[prefer].color, false);
}
async function selectSprite(name) {
  if (name === S.name) return;
  if (!(await confirmDiscard())) return;
  S.name = name; S.sel = null;
  delete S.others_cache[`${S.layer}/${name}`];
  S.grid = clone(await loadGrid(S.layer, name));
  setCanvasSize(S.grid[0].length, S.grid.length);
  S.saved = clone(S.grid); S.undo = []; S.redo = [];
  // 미리보기도 지금 편집하는 스프라이트로 맞춘다 (펫 소품·가구·편지지는 미리보기 고르는 칸이 따로 없다)
  if (isCharLayer(S.layer) || S.layer === 'pet') { S.pv[S.layer] = name; syncPvSelects(); }
  else if (S.layer === 'pet_accessory') { S.accAnchor = S.petAnchors.accessory[accBase(name)] || S.accAnchor; $('#accAnchor').value = S.accAnchor; }
  renderList(); renderUsed(); renderStatus(); updateUndoButtons(); drawPaint(); drawPreview();
}
async function confirmDiscard() {
  if (!S.name || !isDirty()) return true;
  return window.confirm(`${S.layer}/${S.name}.png 에 저장하지 않은 변경이 있어요. 버릴까요?`);
}

async function save() {
  if (!S.name) return;
  try {
    const r = await api(`/api/sprite/${S.layer}/${S.name}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rgba: b64(new Uint8Array(gridToRGBA(S.grid).buffer)), w: W, h: H }) });
    S.saved = clone(S.grid);
    S.sizes[`${S.layer}/${S.name}`] = [W, H];
    renderStatus();
    toast(`저장했어요 → ${r.file}${r.sizeSynced ? ' (앱의 가구 크기도 고침)' : ''}`, 'ok');
  } catch (e) { toast('저장 실패: ' + e.message, 'err', 4000); }
}
async function addSprite() {
  const name = $('#newName').value.trim().toUpperCase();
  if (!/^[A-Z0-9_]{1,40}$/.test(name)) { toast('이름은 영문 대문자·숫자·_ 만 돼요 (예: PONYTAIL)', 'err'); return; }
  if ((S.sprites[S.layer] || []).includes(name)) { toast('이미 있는 이름이에요', 'err'); return; }
  if (!(await confirmDiscard())) return;
  // 현재 그림을 복제해서 시작 (빈 캔버스보다 빠름)
  const start = S.name ? clone(S.grid) : blank();
  S.sprites[S.layer] = [...(S.sprites[S.layer] || []), name].sort();
  S.others_cache[`${S.layer}/${name}`] = start;
  S.sizes[`${S.layer}/${name}`] = [start[0].length, start.length];
  S.name = null;
  await selectSprite(name);
  S.saved = null;   // 아직 파일 없음
  $('#newName').value = '';
  renderStatus();
  toast(`${name} 추가. 저장하면 파일이 만들어져요`);
}
async function removeSprite(name) {
  if (!window.confirm(`${S.layer}/${name}.png 파일을 지울까요? (git으로 되돌릴 수 있어요)`)) return;
  try {
    await api(`/api/sprite/${S.layer}/${name}`, { method: 'DELETE' });
    S.sprites[S.layer] = S.sprites[S.layer].filter((n) => n !== name);
    delete S.others_cache[`${S.layer}/${name}`];
    if (S.name === name) { S.name = null; S.grid = blank(); S.saved = null; }
    renderList(); renderStatus(); drawPaint();
    toast('지웠어요', 'ok');
  } catch (e) { toast('삭제 실패: ' + e.message, 'err'); }
}

// ---------- 미리보기 (실제 색으로 합성) ----------
const pv = $('#pvCanvas'), pvx = pv.getContext('2d');
pvx.imageSmoothingEnabled = false;
const off = document.createElement('canvas');
const offx = off.getContext('2d');
let pvFrame = 0;
function swapGrid(g, table) {
  const out = gridToRGBA(g);
  for (let i = 0; i < out.length; i += 4) {
    if (!out[i + 3]) continue;
    const s = table.get(`${out[i]},${out[i + 1]},${out[i + 2]}`);
    if (s) { out[i] = s[0]; out[i + 1] = s[1]; out[i + 2] = s[2]; }
  }
  return out;
}
// 펫 소품 탭: 고른 펫 종의 2~5단계에 지금 소품을 씌워 2×2로 보여준다. 놓는 자리는 앱의 accessoryOrigin과 같은 규칙
// head: 소품 맨 아래 줄이 머리 꼭대기 줄에 한 줄 겹침, neck: 소품 맨 위 줄을 목 줄에 맞춤, 가로는 몸 가운데
function accOrigin(kind, level, anchor, w, h) {
  const p = S.petAnchors.anchors[kind]?.[level]?.[anchor];
  if (!p) return null;
  return { x: Math.round(p.x + 0.5 - w / 2), y: anchor === 'head' ? p.y + 1 - h : p.y };
}
// 그림 범위만 (저장하면 이렇게 잘린다)
function cropGrid(g) {
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
  g.forEach((row, y) => row.forEach((c, x) => { if (c) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }));
  return x1 < 0 ? null : g.slice(y0, y1 + 1).map((row) => row.slice(x0, x1 + 1));
}
// 소품 파일 이름 → 이름 · 단계 (RIBBON_3 → RIBBON, 3 / RIBBON → RIBBON, 5)
const accBase = (name) => String(name).replace(/_[2-4]$/, '');
const accLevel = (name) => Number(String(name).match(/_([2-4])$/)?.[1] || 5);
const petKind = () => String(S.pv.pet || 'HAM').replace(/_\d$/, '');
let anchorsDirty = false;
function drawAccessoryPreview() {
  const kind = petKind();
  const base = accBase(S.name || ''), editing = accLevel(S.name || '');
  const scale = 4, cell = 22 * scale;
  ;[2, 3, 4, 5].forEach((level, i) => {
    const name = level === 5 ? kind : `${kind}_${level}`;
    const g = S.others_cache[`pet/${name}`];
    if (!g) { loadGrid('pet', name).then(drawPreview); return; }
    // 지금 그리는 단계는 편집 중인 그림, 다른 단계는 같은 소품의 그 단계 파일 (없으면 비움)
    const accName = level === 5 ? base : `${base}_${level}`;
    let src = level === editing ? S.grid : S.others_cache[`pet_accessory/${accName}`];
    if (!src && base && (S.sprites.pet_accessory || []).includes(accName)) { loadGrid('pet_accessory', accName).then(drawPreview); src = null; }
    const acc = src && cropGrid(src);
    if (level === editing) { pvx.fillStyle = 'rgba(45,91,255,.12)'; pvx.fillRect((i % 2) * (cell + 8), Math.floor(i / 2) * (cell + 24) + 4, cell + 8, cell + 12); }
    const ox = (i % 2) * (cell + 8) + 4, oy = Math.floor(i / 2) * (cell + 24) + 8;
    const put = (grid, x, y) => { const w = grid[0].length, h = grid.length; off.width = w; off.height = h; offx.putImageData(new ImageData(gridToRGBA(grid), w, h), 0, 0); pvx.drawImage(off, x, y, w * scale, h * scale); };
    put(g, ox + scale, oy + 3 * scale);
    const o = acc && accOrigin(kind, level, S.accAnchor, acc[0].length, acc.length);
    // 이 소품·이 펫·이 단계만 더 옮기는 칸 수 (앱의 petAccessoryOffsets.js)
    const d = S.petAnchors.offsets?.[base]?.[kind]?.[level] || { x: 0, y: 0 };
    if (o) put(acc, ox + scale + (o.x + d.x) * scale, oy + 3 * scale + (o.y + d.y) * scale);
    pvx.fillStyle = '#8a8f99'; pvx.font = '11px sans-serif'; pvx.fillText(`${level}단계`, ox + 2, oy + cell + 8);
  });
}
// 가구 탭: 방 그림 가운데(앱에서 처음 놓는 자리)에 지금 가구를 놓아 본다
function drawFurniturePreview() {
  if (!S.room) return;
  const rw = S.room.width, rh = S.room.height;
  const scale = Math.min(pv.width / rw, pv.height / rh);
  const ox = (pv.width - rw * scale) / 2, oy = (pv.height - rh * scale) / 2;
  pvx.drawImage(S.room, ox, oy, rw * scale, rh * scale);
  if (!S.name) return;
  off.width = W; off.height = H;
  offx.putImageData(new ImageData(gridToRGBA(S.grid), W, H), 0, 0);
  const x = Math.round((rw - W) / 2), y = Math.round((rh - H) / 2);
  pvx.drawImage(off, ox + x * scale, oy + y * scale, W * scale, H * scale);
}
// 벽지·바닥 탭: 방 그림의 윗벽(오른쪽 위 구석과 이어진 벽 색 칸) 또는 바닥(134줄부터)에 지금 타일을 반복해서 깐다
const ROOM_WALL = ['#fcfcfc', '#efefef'], ROOM_FLOOR = ['#e3c7a2', '#d2b088', '#c29c70'];
let roomGrid = null;   // 방 그림 칸 색 (처음 한 번 읽는다)
function roomCells() {
  if (roomGrid || !S.room) return roomGrid;
  const c = document.createElement('canvas'); c.width = S.room.width; c.height = S.room.height;
  const cx = c.getContext('2d'); cx.drawImage(S.room, 0, 0);
  roomGrid = rgbaToGrid(cx.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
  return roomGrid;
}
function drawTilePreview() {
  const room = roomCells();
  if (!room || !S.name) return;
  const rw = room[0].length, rh = room.length, out = room.map((r) => [...r]);
  if (S.layer === 'wall') {
    const seen = new Set(), stack = [[rw - 1, 0]];
    while (stack.length) {
      const [x, y] = stack.pop(), k = y * rw + x;
      if (x < 0 || y < 0 || x >= rw || y >= 110 || seen.has(k) || !ROOM_WALL.includes(room[y][x])) continue;
      seen.add(k); out[y][x] = S.grid[y % H][x % W] || room[y][x];
      stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
  } else {
    for (let y = 134; y < rh; y++) for (let x = 0; x < rw; x++) if (ROOM_FLOOR.includes(room[y][x])) out[y][x] = S.grid[(y - 134) % H][x % W] || room[y][x];
  }
  const scale = Math.min(pv.width / rw, pv.height / rh);
  off.width = rw; off.height = rh;
  offx.putImageData(new ImageData(gridToRGBA(out), rw, rh), 0, 0);
  pvx.drawImage(off, (pv.width - rw * scale) / 2, (pv.height - rh * scale) / 2, rw * scale, rh * scale);
}
// 편지지 탭: 줄칸마다 글씨가 들어간 모습 (글씨는 막대로 흉내 낸다)
function drawLetterPreview() {
  if (!S.name) return;
  const scale = Math.min(pv.width / W, pv.height / H);
  const ox = (pv.width - W * scale) / 2, oy = (pv.height - H * scale) / 2;
  off.width = W; off.height = H;
  offx.putImageData(new ImageData(gridToRGBA(S.grid), W, H), 0, 0);
  pvx.drawImage(off, ox, oy, W * scale, H * scale);
  pvx.fillStyle = 'rgba(70,60,80,.75)';
  for (let k = 0; LETTER.top + (k + 1) * LETTER.band <= LETTER.bottom; k++) {
    const len = (LETTER.textRight - LETTER.textX) * (k === 8 ? 0.45 : 0.75 + 0.25 * Math.sin(k * 1.7));
    pvx.fillRect(ox + LETTER.textX * scale, oy + (LETTER.top + k * LETTER.band + 2) * scale, len * scale, 4 * scale);
  }
}
// 캐릭터 탭이면 캐릭터 합성, 펫 탭이면 펫만 크게, 펫 소품 탭이면 펫 단계별로 씌운 모습, 가구·편지지는 위 함수
function drawPreview() {
  pvx.clearRect(0, 0, pv.width, pv.height);
  if (S.layer === 'pet_accessory') { drawAccessoryPreview(); return; }
  if (S.layer === 'furniture') { drawFurniturePreview(); return; }
  if (S.layer === 'letter') { drawLetterPreview(); return; }
  if (S.layer === 'wall' || S.layer === 'floor') { drawTilePreview(); return; }
  const table = buildSwapTable(S.pv);
  const bob = pvFrame % 2;
  const layers = S.layer === 'pet' ? ['pet'] : LAYER_ORDER;
  for (const layer of layers) {
    const name = S.pv[layer]; if (!name) continue;
    const g = layer === S.layer && name === S.name ? S.grid : S.others_cache[`${layer}/${name}`];
    if (!g) { loadGrid(layer, name).then(() => { drawPaint(); drawPreview(); }); continue; }
    const w = g[0].length, h = g.length, scale = layer === 'pet' ? 8 : 7;
    off.width = w; off.height = h;
    offx.putImageData(new ImageData(swapGrid(g, table), w, h), 0, 0);
    pvx.drawImage(off, (pv.width - w * scale) / 2, pv.height - 12 - h * scale - (1 - bob) * scale, w * scale, h * scale);
  }
}
setInterval(() => { pvFrame++; drawPreview(); }, 500);

function syncPvSelects() {
  for (const layer of [...LAYER_ORDER, 'pet']) {
    const sel = $('#' + pvSelectId(layer));
    sel.innerHTML = '';
    const names = [...(S.sprites[layer] || [])];
    if (S.name && layer === S.layer && !names.includes(S.name)) names.push(S.name);
    const none = document.createElement('option'); none.value = ''; none.textContent = '(없음)'; sel.appendChild(none);
    for (const n of names) { const o = document.createElement('option'); o.value = n; o.textContent = nameLabel(layer, n); sel.appendChild(o); }
    sel.value = S.pv[layer] || '';
  }
}
for (const layer of [...LAYER_ORDER, 'pet']) {
  $('#' + pvSelectId(layer)).addEventListener('change', (e) => { S.pv[layer] = e.target.value || null; drawPaint(); drawPreview(); });
}
for (const k of ['skinColor', 'hairColor', 'outfitColor']) {
  $('#pv' + k[0].toUpperCase() + k.slice(1)).addEventListener('input', (e) => { S.pv[k] = e.target.value; drawPaint(); drawPreview(); });
}

// ---------- 입력 ----------
$$('.tool[data-tool]').forEach((b) => b.addEventListener('click', () => setTool(b.dataset.tool)));
$('#tMirror').onclick = () => toggle('mirror', '#tMirror');
$('#tOthers').onclick = () => toggle('others', '#tOthers');
$('#tGrid').onclick = () => toggle('showGrid', '#tGrid');
$('#tUndo').onclick = () => undo(false);
$('#tRedo').onclick = () => undo(true);
$('#tClear').onclick = () => { if (!S.name) return; pushUndo(); S.grid = blank(); changed(); };
$('#zIn').onclick = () => setZoom(Math.round(S.zoom * 1.25));
$('#zOut').onclick = () => setZoom(Math.round(S.zoom / 1.25));
$('#zFit').onclick = fitZoom;
$('#btnSave').onclick = save;
$('#accAnchor').addEventListener('change', (e) => { S.accAnchor = e.target.value; drawPreview(); });
// 자리 옮기기: 지금 소품을, 고른 펫의 파란 칸 단계(지금 그리는 그림의 단계)에서만 한 칸씩 옮긴다
function nudgeAnchor(dx, dy) {
  const kind = petKind(), level = accLevel(S.name || ''), base = accBase(S.name || '');
  if (!base) return;
  const all = S.petAnchors.offsets;
  const o = ((all[base] ??= {})[kind] ??= {})[level] ??= { x: 0, y: 0 };
  o.x += dx; o.y += dy; anchorsDirty = true;
  $('#accAnchorPos').textContent = `${base} · ${kind} ${level}단계: x ${o.x >= 0 ? '+' : ''}${o.x}, y ${o.y >= 0 ? '+' : ''}${o.y}`;
  drawPreview();
}
$$('[data-anchor-move]').forEach((b) => b.addEventListener('click', () => { const [dx, dy] = b.dataset.anchorMove.split(',').map(Number); nudgeAnchor(dx, dy); }));
$('#accAnchorSave').addEventListener('click', async () => {
  try {
    const r = await api('/api/accessory-offsets', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(S.petAnchors.offsets) });
    anchorsDirty = false; toast(`자리를 저장했어요 → ${r.file}`, 'ok');
  } catch (e) { toast('자리 저장 실패: ' + e.message, 'err', 4000); }
});
$('#btnNew').onclick = addSprite;
$('#btnSize').onclick = resizeSprite;
$('#newName').addEventListener('keydown', (e) => { if (e.key === 'Enter') addSprite(); });
$('#colorInput').addEventListener('input', (e) => pickColor(e.target.value));
$('#hexInput').addEventListener('change', (e) => { const v = e.target.value.trim(); if (/^#?[0-9a-fA-F]{6}$/.test(v)) pickColor(v.startsWith('#') ? v : '#' + v); });
$('#btnLighter').onclick = () => pickColor(lighter(S.color));
$('#btnDarker').onclick = () => pickColor(darker(S.color));

window.addEventListener('keydown', (e) => {
  if (e.target.matches('input, select, textarea')) return;
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 's') { e.preventDefault(); save(); return; }
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); undo(e.shiftKey); return; }
  if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); undo(true); return; }
  if (k === ' ') { spaceDown = true; e.preventDefault(); return; }
  const arrow = { arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0] }[k];
  if (arrow) {
    e.preventDefault();
    if (S.sel) { pushUndo(); lift(); moveSel(S.sel.x + arrow[0], S.sel.y + arrow[1]); } else nudge(...arrow);
    return;
  }
  if ((e.ctrlKey || e.metaKey) && k === 'c') { e.preventDefault(); copySel(); return; }
  if ((e.ctrlKey || e.metaKey) && k === 'x') { e.preventDefault(); copySel(true); return; }
  if ((e.ctrlKey || e.metaKey) && k === 'v') { e.preventDefault(); paste(); return; }
  if ((e.ctrlKey || e.metaKey) && k === 'a') { e.preventDefault(); selectAll(); return; }
  if ((e.ctrlKey || e.metaKey) && k === 'd') { e.preventDefault(); deselect(); return; }
  if (k === 'escape') { deselect(); return; }
  if (k === 'delete' || k === 'backspace') { e.preventDefault(); deleteSel(); return; }
  if (k === 'b') setTool('pen'); else if (k === 'e') setTool('eraser'); else if (k === 'f') setTool('fill'); else if (k === 'i') setTool('picker'); else if (k === 'v') setTool('move'); else if (k === 'r') setTool('select');
  else if (k === 'm') toggle('mirror', '#tMirror'); else if (k === 'g') toggle('showGrid', '#tGrid');
  else if (k === 'tab') { e.preventDefault(); toggle('others', '#tOthers'); }
  else if (k === '0') fitZoom(); else if (k === 'w') pickColor(lighter(S.color)); else if (k === 's') pickColor(darker(S.color));
});
window.addEventListener('keyup', (e) => { if (e.key === ' ') spaceDown = false; });
window.addEventListener('resize', fitZoom);
window.addEventListener('beforeunload', (e) => { if (isDirty() || anchorsDirty) { e.preventDefault(); e.returnValue = ''; } });

// ---------- 시작 ----------
(async () => {
  S.sprites = await api('/api/sprites');
  S.sizes = await api('/api/sprite-sizes').catch(() => ({}));
  const room = new Image(); room.onload = () => { S.room = room; drawPreview(); }; room.src = '/api/room';
  S.petAnchors = await api('/api/pet-anchors').catch(() => S.petAnchors);
  renderSwatches($('#fixedColors'), FIXED_COLORS);
  renderSwatches($('#recentColors'), []);
  syncPvSelects();
  await selectLayer('body');
})();

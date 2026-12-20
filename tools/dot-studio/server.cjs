// DooL 도트 공방 — 스프라이트 PNG 편집기 서버 (의존성 없음, Node 18+)
//   실행: node tools/dot-studio/server.cjs   (또는 dot-studio.cmd 더블클릭)
//   브라우저가 자동으로 열리고, 창을 닫으면 서버도 끝난다.
//
// 원본: NEWMINJUN/HotelOfTheDead tools/pixelrig/paint (유민준) → rlatjddms/GAIN-Z tools/dot-studio → DooL로 옮김.
// 규격: 캐릭터 24×32 레이어 PNG, 펫 20×20 PNG + 기준색 팔레트 (frontend/src/pixel/palette.js)
//       펫 소품은 16×10 칸에 그리고, 저장할 때 그림이 있는 범위만 잘라서 저장한다
//       가구는 그림마다 크기가 달라서 보낸 크기 그대로 저장하고, sprites.js의 FURNITURE_SIZE도 같이 고친다
//       벽지·바닥은 방에 반복해서 까는 무늬 타일 (벽지 세로는 20의 약수, 바닥 세로는 12의 약수)
//       편지지는 96×128 (머리·줄칸·꼬리 규칙은 frontend/src/pixel/letterPaper.js)
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { exec } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const WEB = path.join(__dirname, 'web');
const SPRITES = path.join(ROOT, 'frontend', 'src', 'assets', 'sprites');
const PALETTE_JS = path.join(ROOT, 'frontend', 'src', 'pixel', 'palette.js');
const PET_STAGES_JS = path.join(ROOT, 'frontend', 'src', 'pixel', 'petStages.js');
const SPRITES_JS = path.join(ROOT, 'frontend', 'src', 'pixel', 'sprites.js');
const OFFSETS_JS = path.join(ROOT, 'frontend', 'src', 'pixel', 'petAccessoryOffsets.js');
const ROOM_PNG = path.join(ROOT, 'frontend', 'src', 'assets', 'rooms', 'ROOM_WHITE_PLAIN.png');
// 프론트 pixel/palette.js의 LAYER_ORDER와 같은 캐릭터 레이어 + 따로 그리는 펫
// 그 뒤로 캐릭터와 상관없는 가구·벽지·바닥·편지지
const LAYERS = ['body', 'shoes', 'bottom', 'outfit', 'hair', 'accessory', 'pet', 'pet_accessory', 'furniture', 'wall', 'floor', 'letter'];
const SIZE = { pet: [20, 20], pet_accessory: [16, 10], furniture: [32, 32], wall: [8, 20], floor: [32, 12], letter: [96, 128] };   // 나머지는 24×32 (가구·벽지·바닥은 새 그림의 처음 크기)
const FREE = new Set(['furniture', 'wall', 'floor']);   // 그림마다 크기가 다른 레이어 (저장할 때 크기를 같이 보낸다)
const MAX_FREE = [128, 184];   // 방 그림 크기보다 크게는 못 그린다
const CROP = new Set(['pet_accessory']);   // 저장할 때 그림 범위만 잘라 저장하는 레이어
const sizeOf = (layer) => SIZE[layer] || [24, 32];

// ---------- 정적 파일 (디스크에서 매번 읽음: 코드 고치면 새로고침으로 반영) ----------
const STATIC = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  '/app.css': ['app.css', 'text/css; charset=utf-8'],
};

// ---------- PNG 인코더 ----------
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(buf) { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function encodePNG(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// 그림이 있는 범위만 잘라 낸다 (모두 투명하면 null)
function cropRGBA(w, h, rgba) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (rgba[(y * w + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) return null;
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1, out = Buffer.alloc(cw * ch * 4);
  for (let y = 0; y < ch; y++) rgba.copy(out, y * cw * 4, ((y0 + y) * w + x0) * 4, ((y0 + y) * w + x1 + 1) * 4);
  return { w: cw, h: ch, rgba: out };
}

// 펫 소품 미리보기용: 펫 단계별 머리·목 자리(petStages.js의 ANCHORS), 소품마다 씌우는 자리(sprites.js),
// 소품·펫·단계별로 더 옮기는 칸 수(petAccessoryOffsets.js). 모두 저장소 안의 우리 파일이다
function readObject(file, name) {
  const src = fs.readFileSync(file, 'utf8').replace(/\r/g, '');
  const start = src.indexOf(`const ${name}`);
  if (start < 0) return {};
  const end = src.indexOf('\n}\n', start);
  return new Function(src.slice(start, end + 2) + `\nreturn ${name}`)();
}
function petAnchors() {
  const anchors = readObject(PET_STAGES_JS, 'ANCHORS');
  const sprites = fs.readFileSync(SPRITES_JS, 'utf8').replace(/\r/g, '');
  const accessory = {};
  for (const m of sprites.matchAll(/(\w+): \{\n\s+anchor: '(head|neck)'/g)) accessory[m[1]] = m[2];
  const offsets = fs.existsSync(OFFSETS_JS) ? readObject(OFFSETS_JS, 'ACCESSORY_OFFSETS') : {};
  return { anchors, accessory, offsets };
}
// 도트 공방에서 옮긴 보정값을 petAccessoryOffsets.js의 ACCESSORY_OFFSETS에 다시 쓴다 (아래 함수는 그대로)
function writeOffsets(offsets) {
  const num = (v) => { if (!Number.isInteger(v) || v < -20 || v > 20) throw new Error('자리 값이 이상해요'); return v; };
  const name = (n) => { if (!/^[A-Z0-9_]+$/.test(n)) throw new Error('이름이 이상해요'); return n; };
  const lines = ['const ACCESSORY_OFFSETS = {'];
  for (const [key, kinds] of Object.entries(offsets)) {
    lines.push(`  ${name(key)}: {`);
    for (const [kind, levels] of Object.entries(kinds)) {
      const parts = Object.entries(levels).map(([level, o]) => {
        if (!/^[2-5]$/.test(level)) throw new Error('단계가 이상해요');
        return `${level}: { x: ${num(o.x)}, y: ${num(o.y)} }`;
      });
      lines.push(`    ${name(kind)}: { ${parts.join(', ')} },`);
    }
    lines.push('  },');
  }
  lines.push('}');
  const raw = fs.readFileSync(OFFSETS_JS, 'utf8');
  const crlf = raw.includes('\r\n');
  const src = raw.replace(/\r\n/g, '\n');
  const start = src.indexOf('const ACCESSORY_OFFSETS');
  const end = src.indexOf('\n}\n', start) + 2;
  let out = src.slice(0, start) + lines.join('\n') + src.slice(end);
  if (crlf) out = out.replace(/\n/g, '\r\n');
  fs.writeFileSync(OFFSETS_JS, out);
}

// PNG 머리에서 가로·세로만 읽는다
function pngSize(file) {
  const b = fs.readFileSync(file);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}
// 크기가 그림마다 다른 레이어의 그림 크기 { 'furniture/BED': [40, 26] }
function spriteSizes() {
  const out = {};
  for (const layer of FREE) {
    const dir = path.join(SPRITES, layer);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir)) if (f.endsWith('.png')) out[`${layer}/${f.slice(0, -4)}`] = pngSize(path.join(dir, f));
  }
  return out;
}
// 가구 크기가 바뀌면 sprites.js의 FURNITURE_SIZE 줄도 고친다. 등록 안 된 가구면 그대로 두고 false
function syncFurnitureSize(name, w, h) {
  const src = fs.readFileSync(SPRITES_JS, 'utf8');
  const start = src.indexOf('export const FURNITURE_SIZE = {');
  if (start < 0) return false;
  const end = src.indexOf('}', start);
  const block = src.slice(start, end);
  const re = new RegExp(`(\\n\\s+${name}: )\\[\\d+, \\d+\\]`);
  if (!re.test(block)) return false;
  fs.writeFileSync(SPRITES_JS, src.slice(0, start) + block.replace(re, `$1[${w}, ${h}]`) + src.slice(end));
  return true;
}

// ---------- API ----------
const validLayer = (l) => LAYERS.includes(l);
const validName = (n) => /^[A-Z0-9_]{1,40}$/.test(n);
function send(res, code, body, type = 'application/json; charset=utf-8') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    const parts = []; let n = 0;
    req.on('data', (c) => { n += c.length; if (n > 5e6) reject(new Error('too large')); parts.push(c); });
    req.on('end', () => resolve(Buffer.concat(parts).toString('utf8')));
    req.on('error', reject);
  });
}
function listSprites() {
  const out = {};
  for (const layer of LAYERS) {
    const dir = path.join(SPRITES, layer);
    out[layer] = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.png')).map((f) => f.slice(0, -4)).sort() : [];
  }
  return out;
}

let lastPing = Date.now(), pinged = false;
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    const p = decodeURIComponent(url.pathname);
    if (STATIC[p]) return send(res, 200, fs.readFileSync(path.join(WEB, STATIC[p][0])), STATIC[p][1]);
    if (p === '/pixel/palette.js') return send(res, 200, fs.readFileSync(PALETTE_JS), 'text/javascript; charset=utf-8');
    if (p === '/favicon.ico') return send(res, 204, '');
    if (p === '/api/ping') { lastPing = Date.now(); pinged = true; return send(res, 200, { ok: true }); }
    if (p === '/api/info') return send(res, 200, { root: ROOT, sprites: path.relative(ROOT, SPRITES).replace(/\\/g, '/'), layers: LAYERS, sizes: Object.fromEntries(LAYERS.map((l) => [l, sizeOf(l)])) });
    if (p === '/api/sprites') return send(res, 200, listSprites());
    if (p === '/api/sprite-sizes') return send(res, 200, spriteSizes());
    if (p === '/api/room') return send(res, 200, fs.readFileSync(ROOM_PNG), 'image/png');
    if (p === '/api/accessory-offsets' && req.method === 'POST') { writeOffsets(JSON.parse(await readBody(req))); return send(res, 200, { ok: true, file: path.relative(ROOT, OFFSETS_JS).replace(/\\/g, '/') }); }
    if (p === '/api/pet-anchors') return send(res, 200, petAnchors());

    const m = p.match(/^\/api\/sprite\/([a-z_]+)\/([^/]+)$/);
    if (m) {
      const [, layer, name] = m;
      if (!validLayer(layer)) return send(res, 400, { error: '없는 레이어예요' });
      if (!validName(name)) return send(res, 400, { error: '이름은 영문 대문자·숫자·_ 만 돼요 (예: LONG_HAIR)' });
      const file = path.join(SPRITES, layer, `${name}.png`);
      if (req.method === 'GET') {
        if (!fs.existsSync(file)) return send(res, 404, { error: '없는 스프라이트' });
        return send(res, 200, fs.readFileSync(file), 'image/png');
      }
      if (req.method === 'POST') {
        const body = JSON.parse(await readBody(req));
        const rgba = Buffer.from(body.rgba, 'base64');
        const [W, H] = FREE.has(layer) ? [body.w | 0, body.h | 0] : sizeOf(layer);
        if (FREE.has(layer) && (W < 1 || H < 1 || W > MAX_FREE[0] || H > MAX_FREE[1])) return send(res, 400, { error: `크기는 1×1부터 ${MAX_FREE[0]}×${MAX_FREE[1]}까지예요` });
        if (rgba.length !== W * H * 4) return send(res, 400, { error: `크기가 달라요 (${W}×${H} 필요)` });
        fs.mkdirSync(path.dirname(file), { recursive: true });
        if (CROP.has(layer)) {
          const cut = cropRGBA(W, H, rgba);
          if (!cut) return send(res, 400, { error: '빈 그림은 저장할 수 없어요' });
          fs.writeFileSync(file, encodePNG(cut.w, cut.h, cut.rgba));
          return send(res, 200, { ok: true, file: path.relative(ROOT, file).replace(/\\/g, '/'), size: [cut.w, cut.h] });
        }
        fs.writeFileSync(file, encodePNG(W, H, rgba));
        const sizeSynced = layer === 'furniture' && syncFurnitureSize(name, W, H);
        return send(res, 200, { ok: true, file: path.relative(ROOT, file).replace(/\\/g, '/'), sizeSynced });
      }
      if (req.method === 'DELETE') {
        if (fs.existsSync(file)) fs.unlinkSync(file);
        return send(res, 200, { ok: true });
      }
    }
    send(res, 404, { error: 'not found' });
  } catch (e) { send(res, 500, { error: String(e.message || e) }); }
});

function openBrowser(url) {
  const cmd = process.platform === 'win32' ? `start "" "${url}"` : process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`;
  exec(cmd, () => {});
}

const PORT = Number(process.env.DOT_STUDIO_PORT || 5179);
server.listen(PORT, '127.0.0.1', () => {
  const url = `http://127.0.0.1:${server.address().port}/`;
  console.log(`DooL 도트 공방 → ${url}`);
  console.log(`스프라이트 폴더: ${SPRITES}`);
  if (process.argv.includes('--no-open')) return;
  openBrowser(url);
  // 창이 핑을 멈추면(탭을 닫음) 서버도 종료. 처음 창이 뜰 때까지는 1분 기다림
  const started = Date.now();
  setInterval(() => {
    const quiet = Date.now() - lastPing;
    if (pinged ? quiet > 8000 : Date.now() - started > 60000) process.exit(0);
  }, 2000);
});

/* ===== Jogo da Floresta ===== */
const TILE = 32, COLS = 80, ROWS = 60;
const VIEW_W = 960, VIEW_H = 640;
const cv = document.getElementById('c');
cv.width = VIEW_W; cv.height = VIEW_H;
const WORLD_W = COLS*TILE, WORLD_H = ROWS*TILE;
const cam = {x:0,y:0};
const ctx = cv.getContext('2d');

let seed = 42;
function rnd(){ seed = (seed * 16807) % 2147483647; return seed / 2147483647; }

function inLakeTerreno(x, y){
  for (const l of lakes){
    if (Math.hypot((x-l.x)/(l.rx*0.9), (y-l.y)/(l.ry*0.9)) < 1) return true;
  }
  return false;
}

function inLake(x, y, margem){
  const m = margem === undefined ? 0 : margem;
  for (const l of lakes){
    if (l.x-l.rx-m < x && x < l.x+l.rx+m && l.y-l.ry-m < y && y < l.y+l.ry+m){
      if (Math.hypot((x-l.x)/l.rx, (y-l.y)/l.ry) < 1) return true;
    }
  }
  return false;
}

const ground = [];
const greens = ['#4caf50','#47a64c','#52b556','#4aa84f'];
for (let y = 0; y < ROWS; y++) {
  ground[y] = [];
  for (let x = 0; x < COLS; x++) {
    const tufts = [];
    for (let i = 0; i < 3; i++) if (rnd() < 0.5) tufts.push([rnd()*TILE, rnd()*TILE]);
    ground[y][x] = { color: greens[Math.floor(rnd()*greens.length)], tufts };
  }
}

function drawGround(){
  const x0=Math.max(0,Math.floor(cam.x/TILE)), x1=Math.min(COLS,Math.ceil((cam.x+VIEW_W)/TILE));
  const y0=Math.max(0,Math.floor(cam.y/TILE)), y1=Math.min(ROWS,Math.ceil((cam.y+VIEW_H)/TILE));
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const t = ground[y][x];
    ctx.fillStyle = t.color;
    ctx.fillRect(x*TILE, y*TILE, TILE, TILE);
    ctx.strokeStyle = '#2e7d32';
    ctx.lineWidth = 1;
    t.tufts.forEach(([tx,ty])=>{
      const px = x*TILE+tx, py = y*TILE+ty;
      ctx.beginPath();
      ctx.moveTo(px,py); ctx.lineTo(px-2,py-5);
      ctx.moveTo(px,py); ctx.lineTo(px+2,py-5);
      ctx.stroke();
    });
  }
}

function ell(x,y,rx,ry,color,rot){ ctx.fillStyle=color; ctx.beginPath(); ctx.ellipse(x,y,rx,ry,rot||0,0,7); ctx.fill(); }

function drawTree(t){
  const x = t.x, y = t.y, s = t.s, tipo = t.tipo;
  const tons = [['#14501c','#2b7a30'], ['#1b5e20','#2e8b34'], ['#0f4a28','#27804a']];
  const par = tons[t.tom % 3], escuro = par[0], claro = par[1];
  ctx.fillStyle = 'rgba(0,0,0,.25)';
  ctx.beginPath(); ctx.ellipse(x, y+4, 17*s, 7*s, 0, 0, Math.PI*2); ctx.fill();
  if (tipo === 'pinheiro'){
    ctx.fillStyle = '#5a4028';
    ctx.fillRect(x-2.5*s, y-10*s, 5*s, 12*s);
    for (let k=0;k<4;k++){
      const w = (16 - k*3)*s, hh = (16 - k*1.5)*s, base = y - (8 + k*10)*s;
      ctx.fillStyle = k % 2 ? escuro : claro;
      ctx.beginPath();
      ctx.moveTo(x, base - hh);
      ctx.lineTo(x - w, base);
      ctx.lineTo(x + w, base);
      ctx.fill();
    }
    return;
  }
  if (tipo === 'retorcida'){
    ctx.strokeStyle = '#6d4c2f'; ctx.lineWidth = Math.max(2, 5*s);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x-7*s, y-16*s, x-3*s, y-26*s);
    ctx.moveTo(x-3*s, y-16*s);
    ctx.lineTo(x+9*s, y-30*s);
    ctx.stroke();
    ctx.fillStyle = escuro;
    ctx.beginPath(); ctx.ellipse(x-5*s, y-30*s, 12*s, 9*s, 0, 0, 7); ctx.fill();
    ctx.fillStyle = claro;
    ctx.beginPath(); ctx.ellipse(x+11*s, y-34*s, 10*s, 8*s, 0, 0, 7); ctx.fill();
    return;
  }
  if (tipo === 'frondosa'){
    ctx.fillStyle = '#6d4c2f';
    ctx.fillRect(x-5*s, y-16*s, 10*s, 19*s);
    const b2 = [[0,-40,22],[-18,-30,16],[18,-30,16],[0,-24,15]];
    ctx.fillStyle = escuro;
    b2.forEach(([dx,dy,r])=>{ctx.beginPath();ctx.arc(x+dx*s,y+dy*s,r*s,0,7);ctx.fill();});
    ctx.fillStyle = claro;
    b2.forEach(([dx,dy,r])=>{ctx.beginPath();ctx.arc(x+dx*s-3*s,y+dy*s-4*s,r*s*0.7,0,7);ctx.fill();});
    return;
  }
  ctx.fillStyle = '#6d4c2f';
  ctx.fillRect(x-4*s, y-14*s, 8*s, 18*s);
  const b = [[0,-30,16],[-11,-22,13],[11,-22,13]];
  ctx.fillStyle = escuro;
  b.forEach(([dx,dy,r])=>{ctx.beginPath();ctx.arc(x+dx*s,y+dy*s,r*s,0,7);ctx.fill();});
  ctx.fillStyle = claro;
  b.forEach(([dx,dy,r])=>{ctx.beginPath();ctx.arc(x+dx*s-2*s,y+dy*s-3*s,r*s*0.75,0,7);ctx.fill();});
}

const player = { hp: 100, maxHp: 100, str: 40, maxStr: 100, x: WORLD_W/2, y: WORLD_H/2, speed: 110, dir: 'down', step: 0, moving: false };

function drawPlayer(p){
  const x = p.x, y = p.y;
  const walk = p.moving ? Math.sin(p.step*0.35) : 0;
  const leg = walk * 3;
  ctx.fillStyle = 'rgba(0,0,0,.28)';
  ctx.beginPath(); ctx.ellipse(x, y+2, 8, 3.5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#3b2a1a';
  ctx.fillRect(x-5, y-6+leg, 4, 7);
  ctx.fillRect(x+1, y-6-leg, 4, 7);
  ctx.fillStyle = '#6b5a45';
  ctx.fillRect(x-5, y-10, 10, 5);
  ctx.fillStyle = '#7a3b2e';
  ctx.fillRect(x-6, y-20, 12, 12);
  ctx.fillStyle = '#c9a24a';
  ctx.fillRect(x-6, y-12, 12, 2);
  ctx.fillStyle = '#7a3b2e';
  ctx.fillRect(x-8, y-19-leg*0.5, 2, 8);
  ctx.fillRect(x+6, y-19+leg*0.5, 2, 8);
  ctx.fillStyle = '#f0c8a0';
  ctx.fillRect(x-4, y-27, 8, 8);
  ctx.fillStyle = '#5a4a2a';
  ctx.fillRect(x-7, y-28, 14, 2);
  ctx.fillRect(x-4, y-33, 8, 5);
  ctx.fillStyle = '#222';
  if (p.dir === 'down' || p.dir === 'left' || p.dir === 'right') {
    const ox = p.dir==='left' ? -2 : p.dir==='right' ? 2 : 0;
    ctx.fillRect(x-3+ox, y-24, 1.5, 1.5);
    ctx.fillRect(x+1.5+ox, y-24, 1.5, 1.5);
  } else {
    ctx.fillStyle = '#4a3320'; ctx.fillRect(x-4, y-27, 8, 4);
  }
}

const keys = {};
const handled = ['w','a','s','d','Home','PageUp','PageDown','End','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
function keyName(e){ return e.key.length === 1 ? e.key.toLowerCase() : e.key; }
addEventListener('keydown', e => {
  const k = keyName(e);
  if (handled.includes(k)) { keys[k] = true; e.preventDefault(); }
});
addEventListener('keyup', e => { delete keys[keyName(e)]; });
cv.tabIndex = 1; cv.focus(); addEventListener('click', () => cv.focus());
addEventListener('blur', () => { for (const k in keys) delete keys[k]; });

const lakes = [];
for (let i=0;i<7;i++){
  let x,y,tries=0;
  do { x=140+rnd()*(WORLD_W-280); y=160+rnd()*(WORLD_H-320); tries++; }
  while (Math.hypot(x-WORLD_W/2,y-WORLD_H/2)<280 && tries<50);
  const rx = 55 + rnd()*55, ry = rx*(0.6+rnd()*0.35);
  lakes.push({x:x,y:y,rx:rx,ry:ry,ph:rnd()*6,peixes:[]});
  for (let k=0;k<9;k++){
    const a=rnd()*Math.PI*2, r=Math.sqrt(rnd());
    lakes[i].peixes.push({ox:Math.cos(a)*rx*r*0.8, oy:Math.sin(a)*ry*r*0.8, t:rnd()*6, d:0.4+rnd()*0.6});
  }
}

const trees = [];
const MIN_DIST = 78;
const areas = [
  { x0:0.03, x1:0.30, y0:0.03, y1:0.30, tipos:['folhosa','frondosa'] },
  { x0:0.70, x1:0.97, y0:0.03, y1:0.30, tipos:['pinheiro'] },
  { x0:0.03, x1:0.30, y0:0.70, y1:0.97, tipos:['retorcida','folhosa'] },
  { x0:0.70, x1:0.97, y0:0.70, y1:0.97, tipos:['frondosa','folhosa'] },
  { x0:0.40, x1:0.60, y0:0.42, y1:0.58, tipos:['retorcida','pinheiro'] },
  { x0:0.34, x1:0.66, y0:0.03, y1:0.22, tipos:['folhosa','frondosa'] },
  { x0:0.34, x1:0.66, y0:0.78, y1:0.97, tipos:['pinheiro','frondosa'] }
];
for (const a of areas){
  const ax0 = a.x0*WORLD_W, ax1 = a.x1*WORLD_W;
  const ay0 = a.y0*WORLD_H, ay1 = a.y1*WORLD_H;
  const tentativas = Math.round((ax1-ax0)*(ay1-ay0)/260);
  for (let i=0;i<tentativas;i++){
    const x = ax0 + rnd()*(ax1-ax0);
    const y = ay0 + rnd()*(ay1-ay0);
    let perto = false;
    for (const t of trees) if (Math.hypot(t.x-x, t.y-y) < MIN_DIST) { perto = true; break; }
    if (perto) continue;
    let naAgua = false;
    for (const l of lakes) if (Math.hypot((x-l.x)/(l.rx+30), (y-l.y)/(l.ry+30)) < 1) { naAgua = true; break; }
    if (naAgua) continue;
    const tipo = a.tipos[Math.floor(rnd()*a.tipos.length)];
    const esc = 0.8 + rnd()*1.4;
    trees.push({ x:x, y:y, r: 7 + esc*4, s: esc, tipo: tipo, tom: Math.floor(rnd()*3) });
  }
}
trees.sort((a,b)=>a.y-b.y);

const estradas = [];
{
  const LARG = 64;
  const pts = [];
  function trecho(xa, ya, xb, yb){
    const comp = Math.hypot(xb-xa, yb-ya);
    const n = Math.ceil(comp/16);
    for (let i=0;i<=n;i++){
      const t = i/n;
      pts.push({ x: xa + (xb-xa)*t, y: ya + (yb-ya)*t });
    }
  }
  trecho(-40, WORLD_H*0.22, WORLD_W+40, WORLD_H*0.22);
  trecho(-40, WORLD_H*0.78, WORLD_W+40, WORLD_H*0.78);
  trecho(WORLD_W*0.24, -40, WORLD_W*0.24, WORLD_H+40);
  trecho(WORLD_W*0.76, -40, WORLD_W*0.76, WORLD_H+40);
  trecho(WORLD_W*0.24, WORLD_H*0.50, WORLD_W*0.76, WORLD_H*0.50);
  for (const p of pts){
    let agua = false;
    for (const l of lakes) if (Math.hypot((p.x-l.x)/(l.rx+8), (p.y-l.y)/(l.ry+8)) < 1) { agua = true; break; }
    if (agua) continue;
    estradas.push({ x:p.x, y:p.y, r: LARG/2, pedra: rnd() < 0.10 });
  }
  const pedras = [];
  for (const e of estradas){
    if (!e.pedra) continue;
    const a = rnd()*Math.PI*2;
    pedras.push({ x: e.x + Math.cos(a)*(e.r+4), y: e.y + Math.sin(a)*(e.r+4), s: 1.6 + rnd()*2 });
  }
  estradas.pedras = pedras;
}

function drawTerreno(t){
  const tons = [['#c4ae85','#b39a70'], ['#cbb68f','#b9a077'], ['#bda880','#ac9570']];
  const par = tons[(Math.floor(t.x/40) + Math.floor(t.y/40)) % 3];
  ctx.fillStyle = par[0];
  ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, 7); ctx.fill();
  ctx.fillStyle = par[1];
  ctx.beginPath(); ctx.arc(t.x - t.r*0.2, t.y + t.r*0.18, t.r*0.7, 0, 7); ctx.fill();
}

function drawPedrasCaminho(){
  for (const p of estradas.pedras){
    ctx.fillStyle = 'rgba(0,0,0,.14)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y + p.s*0.5, p.s*1.1, p.s*0.5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#9d9d96';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.s, p.s*0.72, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#c4c4bd';
    ctx.beginPath(); ctx.ellipse(p.x - p.s*0.2, p.y - p.s*0.2, p.s*0.5, p.s*0.36, 0, 0, 7); ctx.fill();
  }
}

const casas = [];
for (let i=0;i<7;i++){
  let x, y, ok=false;
  for (let t=0; t<80 && !ok; t++){
    x = 120 + rnd()*(WORLD_W-240);
    y = 130 + rnd()*(WORLD_H-260);
    let livre = true;
    for (const l of lakes) if (Math.hypot((x-l.x)/(l.rx+70), (y-l.y)/(l.ry+70)) < 1) { livre = false; break; }
    if (!livre) continue;
    for (const tr of trees) if (Math.hypot(tr.x-x, tr.y-y) < 95) { livre = false; break; }
    if (!livre) continue;
    for (const c of casas) if (Math.hypot(c.x-x, c.y-y) < 210) { livre = false; break; }
    if (!livre) continue;
    if (Math.hypot(x-WORLD_W/2, y-WORLD_H/2) < 150) continue;
    ok = true;
  }
  if (!ok) continue;
  casas.push({ x:x, y:y, w: 62 + rnd()*20, h: 44 + rnd()*12, tom: Math.floor(rnd()*3) });
}

function drawCasa(c){
  const x = c.x, y = c.y, w = c.w, h = c.h;
  const tons = [
    ['#b07a44','#8c5c2e','#6d4520','#4f3016'],
    ['#bd8650','#92643a','#7d5228','#573818'],
    ['#a56e3e','#82562c','#6b4420','#4a2e14']
  ];
  const par = tons[c.tom % 3];
  const claro = par[0], parede = par[1], escuro = par[2], telha = par[3];

  const U = Math.max(4, Math.round(w/8));
  const d = U*2;

  ctx.fillStyle = 'rgba(0,0,0,.30)';
  ctx.fillRect(x - w/2 + 2, y - 2, w + d, 5);

  for (let ky = 0; ky < Math.round(h/U); ky++){
    for (let kx = 0; kx < 2; kx++){
      const cx = x + w/2 + kx*U, cy = y - h + ky*U;
      ctx.fillStyle = (kx + ky) % 2 ? escuro : telha;
      ctx.fillRect(cx, cy, U, U);
      ctx.strokeStyle = 'rgba(0,0,0,.30)'; ctx.lineWidth = 1;
      ctx.strokeRect(cx+.5, cy+.5, U-1, U-1);
    }
  }

  const cols = Math.round(w/U), rows = Math.round(h/U);
  for (let ky = 0; ky < rows; ky++){
    for (let kx = 0; kx < cols; kx++){
      const bx = x - w/2 + kx*U;
      const by = y - h + ky*U;
      ctx.fillStyle = (kx + ky) % 2 ? parede : claro;
      ctx.fillRect(bx, by, U, U);
      ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = 1;
      ctx.strokeRect(bx+.5, by+.5, U-1, U-1);
      ctx.fillStyle = 'rgba(0,0,0,.12)';
      ctx.fillRect(bx + U*0.2, by + U*0.5, U*0.6, 1);
    }
  }

  const passos = Math.max(3, Math.round(w/(U*1.6)));
  for (let k = 0; k < passos; k++){
    const larg = w * (1 - k/passos) + U;
    const yy = y - h - (k+1)*(U*0.55);
    ctx.fillStyle = k % 2 ? escuro : telha;
    ctx.fillRect(x - larg/2, yy, larg, U*0.62);
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1;
    ctx.strokeRect(x - larg/2 + .5, yy + .5, larg - 1, U*0.62 - 1);
    ctx.fillStyle = 'rgba(255,255,255,.10)';
    ctx.fillRect(x - larg/2, yy, larg, 2);
    ctx.fillStyle = telha;
    ctx.fillRect(x - larg/2 + U*0.8, yy - U*0.5, larg - U*1.6, U*0.5);
  }

  const pw = U*1.5, ph = U*2;
  ctx.fillStyle = telha;
  ctx.fillRect(x - pw/2 - 2, y - ph - 2, pw + 4, ph + 2);
  ctx.fillStyle = '#6b4520';
  ctx.fillRect(x - pw/2, y - ph, pw, ph);
  ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1;
  ctx.strokeRect(x - pw/2 + .5, y - ph + .5, pw - 1, ph - 1);
  ctx.fillStyle = '#e0c060';
  ctx.fillRect(x + pw*0.26, y - ph*0.55, 3, 3);

  const jw = U, jh = U, jx = x + w*0.22, jy = y - h*0.72;
  ctx.fillStyle = telha;
  ctx.fillRect(jx - 2, jy - 2, jw + 4, jh + 4);
  ctx.fillStyle = '#f2e0a6';
  ctx.fillRect(jx, jy, jw, jh);
  ctx.strokeStyle = '#6b4520'; ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(jx + jw/2, jy); ctx.lineTo(jx + jw/2, jy + jh);
  ctx.moveTo(jx, jy + jh/2); ctx.lineTo(jx + jw, jy + jh/2);
  ctx.stroke();

  ctx.fillStyle = escuro;
  ctx.fillRect(x + w*0.22 + d*0.55, y - h - U*2.2, U*0.8, U*1.4);
  ctx.fillStyle = telha;
  ctx.fillRect(x + w*0.22 + d*0.55 - 2, y - h - U*2.2 - 3, U*0.8 + 4, 3);
}

function casaBlocked(x, y){
  for (const c of casas){
    if (x > c.x - c.w*0.55 && x < c.x + c.w*0.55 + c.w*0.5 &&
        y > c.y - c.h*0.7 && y < c.y + c.h*0.25) return true;
  }
  return false;
}

const VILLAGERS = { farmer:{n:6}, trader:{n:4}, child:{n:4} };
const people = [];
for (const [type,sp] of Object.entries(VILLAGERS)) for (let i=0;i<sp.n;i++){
  let x,y,tries=0;
  do { x=60+rnd()*(WORLD_W-120); y=80+rnd()*(WORLD_H-140); tries++; }
  while ((blocked(x,y) || inLake(x,y,10) || Math.hypot(x-WORLD_W/2,y-WORLD_H/2)<220) && tries<50);
  people.push({type:type,x:x,y:y,speed:32,vx:0,vy:0,timer:rnd()*4,step:rnd()*10,moving:false,face:1,leg:1});
}

function blocked(x, y){
  if (inLakeTerreno(x, y)) return true;
  if (casaBlocked(x, y)) return true;
  for (const t of trees) {
    if (Math.abs(t.x-x) < 24 && Math.abs(t.y-y) < 24 &&
        Math.hypot(t.x-x, (t.y-y)*1.4) < t.r*t.s*0.9 + 5) return true;
  }
  return false;
}

function animalBlocked(x, y){
  for (const a of animals){
    const r = a.type === 'cow' ? 12 : a.type === 'deer' ? 10 : 7;
    if (Math.hypot(a.x-x, (a.y-y)*1.5) < r) return true;
  }
  return false;
}

function personBlocked(x, y, except){
  for (const h of people){
    if (h === except) continue;
    const r = h.type === 'child' ? 12 : 15;
    if (Math.hypot(h.x-x, (h.y-y)*1.4) < r) return true;
  }
  return false;
}

function desgrudar(){
  for (const a of animals){
    const r = a.type === 'cow' ? 16 : a.type === 'deer' ? 14 : 11;
    const dx = player.x - a.x, dy = player.y - a.y;
    const dd = Math.hypot(dx, dy);
    if (dd < r && dd > 0.001){
      const falta = (r - dd) + 1;
      player.x += (dx/dd) * falta;
      player.y += (dy/dd) * falta;
    }
  }
}

function update(dt){
  let dx = 0, dy = 0;
  if (keys.w || keys.ArrowUp) dy -= 1;
  if (keys.s || keys.ArrowDown) dy += 1;
  if (keys.a || keys.ArrowLeft) dx -= 1;
  if (keys.d || keys.ArrowRight) dx += 1;
  if (keys.Home)     { dx -= 1; dy -= 1; }
  if (keys.PageUp)   { dx += 1; dy -= 1; }
  if (keys.End)      { dx -= 1; dy += 1; }
  if (keys.PageDown) { dx += 1; dy += 1; }
  dx = Math.sign(dx); dy = Math.sign(dy);
  player.moving = dx !== 0 || dy !== 0;
  if (player.moving) {
    const len = Math.hypot(dx, dy);
    const passo = player.speed * dt;
    const passos = 4;
    for (let i = 0; i < passos; i++){
      const nx = player.x + dx/len * passo/passos;
      const ny = player.y + dy/len * passo/passos;
      const livreX = !personBlocked(nx, player.y) && !animalBlocked(nx, player.y) && (!blocked(nx, player.y) || inLake(nx, player.y, 0));
      const livreY = !personBlocked(player.x, ny) && !animalBlocked(player.x, ny) && (!blocked(player.x, ny) || inLake(player.x, ny, 0));
      if (livreX) player.x = nx;
      if (livreY) player.y = ny;
    }
    player.step += player.speed * dt * 0.3;
    if (Math.abs(dx) > Math.abs(dy) || (dx && dy && Math.abs(dx) === Math.abs(dy) && dx)) player.dir = dx < 0 ? 'left' : 'right';
    else player.dir = dy < 0 ? 'up' : 'down';
    player.x = Math.max(8, Math.min(WORLD_W-8, player.x));
    player.y = Math.max(34, Math.min(WORLD_H-2, player.y));
    desgrudar();
  }
}

function drawLake(l){
  ctx.save();
  ctx.beginPath(); ctx.ellipse(l.x, l.y, l.rx, l.ry, 0, 0, 7);
  ctx.fillStyle = '#5aa0d0'; ctx.fill();
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 1.4;
  for (let k=0;k<7;k++){
    const yy = l.y - l.ry + (k+1)*(2*l.ry/8);
    ctx.beginPath();
    for (let xx = l.x-l.rx; xx <= l.x+l.rx; xx += 6)
      ctx.lineTo(xx, yy + Math.sin((xx+l.x)*0.06 + l.ph)*1.6);
    ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(l.x, l.y, l.rx, l.ry, 0, 0, 7);
  ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(l.x, l.y, l.rx-2.5, l.ry-2.5, 0, 0, 7); ctx.stroke();
  for (const p of l.peixes){
    const sx = l.x + p.ox, sy = l.y + p.oy;
    if (p.t < 0.25) ell(sx, sy - Math.sin(p.t*Math.PI*4)*6, 3.2, 1.6, '#e8b06a', 0.4);
  }
}

function updateLakes(dt){
  for (const l of lakes) for (const p of l.peixes) p.t = (p.t + dt*p.d) % 1.6;
}

const SPECIES = { rabbit:{n:14,speed:50,flee:true}, deer:{n:8,speed:42,flee:true}, cow:{n:8,speed:20,flee:false} };
const animals = [];
for (const [type,sp] of Object.entries(SPECIES)) for (let i=0;i<sp.n;i++){
  let x,y,tries=0;
  do { x=40+rnd()*(WORLD_W-80); y=60+rnd()*(WORLD_H-100); tries++; }
  while ((blocked(x,y) || inLake(x,y,10) || Math.hypot(x-WORLD_W/2,y-WORLD_H/2)<150) && tries<50);
  animals.push({type:type,x:x,y:y,speed:sp.speed,flee:sp.flee,face:1,vx:0,vy:0,timer:rnd()*3,step:rnd()*10,moving:false,fleeing:false});
}

function updateAnimals(dt){
  for (const a of animals){
    a.timer -= dt;
    const dxp = a.x-player.x, dyp = a.y-player.y, dist = Math.hypot(dxp,dyp);
    a.fleeing = a.flee && dist < 90;
    if (a.fleeing){
      const m = a.speed*2.4/(dist||1);
      a.vx = dxp*m; a.vy = dyp*m; a.moving = true; a.timer = 0.3;
    } else if (a.timer <= 0){
      a.moving = Math.random() < 0.6;
      const ang = Math.random()*Math.PI*2;
      a.vx = Math.cos(ang)*a.speed; a.vy = Math.sin(ang)*a.speed;
      a.timer = 1 + Math.random()*3;
    }
    if (!a.moving) continue;
    const nx = a.x + a.vx*dt, ny = a.y + a.vy*dt;
    const inside = nx>20 && nx<WORLD_W-20 && ny>40 && ny<WORLD_H-10;
    if (inside && !blocked(nx,ny) && !personBlocked(nx,ny)) { a.x = nx; a.y = ny; }
    else a.timer = 0;
    if (Math.abs(a.vx) > 1) a.face = a.vx < 0 ? -1 : 1;
    a.step += Math.hypot(a.vx,a.vy)*dt*0.3;
  }
}

function drawLegs(a, xs, h, w, color){
  const sw = a.moving ? Math.sin(a.step*0.4)*4 : 0;
  ctx.fillStyle = color;
  xs.forEach((lx,i)=>{ const ph = (i%2 ? 1 : -1)*sw; ctx.fillRect(lx+ph-w/2, -h, w, h); });
}

function drawAnimal(a){
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.scale(a.face, 1);
  if (a.type === 'rabbit'){
    ell(0,1,8,3,'rgba(0,0,0,.25)');
    const hop = a.moving ? -Math.abs(Math.sin(a.step*0.5))*5 : 0;
    ctx.translate(0,hop);
    ell(-8,-8,2.8,2.8,'#ffffff');
    ell(0,-7,8,5.5,'#d9cbb8');
    ell(3,-2,4,2,'#cbbba5');
    ell(7,-11,4.2,4,'#d9cbb8');
    ell(5,-19,1.6,5,'#d9cbb8',-0.2);
    ell(9,-18,1.6,5,'#d9cbb8',0.2);
    ell(5,-19,.7,3.5,'#e8a6a6',-0.2);
    ell(8.8,-12,.9,.9,'#222');
    ell(11,-10.5,1,.8,'#d98080');
  } else if (a.type === 'deer'){
    ell(0,1,14,3.5,'rgba(0,0,0,.25)');
    drawLegs(a,[-9,-6,7,10],14,2.4,'#7a5129');
    ell(0,-20,13,7,'#a8743c');
    ell(0,-17,10,3.5,'#d9b98a');
    ctx.fillStyle='#a8743c';
    ctx.beginPath(); ctx.moveTo(8,-24); ctx.lineTo(14,-36); ctx.lineTo(18,-33); ctx.lineTo(12,-19); ctx.fill();
    ell(17,-34,4.5,3.5,'#a8743c',0.3);
    ell(21,-33,1.6,1.4,'#3b2a1a');
    ell(18,-35.5,.9,.9,'#111');
    ell(-13,-24,2.5,3,'#fff4e0');
    ctx.strokeStyle='#5a3d1e'; ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.moveTo(15,-37); ctx.lineTo(14,-46); ctx.moveTo(14,-42); ctx.lineTo(10,-45);
    ctx.moveTo(17,-37); ctx.lineTo(19,-46); ctx.moveTo(18,-42); ctx.lineTo(22,-45); ctx.stroke();
  } else {
    ell(0,1,16,4,'rgba(0,0,0,.25)');
    drawLegs(a,[-10,-6,8,12],11,3.2,'#ececec');
    ell(0,-18,16,9,'#f4f4f4');
    ell(-6,-21,4.5,3.5,'#2b2b2b'); ell(4,-15,5,3.5,'#2b2b2b'); ell(9,-22,3,2.5,'#2b2b2b');
    ell(-16,-18,1.6,6,'#2b2b2b',0.2);
    ell(18,-22,6,5,'#f4f4f4');
    ell(22,-20,3.5,3,'#f2b6b6');
    ell(19,-24,1,1,'#111');
    ell(13,-27,1.5,1.5,'#e0d8b8'); ell(21,-28,1.5,1.5,'#e0d8b8');
    ell(14,-25,2.8,1.6,'#d9c9c9',0.5);
  }
  ctx.restore();
}

function updatePeople(dt){
  for (const h of people){
    h.timer -= dt;
    const d = Math.hypot(h.x-player.x, h.y-player.y);
    if (h.type !== 'child' && d < 34 && h.timer < 2.5){
      h.vx = h.vy = 0; h.moving = false; h.timer = 2 + Math.random()*2;
    } else if (h.timer <= 0){
      h.moving = Math.random() < 0.7;
      const ang = Math.random()*Math.PI*2;
      const sp = h.type === 'child' ? 48 : h.speed;
      h.vx = Math.cos(ang)*sp; h.vy = Math.sin(ang)*sp;
      h.timer = 1.5 + Math.random()*4;
    }
    if (!h.moving) continue;
    const nx = h.x + h.vx*dt, ny = h.y + h.vy*dt;
    if (nx>30 && nx<WORLD_W-30 && ny>50 && ny<WORLD_H-12 && !blocked(nx,ny) && !personBlocked(nx,ny,h) && !animalBlocked(nx,ny)) { h.x = nx; h.y = ny; }
    else h.timer = 0;
    if (Math.abs(h.vx) > 1) h.face = h.vx < 0 ? -1 : 1;
    h.step += Math.hypot(h.vx,h.vy)*dt*0.3;
  }
}

function rect(x,y,w,h,color){ ctx.fillStyle=color; ctx.fillRect(x,y,w,h); }

function drawPerson(h){
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.scale(h.face, 1);
  const sw = h.moving ? Math.sin(h.step*0.45)*2 : 0;
  if (h.type === 'child') ctx.scale(0.75, 0.75);
  ctx.fillStyle = 'rgba(0,0,0,.25)';
  ctx.beginPath(); ctx.ellipse(0, 1, 7, 3, 0, 0, 7); ctx.fill();
  if (h.type === 'farmer' || h.type === 'trader'){
    rect(-4.5,-7+sw,3.5,8,'#4a3b2a');
    rect(1,-7-sw,3.5,8,'#4a3b2a');
  } else {
    ctx.fillStyle='#4a5a8a';
    ctx.beginPath(); ctx.moveTo(-5,-6); ctx.lineTo(5,-6); ctx.lineTo(3.5,-15); ctx.lineTo(-3.5,-15); ctx.fill();
  }
  if (h.type === 'farmer'){
    rect(-6,-19,12,13,'#8a6a3a');
    rect(-6,-11,12,2,'#4a3b2a');
    rect(-8,-18,2,9,'#c99a6a'); rect(6,-18,2,9,'#c99a6a');
  } else if (h.type === 'trader'){
    rect(-6,-19,12,13,'#4a6a8a');
    rect(-6,-11,12,2,'#c9a24a');
    rect(-8,-18,2,9,'#e0b98a'); rect(6,-18,2,9,'#e0b98a');
    rect(-3,-19,6,4,'#c9a24a');
  } else {
    rect(-5,-17,10,11,'#a85a5a');
    rect(-7,-16,2,8,'#f0c8a0'); rect(5,-16,2,8,'#f0c8a0');
  }
  rect(-4,-26,8,8,'#f0c8a0');
  if (h.type === 'farmer'){
    rect(-6,-27,12,2,'#5a4a2a'); rect(-3.5,-31,7,4,'#5a4a2a');
  } else if (h.type === 'trader'){
    rect(-4.5,-27,9,3,'#2b2b2b'); rect(-4.5,-28,9,1.5,'#7a5a3a');
  } else {
    rect(-4.5,-27,9,3.5,'#6a4a2a');
  }
  rect(-2.5,-23,1.4,1.4,'#222'); rect(1.2,-23,1.4,1.4,'#222');
  ctx.restore();
}

function drawRipple(p){
  const t = performance.now()/600;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,.65)';
  ctx.lineWidth = 1.5;
  for (let i=0;i<2;i++){
    const r = 9 + i*6 + Math.sin(t + i)*1.6;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - 3, r, r*0.42, 0, 0, 7);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(20,70,110,.35)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y - 3, 11, 4.5, 0, 0, 7); ctx.fill();
  ctx.restore();
}

function drawSwim(p){
  const x = p.x, y = p.y;
  const rema = p.moving ? Math.sin(p.step*0.5) : Math.sin(performance.now()/500)*0.3;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x-22, y-40, 44, 38);
  ctx.clip();
  ctx.fillStyle = '#f0c8a0';
  ctx.fillRect(x-4, y-27, 8, 8);
  ctx.fillStyle = '#5a4a2a';
  ctx.fillRect(x-7, y-28, 14, 2);
  ctx.fillRect(x-4, y-33, 8, 5);
  ctx.fillStyle = '#222';
  if (p.dir !== 'up'){
    const ox = p.dir==='left' ? -2 : p.dir==='right' ? 2 : 0;
    ctx.fillRect(x-3+ox, y-24, 1.5, 1.5);
    ctx.fillRect(x+1.5+ox, y-24, 1.5, 1.5);
  }
  ctx.fillStyle = '#7a3b2e';
  ctx.fillRect(x-6, y-20+rema*1.5, 12, 12);
  ctx.fillRect(x-11, y-12-rema*4, 5, 2.5);
  ctx.fillRect(x+6, y-12+rema*4, 5, 2.5);
  ctx.fillStyle = '#f0c8a0';
  ctx.fillRect(x-13, y-12.5-rema*4, 3, 3.5);
  ctx.fillRect(x+10, y-12.5+rema*4, 3, 3.5);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let dx=-14; dx<=14; dx+=4)
    ctx.lineTo(x+dx, y-4 + Math.sin(dx*0.5 + performance.now()/380)*1.1);
  ctx.stroke();
  ctx.restore();
}

function render(){
  cam.x = Math.max(0, Math.min(WORLD_W-VIEW_W, player.x-VIEW_W/2));
  cam.y = Math.max(0, Math.min(WORLD_H-VIEW_H, player.y-VIEW_H/2));
  ctx.save();
  ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
  drawGround();
  for (const t of estradas) drawTerreno(t);
  drawPedrasCaminho();
  for (const l of lakes) drawLake(l);
  if (inLake(player.x, player.y, 0)) drawRipple(player);
  const items = [];
  for (const c of casas)
    if (c.x>cam.x-160 && c.x<cam.x+VIEW_W+160 && c.y>cam.y-160 && c.y<cam.y+VIEW_H+160)
      items.push({y:c.y, draw:()=>drawCasa(c)});
  for (const t of trees)
    if (t.x>cam.x-90 && t.x<cam.x+VIEW_W+90 && t.y>cam.y-90 && t.y<cam.y+VIEW_H+110)
      items.push({y:t.y, draw:()=>drawTree(t)});
  for (const a of animals)
    if (a.x>cam.x-60 && a.x<cam.x+VIEW_W+60 && a.y>cam.y-20 && a.y<cam.y+VIEW_H+80)
      items.push({y:a.y, draw:()=>drawAnimal(a)});
  for (const h of people)
    if (h.x>cam.x-60 && h.x<cam.x+VIEW_W+60 && h.y>cam.y-20 && h.y<cam.y+VIEW_H+80)
      items.push({y:h.y, draw:()=>drawPerson(h)});
  const naAgua = inLake(player.x, player.y, 0);
  items.push({y: player.y, draw: () => naAgua ? drawSwim(player) : drawPlayer(player)});
  items.sort((a,b)=>a.y-b.y).forEach(i=>i.draw());
  ctx.restore();
  drawHUD();
}

function drawBar(x, y, w, h, value, max, color, dark, label){
  const f = Math.max(0, Math.min(1, value/max));
  ctx.fillStyle = 'rgba(0,0,0,.6)';
  ctx.fillRect(x-3, y-3, w+6, h+6);
  ctx.fillStyle = dark; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color; ctx.fillRect(x, y, w*f, h);
  ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(x, y, w*f, h/3);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.strokeRect(x-.5, y-.5, w+1, h+1);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif'; ctx.textBaseline = 'middle';
  ctx.fillText(label+' '+Math.round(value)+'/'+max, x+6, y+h/2+1);
}

function drawHUD(){
  const w = 220, h = 18, x = 16;
  drawBar(x, VIEW_H-26-h-14, w, h, player.hp, player.maxHp, '#e53935', '#4a1411', 'Vida');
  drawBar(x, VIEW_H-26, w, h, player.str, player.maxStr, '#fb8c00', '#4a2c00', 'Forca');
  ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif'; ctx.textBaseline = 'top';
  ctx.fillText('Aldeoes: ' + people.length, x, VIEW_H-22);
}

for (let i=trees.length-1;i>=0;i--) if (inLake(trees[i].x, trees[i].y)) trees.splice(i,1);
for (const h of people) if (inLake(h.x,h.y)) { h.x += 90; h.y += 90; }
for (const a of animals) if (inLake(a.x,a.y)) { a.x += 90; a.y += 70; }

let last = performance.now();
function loop(now){
  const dt = Math.min(0.05, (now-last)/1000); last = now;
  update(dt); updateAnimals(dt); updatePeople(dt); updateLakes(dt); render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

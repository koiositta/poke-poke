// =====================================================
// 포켓 속에 모험을 가득 담고 — 나의 파트너 포켓몬 뽑기
// =====================================================

// ---------- 1. 어떤 포켓몬이 나올지 ----------
const MIN_ID = 1; // 전체: 1 ~ 1025
const MAX_ID = 1025; // 1세대만: 1 ~ 151
// 직접 고른 포켓몬만 나오게 하려면 도감 번호를 적기 (비워두면 위 범위 전체)
// 예) const CUSTOM_IDS = [1, 4, 7, 25, 133, 143];
const CUSTOM_IDS = [];

// ---------- 2. 그래픽 파일 ----------
const FILES = {
  mainBg: "main-bg.jpg", // 메인 배경 (가로) — 공·제목·동그라미·말풍선 뺀 것
  mainMobileBg: "main-mobile-bg.jpg", // 메인 배경 (세로 / 폰)
  title: "title.png", // 제목 글자 (가로)
  titleMobile: "title-mobile.png", // 제목 글자 (세로)
  sky: "sky.jpg", // 하늘 배경 (가로)
  skyMobile: "sky-mobile.jpg", // 하늘 배경 (세로 / 폰)
  grass: "grass.png", // 풀 삼각형 하나
  ball: "ball.png", // 닫힌 몬스터볼
  ballOpen: "ball-open.png", // 열린 몬스터볼
  dot: "dot.png", // 노란 동그라미
  bubble: "bubble.png", // '모험을 떠나자!' 말풍선 버튼
};

// ---------- 3. 폰트 / 색 ----------
const FONT = "Galmuri11"; // 픽셀 폰트 (index.html에서 불러옴)
const RED = "#E50012";
const YELLOW = "#FFF100";
const BLUE = "#009AFF";
const SKY_TOP = [82, 185, 254]; // 폰 화면이 길 때 메인 그림 사이를 채우는 하늘색

// 주소 끝에 ?mobile 을 붙이면 컴퓨터에서도 모바일 화면으로 볼 수 있음
const FORCE_MOBILE = new URLSearchParams(location.search).has("mobile");

// =====================================================
// 이 아래는 동작 코드
// =====================================================
const TYPE_KO = {
  normal: "노말",
  fire: "불꽃",
  water: "물",
  grass: "풀",
  electric: "전기",
  ice: "얼음",
  fighting: "격투",
  poison: "독",
  ground: "땅",
  flying: "비행",
  psychic: "에스퍼",
  bug: "벌레",
  rock: "바위",
  ghost: "고스트",
  dragon: "드래곤",
  dark: "악",
  steel: "강철",
  fairy: "페어리",
};

let W = 1600,
  H = 1000,
  P = false; // P: 세로 화면(폰)인지
let S = 1,
  mx = 0,
  my = 0;
let img = {};
let scene = "main"; // main | grass | throw | reveal
let phase = "search"; // 풀숲 안에서: search | found
let current = null,
  nextPoke = null,
  lastId = 0;
let fetching = false,
  fetchError = false;
let steps = 0,
  stepsNeeded = 3;
let shakeT = 0,
  shakeX = 0,
  shakeY = 0;
let foundX = 800,
  foundY = 600;
let throwStart = 0,
  revealStart = 0;
let grass = [];
let buttons = [];
let cnv;
let lastVW = 0,
  lastVH = 0;
let pendingSave = false;

// 메인 화면 요소 위치 (메인 그림 기준 비율) — 원래 메인 그림과 똑같은 자리
const MAIN = {
  L: {
    ball: [0.2708, 0.6813, 0.4335, 0.25], // 중심x, 중심y, 너비, 기울기(도)
    title: [0.2646, 0.2607, 0.4454, 0.4533], // x, y, 너비, 높이
    dots: [
      [0.7308, 0.4037, 0.0329],
      [0.4004, 0.4363, 0.0329],
      [0.635, 0.5457, 0.0329],
      [0.2342, 0.731, 0.0329],
    ],
    bubble: [0.779, 0.752, 0.195, 0.094],
  },
  P: {
    ball: [0.3075, 0.6624, 0.7105, 12.25],
    title: [0.2356, 0.4275, 0.5796, 0.274],
    dots: [
      [0.8449, 0.3331, 0.0619],
      [0.6893, 0.5766, 0.0619],
      [0.3076, 0.6278, 0.0629],
    ],
    bubble: [0.623, 0.871, 0.347, 0.058],
  },
};

function preload() {
  for (const k in FILES) img[k] = loadImage(FILES[k]);
}

function setup() {
  cnv = createCanvas(100, 100);
  fit();
  textFont(FONT);
  document.fonts.load("44px " + FONT);
  document.fonts.load("bold 44px " + FONT);
  if (window.visualViewport)
    window.visualViewport.addEventListener("resize", fit);
}

function windowResized() {
  fit();
}

// 화면 방향에 맞춰 가로(1600x1000) / 세로(900 x 1600 이상) 기준 크기 정하기
// 폰은 화면이 9:16보다 길어서, 세로 길이를 폰에 맞춰 늘려 꽉 차게 함
// 지금 화면에 실제로 보이는 크기 (아이폰 사파리 주소창·툴바 제외한 부분)
function viewSize() {
  const vv = window.visualViewport;
  return vv ? [vv.width, vv.height] : [window.innerWidth, window.innerHeight];
}

function fit() {
  const [ww, wh] = viewSize();
  lastVW = ww;
  lastVH = wh;
  P = FORCE_MOBILE || wh > ww;
  if (P && !FORCE_MOBILE && wh / ww > 1.35) {
    // 폰: 보이는 화면 크기 그대로 꽉 채우기
    W = 900;
    H = (900 * wh) / ww;
    S = ww / W;
    resizeCanvas(round(ww), round(wh));
    place(0, 0);
  } else {
    if (P) {
      W = 900;
      H = 1600;
    } else {
      W = 1600;
      H = 1000;
    }
    S = min(ww / W, wh / H);
    const cw = floor(W * S),
      ch = floor(H * S);
    resizeCanvas(cw, ch);
    place(floor((ww - cw) / 2), floor((wh - ch) / 2));
  }
  // 화면 밖(주소창·툴바 뒤) 색: 폰은 위 하늘색 / 아래 풀색, 컴퓨터는 어두운 색
  const bg = P ? "linear-gradient(#41B1FF 50%, #1E9A12 50%)" : "#1f2a36";
  document.documentElement.style.background = bg;
  document.body.style.background = bg;
  makeGrass();
}

function place(x, y) {
  const st = cnv.elt.style;
  st.position = "fixed";
  st.left = x + "px";
  st.top = y + "px";
}

function draw() {
  // 아이폰은 주소창이 줄었다 늘었다 하면서 화면 크기가 바뀜 → 수시로 확인해서 다시 맞추기
  if (frameCount % 15 === 0) {
    const [a, b] = viewSize();
    if (abs(a - lastVW) > 1 || abs(b - lastVH) > 1) fit();
  }
  mx = mouseX / S;
  my = mouseY / S;
  buttons = [];
  push();
  scale(S);
  if (scene === "main") drawMain();
  else if (scene === "grass") drawGrassScene();
  else if (scene === "throw") drawThrow();
  else if (scene === "reveal") drawReveal();
  pop();
}

// ================= 메인 =================
function drawMain() {
  const L = P ? MAIN.P : MAIN.L;
  // 세로 화면: 그림 위쪽(글씨·줄무늬)과 아래쪽(공·풀숲)은 그대로 두고,
  // 그 사이 빈 하늘만 폰 화면 길이에 맞춰 늘이거나 줄임
  const mh = P ? 1600 : H;
  const A = 0.15,
    B = 0.42; // 늘어나는 하늘 구간 (그림 비율)
  const midH = P ? (B - A) * 1600 + (H - 1600) : 0;
  const offY = P ? H - 1600 : 0;
  const fx = (v) => v * W;
  const fy = (v) =>
    !P
      ? v * H
      : v <= A
        ? v * 1600
        : v >= B
          ? offY + v * 1600
          : A * 1600 + ((v - A) / (B - A)) * midH;

  // 1) 배경
  if (P) {
    const m = img.mainMobileBg,
      k = m.height / 1600;
    image(m, 0, 0, W, A * 1600, 0, 0, m.width, A * 1600 * k);
    image(
      m,
      0,
      A * 1600,
      W,
      midH,
      0,
      A * 1600 * k,
      m.width,
      (B - A) * 1600 * k,
    );
    image(
      m,
      0,
      offY + B * 1600,
      W,
      (1 - B) * 1600,
      0,
      B * 1600 * k,
      m.width,
      (1 - B) * 1600 * k,
    );
  } else {
    image(img.mainBg, 0, 0, W, H);
  }

  // 2) 몬스터볼 — 살랑살랑 + 3초마다 흔들흔들
  const [bcx, bcy, bw0, bdeg] = L.ball;
  const bw = bw0 * W,
    bh = (bw * img.ballOpen.height) / img.ballOpen.width;
  const t = frameCount % 200;
  let wob = sin(frameCount * 0.04) * 1.2;
  if (t > 140)
    wob += sin(((t - 140) / 60) * TWO_PI * 3) * 5 * (1 - (t - 140) / 60);
  push();
  translate(fx(bcx), fy(bcy) + bh * 0.3); // 공 아래쪽을 축으로 흔들기
  rotate(radians(-bdeg + wob));
  imageMode(CENTER);
  image(img.ballOpen, 0, -bh * 0.3, bw, bh);
  pop();

  // 3) 노란 동그라미 — 둥실둥실
  imageMode(CENTER);
  L.dots.forEach(([dx, dy, dd], i) => {
    const bob = sin(frameCount * 0.035 + i * 1.7) * 14;
    const sway = cos(frameCount * 0.025 + i * 2.3) * 5;
    image(img.dot, fx(dx) + sway, fy(dy) + bob, dd * W, dd * W);
  });
  imageMode(CORNER);

  // 4) 제목 글자
  const [tx, ty, tw, th] = L.title;
  image(P ? img.titleMobile : img.title, fx(tx), fy(ty), tw * W, th * mh);

  // 5) '모험을 떠나자!' 말풍선 — 통통
  const r = L.bubble;
  const bx = fx(r[0]),
    by = fy(r[1]),
    bbw = r[2] * W,
    bbh = r[3] * mh;
  const hover = mx > bx && mx < bx + bbw && my > by && my < by + bbh;
  const sc = hover ? 1.1 : 1 + (sin(frameCount * 0.08) + 1) * 0.03;
  push();
  translate(bx + bbw / 2, by + bbh / 2);
  scale(sc);
  imageMode(CENTER);
  image(img.bubble, 0, 0, bbw, bbh);
  pop();
  cursor(hover ? HAND : ARROW);
}

// ================= 풀숲 =================
function drawGrassScene() {
  cursor(ARROW);
  drawWorld();

  if (phase === "search") {
    if (steps >= stepsNeeded && nextPoke && shakeT === 0) {
      phase = "found";
      foundX = random(0.2, 0.8) * W;
    }
    if (fetchError) dialog("포켓몬 불러오기 실패 ㅠㅠ 다시 눌러줘!");
    else if (steps >= stepsNeeded) dialog("부스럭... 부스럭...");
    else dialog("풀숲을 눌러서 파트너를 찾아보자!");
  } else {
    // 느낌표 말풍선
    const by = foundY - 230 + sin(frameCount * 0.2) * 10;
    stroke(YELLOW);
    strokeWeight(10);
    fill(255);
    circle(foundX, by, 110);
    noStroke();
    fill(RED);
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(66);
    text("!", foundX, by + 2);
    textStyle(NORMAL);
    dialog("앗! 뭔가 있다! 눌러서 몬스터볼을 던지자!");
  }
}

function drawWorld() {
  image(P ? img.skyMobile : img.sky, 0, 0, W, H);
  drawGrass();
}

// 풀숲: 삼각형 한 개 그림을 줄줄이 깔기 (뒷줄 → 앞줄)
function makeGrass() {
  grass = [];
  const tw = max(W, H) * 0.115; // 삼각형 너비
  const th = tw * 0.88; // 삼각형 높이
  const sp = H * (P ? 0.07 : 0.096); // 줄 간격
  const top = H * (P ? 0.36 : 0.13); // 맨 윗줄 꼭대기 위치
  const lightBand = [8, 200, 5],
    darkBand = [27, 137, 22];
  let r = 0;
  for (let base = top + th; base - th < H; base += sp, r++) {
    const row = { base, prevBase: base - sp, tw, th, tris: [], first: r === 0 };
    const t = constrain(r / 7, 0, 1);
    row.band = lerpColor(color(...darkBand), color(...lightBand), t);
    const offset = ((r % 2) * tw) / 2;
    for (let x = -tw + offset; x < W + tw; x += tw) {
      row.tris.push({ x, seed: random(1000) });
    }
    grass.push(row);
  }
}

function drawGrass() {
  if (shakeT > 0) shakeT--;
  for (const row of grass) {
    if (!row.first) {
      noStroke();
      fill(row.band);
      rect(0, row.prevBase - 3, W, row.base - row.prevBase + 3);
    }
    for (const t of row.tris) {
      let off = 0;
      if (
        scene === "grass" &&
        shakeT > 0 &&
        abs(t.x + row.tw / 2 - shakeX) < row.tw * 1.6 &&
        abs(row.base - shakeY) < row.th * 1.2
      ) {
        off = sin(frameCount * 1.3 + t.seed) * shakeT * 0.8;
      }
      if (
        scene === "grass" &&
        phase === "found" &&
        abs(t.x + row.tw / 2 - foundX) < row.tw &&
        abs(row.base - foundY) < row.th * 0.8
      ) {
        off += sin(frameCount * 0.9 + t.seed) * 5;
      }
      image(img.grass, t.x + off, row.base - row.th, row.tw, row.th);
    }
  }
}

// ================= 몬스터볼 던지기 =================
function drawThrow() {
  drawWorld();
  const t = frameCount - throwStart;
  const D = P ? 170 : 190; // 몬스터볼 크기
  const sx = W * 0.05,
    sy = H + 100; // 던지는 위치 (왼쪽 아래)
  const tx = foundX,
    ty = foundY - 60; // 떨어지는 위치
  let x = tx,
    y = ty,
    rot = 0;

  if (t < 45) {
    // 날아가기
    const p = t / 45;
    x = lerp(sx, tx, p);
    y = lerp(sy, ty, p) - sin(p * PI) * H * 0.4;
    rot = p * TWO_PI * 2;
  } else if (t < 60) {
    // 통 튀기
    y = ty - sin(((t - 45) / 15) * PI) * 50;
  } else if (t < 190) {
    // 흔들흔들 3번
    for (const w0 of [70, 110, 150]) {
      if (t >= w0 && t < w0 + 26) rot = sin(((t - w0) / 26) * TWO_PI) * 0.35;
    }
  }

  imageMode(CENTER);
  if (t < 225) {
    push();
    translate(x, y);
    rotate(rot);
    image(img.ball, 0, 0, D, D);
    pop();
  } else {
    // 열린 몬스터볼 → 빛 덩어리가 솟아오르며 포켓몬 모양으로 → 색이 돌아옴
    const e = easeOut(constrain((t - 225) / 35, 0, 1)); // 솟아오르기
    const c = constrain((t - 262) / 22, 0, 1); // 하얀 실루엣 → 원래 색
    const gx = x,
      gy = y - D * 0.2; // 공이 열린 틈
    const ps = 340 * (0.15 + 0.85 * e);
    const ppx = gx,
      ppy = gy - 230 * e;

    // 부드러운 빛
    noStroke();
    for (let k = 6; k >= 1; k--) {
      fill(255, 255, 220, 28 * (1 - c * 0.6));
      circle(ppx, ppy, ps * (0.55 + k * 0.17));
    }
    // 열리는 순간 빛줄기
    if (t < 245) {
      const r = (t - 225) / 20;
      stroke(255, 255, 255, 255 * (1 - r));
      strokeWeight(8);
      for (let i = 0; i < 10; i++) {
        const ang = -PI / 2 + (i - 4.5) * 0.28;
        line(
          gx + cos(ang) * 40,
          gy + sin(ang) * 40,
          gx + cos(ang) * (60 + r * 260),
          gy + sin(ang) * (60 + r * 260),
        );
      }
      noStroke();
    }

    // 포켓몬 (원래 색 위에 하얀 실루엣을 덮었다가 점점 걷어냄)
    if (current.img) {
      image(current.img, ppx, ppy, ps, ps);
      if (current.white && c < 1) {
        tint(255, 255 * (1 - c));
        image(current.white, ppx, ppy, ps, ps);
        noTint();
      }
    }

    // 열린 몬스터볼 (팡! 하고 살짝 커졌다 돌아옴)
    const pop1 = 1 + sin(constrain((t - 225) / 12, 0, 1) * PI) * 0.15;
    const ow = D * 1.25 * pop1;
    image(
      img.ballOpen,
      x + D * 0.05,
      y - D * 0.12,
      ow,
      (ow * img.ballOpen.height) / img.ballOpen.width,
    );
  }
  imageMode(CORNER);

  // 딸깍! 반짝이
  if (t >= 190 && t < 228) {
    fill(YELLOW);
    stroke(255);
    strokeWeight(3);
    for (let i = 0; i < 6; i++) {
      const a = (i * TWO_PI) / 6 + 0.3;
      const d = 120 + (t - 190) * 2;
      star(x + cos(a) * d, y + sin(a) * d, 12, 26);
    }
  }

  if (t < 190) dialog("가랏, 몬스터볼!");
  else if (t < 225) dialog("딸깍!");
  else dialog("나의 파트너가 나타났다!");

  // 하얗게 부드럽게 넘어가기
  if (t > 290) {
    noStroke();
    fill(255, map(t, 290, 310, 0, 255));
    rect(0, 0, W, H);
  }
  if (t > 310) {
    scene = "reveal";
    revealStart = frameCount;
  }
}

// ================= 파트너 공개 =================
function drawReveal() {
  image(P ? img.skyMobile : img.sky, 0, 0, W, H);
  stripes();

  // 둥실둥실 노란 동그라미
  const dots = P
    ? [
        [0.12, 0.17, 60],
        [0.85, 0.22, 45],
        [0.9, 0.42, 70],
        [0.08, 0.4, 40],
      ]
    : [
        [0.08, 0.33, 60],
        [0.5, 0.27, 45],
        [0.5, 0.86, 65],
        [0.06, 0.8, 40],
      ];
  imageMode(CENTER);
  for (let i = 0; i < dots.length; i++) {
    const [dx, dy, ds] = dots[i];
    image(img.dot, dx * W, dy * H + sin(frameCount * 0.04 + i) * 8, ds, ds);
  }

  // 포켓몬
  // 세로 화면 배치: 포켓몬 → 카드 → 버튼 묶음을 화면 가운데에
  const ps = P ? min(520, H * 0.33) : 560;
  const block = ps + 30 + 400 + 30 + 205;
  const top0 = P ? H * 0.1 + max(10, (H * 0.9 - block) / 2) : 0;
  const px = P ? W / 2 : 450,
    py = P ? top0 + ps / 2 : 560;
  noStroke();
  fill(255, 255, 255, 170);
  circle(px, py, ps * 1.12);
  if (current.img)
    image(current.img, px, py - 15 + sin(frameCount * 0.05) * 12, ps, ps);
  imageMode(CORNER);

  // 정보 카드
  const cx = P ? 50 : 860,
    cy = P ? py + ps / 2 + 30 : 190;
  const cw = P ? W - 100 : 660,
    ch = P ? 400 : 440;
  fill(255);
  stroke(YELLOW);
  strokeWeight(10);
  rect(cx, cy, cw, ch, 40);
  noStroke();
  textAlign(LEFT, TOP);
  const ix = cx + 50;
  fill(130);
  textSize(26);
  text("나의 파트너는...", ix, cy + 60);
  fill(30);
  textStyle(BOLD);
  textSize(66);
  text(current.name + "!", ix, cy + 100);
  textStyle(NORMAL);
  fill(BLUE);
  textSize(26);
  text("No." + current.id + "  ·  " + current.types, ix, cy + 190);
  fill(70);
  textSize(26);
  textLeading(42);
  text(current.desc, ix, cy + 250, cw - 100, ch - 270);
  textAlign(CENTER, CENTER);

  const by = cy + ch + 30;
  const bw = (cw - 30) / 2;
  // 저장은 손을 뗄 때 실행 (아이폰에서 공유창을 띄우려면 필요)
  button("이미지로 저장", cx, by, cw, 90, () => (pendingSave = true));
  button("다시 뽑기", cx, by + 115, bw, 90, goGrass, true);
  button(
    "처음으로",
    cx + bw + 30,
    by + 115,
    bw,
    90,
    () => (scene = "main"),
    true,
  );

  const t = frameCount - revealStart;
  if (t < 30) {
    noStroke();
    fill(255, map(t, 0, 30, 255, 0));
    rect(0, 0, W, H);
  }
}

// ================= 이미지로 저장 (1080x1350 카드) =================
function saveCard() {
  const g = createGraphics(1080, 1350);
  g.pixelDensity(1);
  g.image(img.sky, 0, 0, 1080, 1350);

  // 노란 줄무늬
  for (const [y, h] of [
    [70, 44],
    [130, 22],
  ]) {
    const gr = g.drawingContext.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, "#FFFFFF");
    gr.addColorStop(1, YELLOW);
    g.noStroke();
    g.fill(0);
    g.drawingContext.fillStyle = gr;
    g.rect(0, y, 1080, h);
  }

  // 노란 동그라미
  g.imageMode(CENTER);
  for (const [x, y, d] of [
    [120, 260, 70],
    [960, 230, 50],
    [985, 620, 80],
    [95, 680, 45],
  ]) {
    g.image(img.dot, x, y, d, d);
  }

  // 포켓몬
  g.noStroke();
  g.fill(255, 255, 255, 170);
  g.circle(540, 440, 600);
  if (current.img) g.image(current.img, 540, 425, 540, 540);

  // 정보 카드
  g.fill(255);
  g.stroke(YELLOW);
  g.strokeWeight(12);
  g.rect(70, 760, 940, 540, 50);
  g.noStroke();
  g.textFont(FONT);
  g.textAlign(CENTER, CENTER);
  g.fill(130);
  g.textSize(33);
  g.text("나의 파트너는...", 540, 820);
  g.fill(30);
  g.textStyle(BOLD);
  g.textSize(80);
  g.text(current.name + "!", 540, 905);
  g.textStyle(NORMAL);
  g.fill(BLUE);
  g.textSize(33);
  g.text("No." + current.id + "  ·  " + current.types, 540, 990);

  // 도감 설명
  g.fill(70);
  g.textSize(30);
  g.textLeading(46);
  g.textAlign(CENTER, TOP);
  g.text(current.desc, 130, 1035, 820, 190);

  g.textAlign(CENTER, CENTER);
  g.fill(150);
  g.textSize(22);
  g.text("포켓 속에 모험을 가득 담고", 540, 1265);

  const fileName = "나의파트너_" + current.name + ".png";
  const dataURL = g.elt.toDataURL("image/png");
  g.remove();

  // 아이폰/아이패드: 공유창 → '이미지 저장'을 누르면 사진첩에 바로 저장
  const file = dataURLtoFile(dataURL, fileName);
  const isIOS =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (isIOS && navigator.canShare && navigator.canShare({ files: [file] })) {
    navigator.share({ files: [file] }).catch(() => {});
    return;
  }
  // 안드로이드·컴퓨터: 바로 다운로드 (안드로이드는 갤러리 '다운로드' 앨범에 들어감)
  const a = document.createElement("a");
  a.href = dataURL;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function dataURLtoFile(dataURL, name) {
  const bin = atob(dataURL.split(",")[1]);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new File([arr], name, { type: "image/png" });
}

// 포켓몬 그림을 하얀 실루엣으로 (빛에서 나오는 연출용)
function makeSilhouette(im) {
  const g = createGraphics(im.width, im.height);
  g.pixelDensity(1);
  g.image(im, 0, 0);
  g.loadPixels();
  for (let i = 0; i < g.pixels.length; i += 4) {
    g.pixels[i] = g.pixels[i + 1] = g.pixels[i + 2] = 255;
  }
  g.updatePixels();
  return g;
}

// ================= 그리기 도구 =================
function stripes() {
  stripe(H * (P ? 0.06 : 0.077), H * (P ? 0.022 : 0.041));
  stripe(H * (P ? 0.09 : 0.134), H * (P ? 0.012 : 0.021));
}
function stripe(y, h) {
  const g = drawingContext.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, "#FFFFFF");
  g.addColorStop(1, YELLOW);
  noStroke();
  fill(0);
  drawingContext.fillStyle = g;
  rect(0, y, W, h);
}

function star(x, y, r1, r2) {
  beginShape();
  for (let i = 0; i < 10; i++) {
    const a = (i * PI) / 5 - HALF_PI,
      r = i % 2 ? r1 : r2;
    vertex(x + cos(a) * r, y + sin(a) * r);
  }
  endShape(CLOSE);
}

// 말풍선 스타일 안내창
function dialog(msg) {
  const x = P ? 40 : 200,
    w = W - x * 2,
    h = 100,
    y = H - h - 40;
  stroke(YELLOW);
  strokeWeight(10);
  fill(255);
  rect(x, y, w, h, h / 2);
  noStroke();
  fill(BLUE);
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(P ? 28 : 33);
  text(msg, W / 2, y + h / 2);
  textStyle(NORMAL);
}

function button(label, x, y, w, h, onClick, sub = false) {
  // 클릭 위치 계산 (확대/축소 반영)
  const m = drawingContext.getTransform();
  const k = pixelDensity() * S;
  const ax = (m.a * x + m.e) / k,
    ay = (m.d * y + m.f) / k;
  const aw = (w * m.a) / k,
    ah = (h * m.d) / k;
  const hover = mx > ax && mx < ax + aw && my > ay && my < ay + ah;

  noStroke();
  fill(0, 0, 0, 30);
  rect(x, y + 8, w, h, h / 2);
  stroke(YELLOW);
  strokeWeight(10);
  if (sub) fill(hover ? "#FFFBD0" : 255);
  else fill(hover ? "#FFE600" : YELLOW);
  rect(x, y, w, h, h / 2);
  noStroke();
  fill(BLUE);
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(33);
  text(label, x + w / 2, y + h / 2);
  textStyle(NORMAL);
  buttons.push({ x: ax, y: ay, w: aw, h: ah, onClick });
}

function easeOut(p) {
  return 1 - pow(1 - p, 3);
}

// ================= 클릭 / 터치 =================
function mousePressed() {
  mx = mouseX / S;
  my = mouseY / S;
  for (const b of buttons) {
    if (mx > b.x && mx < b.x + b.w && my > b.y && my < b.y + b.h) {
      b.onClick();
      return;
    }
  }
  if (scene === "main") {
    goGrass();
    return;
  }
  if (scene === "grass") {
    if (phase === "search") {
      steps++;
      shakeT = 18;
      shakeX = mx;
      shakeY = my;
      if (fetchError) {
        fetchError = false;
        prefetch();
      }
    } else {
      current = nextPoke;
      nextPoke = null;
      scene = "throw";
      throwStart = frameCount;
    }
  }
}

// 폰에서 터치할 때 화면이 스크롤/확대되지 않게
function touchStarted() {
  mousePressed();
  return false;
}

// 손을 뗄 때: 저장 버튼 눌렀으면 저장 실행
function touchEnded() {
  doPendingSave();
  return false;
}
function mouseReleased() {
  doPendingSave();
}
function doPendingSave() {
  if (pendingSave) {
    pendingSave = false;
    saveCard();
  }
}

function goGrass() {
  cursor(ARROW);
  scene = "grass";
  phase = "search";
  steps = 0;
  stepsNeeded = floor(random(2, 5)); // 2~4번 누르면 발견
  foundY = H * (P ? 0.62 : 0.6);
  if (!nextPoke && !fetching) prefetch();
}

// ================= 포켓몬 불러오기 (PokeAPI) =================
function pickId() {
  let id;
  do {
    id = CUSTOM_IDS.length
      ? random(CUSTOM_IDS)
      : floor(random(MIN_ID, MAX_ID + 1));
  } while (id === lastId && (CUSTOM_IDS.length > 1 || MAX_ID > MIN_ID));
  lastId = id;
  return id;
}

// 실패하면 다른 포켓몬으로 조용히 다시 시도 (최대 4번). 그래도 안 되면 그때만 에러 표시
async function prefetch(tries = 0) {
  fetching = true;
  fetchError = false;
  const id = pickId();
  try {
    const getJSON = (url) =>
      fetch(url).then((r) => {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      });
    const [poke, species] = await Promise.all([
      getJSON("https://pokeapi.co/api/v2/pokemon/" + id),
      getJSON("https://pokeapi.co/api/v2/pokemon-species/" + id),
    ]);
    const ko = species.names.find((n) => n.language.name === "ko");
    const koTexts = species.flavor_text_entries.filter(
      (f) => f.language.name === "ko",
    );
    const data = {
      id,
      name: ko ? ko.name : poke.name,
      types: poke.types
        .map((t) => TYPE_KO[t.type.name] || t.type.name)
        .join(" · "),
      desc: koTexts.length
        ? koTexts[koTexts.length - 1].flavor_text.replace(/[\n\f\r]/g, " ")
        : "아직 한국어 도감 설명이 없어요.",
      img: null,
    };
    const url =
      poke.sprites.other["official-artwork"].front_default ||
      poke.sprites.front_default;
    if (!url) throw new Error("no image");
    await new Promise((resolve, reject) => {
      loadImage(
        url,
        (im) => {
          data.img = im;
          data.white = makeSilhouette(im);
          resolve();
        },
        reject,
      );
    });
    nextPoke = data;
    fetching = false;
  } catch (e) {
    console.warn("포켓몬 불러오기 재시도", id, e);
    if (tries < 3) {
      setTimeout(() => prefetch(tries + 1), 400);
    } else {
      fetching = false;
      fetchError = true;
    }
  }
}

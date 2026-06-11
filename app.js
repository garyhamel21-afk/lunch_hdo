/* ═══════════════════════════════════════════
   오늘 뭐먹지? — 점심 메뉴 룰렛
   ═══════════════════════════════════════════ */

// ── 기본 메뉴 목록 ──────────────────────────
const DEFAULT_MENUS = [
  '된장찌개 백반', '비빔밥', '김치찌개', '제육볶음',
  '순대국밥', '칼국수', '초밥', '쌀국수',
  '마라탕', '삼겹살', '규동', '돈까스',
  '냉면', '짜장면', '부대찌개'
];

// ── 섹션 색상 팔레트 (따뜻한 식판 느낌) ────
const PALETTE = [
  '#E85C2A', '#F5A623', '#4A9B6F', '#D45E8A',
  '#5B8ED4', '#E8A44A', '#7C6FCF', '#3DAA8E',
  '#D46A3A', '#8CB84A', '#CF5B7C', '#4AAAD4',
  '#B8924A', '#6FAF6A', '#CF7B5B'
];

// ── 로컬스토리지 키 ─────────────────────────
const STORAGE_KEY = 'lunchMenus_v1';

// ── 상태 ────────────────────────────────────
let menus = loadMenus();
let spinning = false;
let currentAngle = 0;   // 현재 휠 각도 (deg)

// ── DOM ─────────────────────────────────────
const canvas    = document.getElementById('wheel');
const ctx       = canvas.getContext('2d');
const spinBtn   = document.getElementById('spinBtn');
const resultBox = document.getElementById('resultBox');
const resultName= document.getElementById('resultName');
const addInput  = document.getElementById('addInput');
const addBtn    = document.getElementById('addBtn');
const menuList  = document.getElementById('menuList');
const menuCount = document.getElementById('menuCount');
const resetBtn  = document.getElementById('resetBtn');

// ══════════════════════════════════════════════
//  초기화
// ══════════════════════════════════════════════
function init() {
  renderWheel();
  renderList();
  bindEvents();
}

// ══════════════════════════════════════════════
//  룰렛 그리기
// ══════════════════════════════════════════════
function renderWheel(extraAngle = 0) {
  const W = canvas.width;
  const H = canvas.height;
  const cx = W / 2;
  const cy = H / 2;
  const r  = cx - 6;

  ctx.clearRect(0, 0, W, H);

  if (menus.length === 0) {
    // 빈 상태
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#F0E8DA';
    ctx.fill();
    ctx.strokeStyle = '#D4C4B0';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#B09E8C';
    ctx.font = 'bold 16px Apple SD Gothic Neo, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('메뉴를 추가해주세요!', cx, cy);
    return;
  }

  const total = menus.length;
  const slice = (Math.PI * 2) / total;
  const startOffset = (currentAngle + extraAngle) * (Math.PI / 180) - Math.PI / 2;

  menus.forEach((menu, i) => {
    const startAngle = startOffset + slice * i;
    const endAngle   = startAngle + slice;
    const color      = PALETTE[i % PALETTE.length];

    // 섹션
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, startAngle, endAngle);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 텍스트
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(startAngle + slice / 2);

    const textX = r * 0.62;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fff';
    ctx.shadowColor = 'rgba(0,0,0,0.3)';
    ctx.shadowBlur = 3;

    // 글자 크기 자동 조절
    const fontSize = total <= 8 ? 15 : total <= 12 ? 13 : 11;
    ctx.font = `bold ${fontSize}px 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif`;
    ctx.textBaseline = 'middle';

    // 긴 텍스트 자르기
    let label = menu;
    if (label.length > 7) label = label.slice(0, 6) + '…';
    ctx.fillText(label, textX, 0);
    ctx.restore();
  });

  // 중앙 원
  ctx.beginPath();
  ctx.arc(cx, cy, 26, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.shadowColor = 'rgba(0,0,0,0.15)';
  ctx.shadowBlur = 8;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(0,0,0,0.08)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 중앙 이모지
  ctx.font = '20px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🍴', cx, cy);
}

// ══════════════════════════════════════════════
//  스핀 애니메이션
// ══════════════════════════════════════════════
function spin() {
  if (spinning || menus.length < 2) return;

  spinning = true;
  spinBtn.disabled = true;
  resultBox.classList.remove('active');
  resultName.textContent = '—';

  // 회전량: 5~10바퀴 + 랜덤 각도
  const extraRotation = (5 + Math.random() * 5) * 360 + Math.random() * 360;
  const duration = 4500;   // ms
  const startTime = performance.now();
  const startAngle = currentAngle;

  function ease(t) {
    // cubic ease out
    return 1 - Math.pow(1 - t, 3);
  }

  function frame(now) {
    const elapsed = now - startTime;
    const t = Math.min(elapsed / duration, 1);
    const progress = ease(t);

    const angle = startAngle + extraRotation * progress;
    currentAngle = angle % 360;
    renderWheel();

    if (t < 1) {
      requestAnimationFrame(frame);
    } else {
      onSpinEnd();
    }
  }

  requestAnimationFrame(frame);
}

function onSpinEnd() {
  spinning = false;
  spinBtn.disabled = false;

  // 포인터(상단 12시)가 가리키는 섹션 계산
  const total = menus.length;
  const slice = 360 / total;

  // 휠이 currentAngle만큼 회전했을 때 12시 방향(0도)이 가리키는 섹션
  // 섹션 0의 시작 = -currentAngle (mod 360)
  const normalized = (((-currentAngle) % 360) + 360) % 360;
  const index = Math.floor(normalized / slice) % total;

  const winner = menus[index];
  resultName.textContent = winner;
  resultBox.classList.add('active');

  // 결과 강조 애니메이션
  resultName.animate(
    [{ transform: 'scale(0.8)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }],
    { duration: 300, easing: 'ease-out', fill: 'forwards' }
  );
}

// ══════════════════════════════════════════════
//  메뉴 목록 렌더
// ══════════════════════════════════════════════
function renderList() {
  menuList.innerHTML = '';
  menus.forEach((menu, i) => {
    const li = document.createElement('li');
    li.className = 'menu-item';

    const dot = document.createElement('span');
    dot.className = 'menu-dot';
    dot.style.background = PALETTE[i % PALETTE.length];

    const name = document.createElement('span');
    name.className = 'menu-name';
    name.textContent = menu;

    const del = document.createElement('button');
    del.className = 'menu-del';
    del.textContent = '✕';
    del.title = '삭제';
    del.addEventListener('click', () => removeMenu(i));

    li.append(dot, name, del);
    menuList.appendChild(li);
  });

  menuCount.textContent = `${menus.length}개`;
  renderWheel();
  saveMenus();
}

// ── 추가 ────────────────────────────────────
function addMenu() {
  const val = addInput.value.trim();
  if (!val) return;
  if (menus.includes(val)) {
    addInput.style.borderColor = '#E85C2A';
    addInput.placeholder = '이미 있는 메뉴예요!';
    setTimeout(() => {
      addInput.style.borderColor = '';
      addInput.placeholder = '메뉴 이름 입력 (예: 순대국밥)';
    }, 1500);
    return;
  }
  menus.push(val);
  addInput.value = '';
  renderList();
}

// ── 삭제 ────────────────────────────────────
function removeMenu(i) {
  menus.splice(i, 1);
  renderList();
}

// ── 초기화 ──────────────────────────────────
function resetMenus() {
  if (confirm('기본 메뉴 15개로 초기화할까요?')) {
    menus = [...DEFAULT_MENUS];
    currentAngle = 0;
    resultBox.classList.remove('active');
    resultName.textContent = '—';
    renderList();
  }
}

// ══════════════════════════════════════════════
//  localStorage
// ══════════════════════════════════════════════
function saveMenus() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(menus)); } catch(e) {}
}
function loadMenus() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch(e) {}
  return [...DEFAULT_MENUS];
}

// ══════════════════════════════════════════════
//  이벤트 바인딩
// ══════════════════════════════════════════════
function bindEvents() {
  spinBtn.addEventListener('click', spin);
  addBtn.addEventListener('click', addMenu);
  addInput.addEventListener('keydown', e => { if (e.key === 'Enter') addMenu(); });
  resetBtn.addEventListener('click', resetMenus);
}

// ── 시작 ────────────────────────────────────
init();

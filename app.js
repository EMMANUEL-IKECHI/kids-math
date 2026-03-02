/* ============================================================
   NUMBUDDIES — app.js
   Kids Maths Learning Platform (Ages 1–5)
   ============================================================ */

/* ============================================================
   CONSTANTS & SHARED DATA
   ============================================================ */

const EMOJIS = [
  '🍎','🐶','🌟','🦋','🍕','🐱','🎈','🌈',
  '🦊','🐸','🍩','🎵','🐥','🌸','🍦'
];

const COLORS = [
  '#FF6B6B','#FF9F43','#FFE566','#55EFC4',
  '#74B9FF','#C77DFF','#FD79A8','#4ECDC4'
];

const CELEBRATION_EMOJIS = ['🏆','🎉','🌟','🥇','🦄','🎊','💫'];

/* ============================================================
   UTILITY FUNCTIONS
   ============================================================ */

/** Return a random integer between min and max (inclusive). */
function rnd(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** Return a shuffled copy of an array. */
function shuffle(arr) {
  return [...arr].sort(() => Math.random() - 0.5);
}

/** Show a screen by its element ID, hiding all others. */
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

/** Update a game's progress bar (done = rounds completed so far). */
function updateProgress(game, done, total) {
  const pct = (done / total) * 100;
  document.getElementById(`${game}-progress`).style.width = `${pct}%`;
}

/** Generate `count` unique answer choices that include `correct`. */
function generateChoices(correct, min, max, count) {
  const set = new Set([correct]);
  let tries = 0;
  while (set.size < count && tries < 100) {
    tries++;
    const v = Math.min(max, Math.max(min, correct + rnd(-3, 3)));
    if (v !== correct) set.add(v);
  }
  while (set.size < count) set.add(rnd(min, max));
  return shuffle([...set]).slice(0, count);
}

/* ============================================================
   CONFETTI ENGINE
   ============================================================ */

const canvas = document.getElementById('confetti-canvas');
const ctx    = canvas.getContext('2d');
let pieces   = [];
let animating = false;

function resizeCanvas() {
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

/**
 * Launch a burst of confetti.
 * @param {boolean} big  – true for a large celebration burst
 */
function launchConfetti(big = false) {
  const count = big ? 180 : 80;
  for (let i = 0; i < count; i++) {
    pieces.push({
      x:     Math.random() * canvas.width,
      y:     -20,
      size:  rnd(8, big ? 22 : 14),
      color: COLORS[rnd(0, COLORS.length - 1)],
      vx:    (Math.random() - 0.5) * 8,
      vy:    Math.random() * 6 + 3,
      rot:   Math.random() * 360,
      rotV:  (Math.random() - 0.5) * 10,
      shape: rnd(0, 2),   // 0 = rectangle, 1 = circle, 2 = star
      alpha: 1,
    });
  }
  if (!animating) animateConfetti();
}

function animateConfetti() {
  animating = true;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  pieces = pieces.filter(p => p.alpha > 0.01);

  pieces.forEach(p => {
    p.x   += p.vx;
    p.y   += p.vy;
    p.rot += p.rotV;
    p.vy  += 0.15;                           // gravity
    if (p.y > canvas.height * 0.7) p.alpha -= 0.025;   // fade out near bottom

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate((p.rot * Math.PI) / 180);
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle   = p.color;

    if (p.shape === 0) {
      // Rectangle
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    } else if (p.shape === 1) {
      // Circle
      ctx.beginPath();
      ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Star
      ctx.beginPath();
      for (let j = 0; j < 5; j++) {
        const angle = (j * Math.PI * 2) / 5 - Math.PI / 2;
        const r     = j % 2 === 0 ? p.size / 2 : p.size / 4;
        ctx[j === 0 ? 'moveTo' : 'lineTo'](
          Math.cos(angle) * r,
          Math.sin(angle) * r
        );
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  });

  if (pieces.length > 0) {
    requestAnimationFrame(animateConfetti);
  } else {
    animating = false;
  }
}

/* ============================================================
   AUDIO ENGINE  (Web Audio API — no external files needed)
   ============================================================ */

let audioCtx;

function getAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}

/**
 * Play a simple synthesised beep.
 * @param {number} freq   Frequency in Hz
 * @param {string} type   Oscillator type ('sine', 'sawtooth', …)
 * @param {number} dur    Duration in seconds
 * @param {number} vol    Volume (0–1)
 */
function beep(freq = 440, type = 'sine', dur = 0.15, vol = 0.3) {
  try {
    const ac  = getAudio();
    const osc = ac.createOscillator();
    const g   = ac.createGain();
    osc.connect(g);
    g.connect(ac.destination);
    osc.type          = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(vol, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.start();
    osc.stop(ac.currentTime + dur);
  } catch (e) { /* silently ignore if audio is unavailable */ }
}

function playCorrect() {
  beep(523, 'sine', 0.15);
  setTimeout(() => beep(659, 'sine', 0.15), 120);
  setTimeout(() => beep(784, 'sine', 0.25), 240);
}

function playWrong() {
  beep(220, 'sawtooth', 0.2, 0.2);
}

function playWin() {
  [523, 587, 659, 784, 880].forEach((f, i) => {
    setTimeout(() => beep(f, 'sine', 0.3), i * 100);
  });
}

/* ============================================================
   HOME SCREEN
   ============================================================ */

document.querySelectorAll('.mode-card').forEach(card => {
  card.addEventListener('click', () => {
    beep(600, 'sine', 0.1);
    const mode = card.dataset.mode;
    if      (mode === 'count') startCountGame();
    else if (mode === 'match') startMatchGame();
    else if (mode === 'order') startOrderGame();
  });
});

/* ============================================================
   COUNT GAME
   Tap the number that matches how many emojis you see.
   ============================================================ */

let countScore = 0;
let countRound = 0;
const COUNT_TOTAL = 5;
let countLocked  = false;

function startCountGame() {
  countScore  = 0;
  countRound  = 0;
  countLocked = false;
  document.getElementById('count-score').textContent    = '0';
  document.getElementById('count-progress').style.width = '0%';
  showScreen('count-game');
  nextCountRound();
}

function nextCountRound() {
  if (countRound >= COUNT_TOTAL) { endGame('count', countScore, COUNT_TOTAL); return; }
  countLocked = false;
  countRound++;
  updateProgress('count', countRound - 1, COUNT_TOTAL);

  const num   = rnd(1, 10);
  const emoji = EMOJIS[rnd(0, EMOJIS.length - 1)];

  // Render emoji items
  const grid = document.getElementById('count-items');
  grid.innerHTML = '';
  for (let i = 0; i < num; i++) {
    const span = document.createElement('span');
    span.className            = 'item-emoji';
    span.textContent          = emoji;
    span.style.animationDelay = `${i * 0.06}s`;
    grid.appendChild(span);
  }

  // Render answer buttons
  const choices = generateChoices(num, 1, 10, 4);
  const row     = document.getElementById('count-answers');
  row.innerHTML = '';
  choices.forEach(c => {
    const btn         = document.createElement('button');
    btn.className     = 'ans-btn';
    btn.textContent   = c;
    btn.style.borderColor = COLORS[rnd(0, COLORS.length - 1)];
    btn.addEventListener('click', () => handleCountAnswer(btn, c, num));
    row.appendChild(btn);
  });
}

function handleCountAnswer(btn, chosen, correct) {
  if (countLocked) return;
  countLocked = true;

  if (chosen === correct) {
    btn.classList.add('correct');
    countScore++;
    document.getElementById('count-score').textContent = countScore;
    launchConfetti();
    playCorrect();
    setTimeout(() => nextCountRound(), 900);
  } else {
    btn.classList.add('wrong');
    playWrong();
    // Highlight the correct button
    document.querySelectorAll('#count-answers .ans-btn').forEach(b => {
      if (parseInt(b.textContent) === correct) b.style.borderColor = '#4ECDC4';
    });
    setTimeout(() => nextCountRound(), 1200);
  }
}

document.getElementById('count-back').addEventListener('click', () => {
  beep(400); showScreen('home');
});

/* ============================================================
   MATCH GAME
   Tap a number card and its matching dot card.
   ============================================================ */

let matchScore    = 0;
let matchRound    = 0;
const MATCH_TOTAL = 5;
let matchSelected = null;
let matchLocked   = false;

/**
 * SVG dot patterns for numbers 1–10.
 * Each entry is an array of [col, row] grid positions (0–2).
 */
const DOT_PATTERNS = {
  1:  [[1, 1]],
  2:  [[0, 0], [2, 2]],
  3:  [[0, 0], [1, 1], [2, 2]],
  4:  [[0, 0], [2, 0], [0, 2], [2, 2]],
  5:  [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
  6:  [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]],
  7:  [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [2, 2]],
  8:  [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1], [0, 2], [1, 2], [2, 2]],
  9:  [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]],
  10: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2], [1, 0.5]],
};

/** Build an inline SVG showing coloured dots for number n. */
function makeDotSvg(n) {
  const size = 60;
  let svg = `<svg width="${size}" height="${size}" viewBox="0 0 3 3" xmlns="http://www.w3.org/2000/svg">`;
  const pts = DOT_PATTERNS[n] || [];
  pts.forEach(([cx, cy]) => {
    svg += `<circle cx="${cx + 0.5}" cy="${cy + 0.5}" r="0.35" fill="${COLORS[n % COLORS.length]}"/>`;
  });
  svg += '</svg>';
  return svg;
}

function startMatchGame() {
  matchScore    = 0;
  matchRound    = 0;
  matchSelected = null;
  matchLocked   = false;
  document.getElementById('match-score').textContent    = '0';
  document.getElementById('match-progress').style.width = '0%';
  showScreen('match-game');
  nextMatchRound();
}

function nextMatchRound() {
  if (matchRound >= MATCH_TOTAL) { endGame('match', matchScore, MATCH_TOTAL); return; }
  matchRound++;
  matchSelected = null;
  matchLocked   = false;
  updateProgress('match', matchRound - 1, MATCH_TOTAL);

  // Pick 4 numbers, create number + dot card pairs, then shuffle
  const nums  = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, 4);
  let cards   = [];
  nums.forEach(n => {
    cards.push({ type: 'num', val: n });
    cards.push({ type: 'dot', val: n });
  });
  cards = shuffle(cards);

  const grid  = document.getElementById('match-grid');
  grid.innerHTML = '';

  cards.forEach((c, i) => {
    const div              = document.createElement('div');
    div.className          = 'match-card' + (c.type === 'num' ? ' num-card' : '');
    div.dataset.val        = c.val;
    div.dataset.type       = c.type;
    div.style.animationDelay = `${i * 0.05}s`;
    div.innerHTML          = c.type === 'num' ? c.val : makeDotSvg(c.val);
    div.addEventListener('click', () => handleMatchClick(div));
    grid.appendChild(div);
  });
}

function handleMatchClick(card) {
  if (matchLocked) return;
  if (card.classList.contains('matched')) return;

  // Tap same card again → deselect
  if (card === matchSelected) {
    card.classList.remove('selected');
    matchSelected = null;
    return;
  }

  if (!matchSelected) {
    // First card selected
    card.classList.add('selected');
    matchSelected = card;
    beep(500, 'sine', 0.08);
  } else {
    // Second card selected — check for a match
    const a = matchSelected;
    const b = card;

    const sameValue    = parseInt(a.dataset.val) === parseInt(b.dataset.val);
    const differentType = a.dataset.type !== b.dataset.type;

    if (sameValue && differentType) {
      // ✅ Correct match
      a.classList.remove('selected');
      a.classList.add('matched');
      b.classList.add('matched');
      matchSelected = null;
      matchScore++;
      document.getElementById('match-score').textContent = matchScore;
      launchConfetti();
      playCorrect();

      const remaining = document.querySelectorAll('#match-grid .match-card:not(.matched)').length;
      if (remaining === 0) setTimeout(() => nextMatchRound(), 700);

    } else {
      // ❌ Wrong pair
      a.classList.remove('selected');
      a.classList.add('wrong-flash');
      b.classList.add('wrong-flash');
      playWrong();
      matchSelected = null;
      setTimeout(() => {
        a.classList.remove('wrong-flash');
        b.classList.remove('wrong-flash');
      }, 450);
    }
  }
}

document.getElementById('match-back').addEventListener('click', () => {
  beep(400); showScreen('home');
});

/* ============================================================
   ORDER GAME
   Tap numbers in ascending order to fill the slots.
   ============================================================ */

let orderScore     = 0;
let orderRound     = 0;
const ORDER_TOTAL  = 5;
let orderNumbers   = [];
let orderFilled    = [];
let orderSelected  = null;

function startOrderGame() {
  orderScore    = 0;
  orderRound    = 0;
  orderSelected = null;
  document.getElementById('order-score').textContent    = '0';
  document.getElementById('order-progress').style.width = '0%';
  showScreen('order-game');
  nextOrderRound();
}

function nextOrderRound() {
  if (orderRound >= ORDER_TOTAL) { endGame('order', orderScore, ORDER_TOTAL); return; }
  orderRound++;
  orderSelected = null;
  updateProgress('order', orderRound - 1, ORDER_TOTAL);

  // Five consecutive numbers starting from a random point (1–6)
  const start   = rnd(1, 6);
  orderNumbers  = [start, start + 1, start + 2, start + 3, start + 4];
  orderFilled   = new Array(5).fill(null);

  // Build the answer slots (track)
  const track = document.getElementById('order-track');
  track.innerHTML = '';
  for (let i = 0; i < 5; i++) {
    const slot          = document.createElement('div');
    slot.className      = 'order-slot';
    slot.dataset.idx    = i;
    slot.textContent    = '?';
    slot.addEventListener('click', () => handleSlotClick(slot));
    track.appendChild(slot);
  }

  // Build the shuffled number pool
  const pool = document.getElementById('number-pool');
  pool.innerHTML = '';
  shuffle(orderNumbers).forEach((n, i) => {
    const btn               = document.createElement('div');
    btn.className           = 'pool-num';
    btn.textContent         = n;
    btn.dataset.num         = n;
    btn.style.animationDelay = `${i * 0.08}s`;
    btn.addEventListener('click', () => handlePoolClick(btn));
    pool.appendChild(btn);
  });
}

function handlePoolClick(btn) {
  if (btn.classList.contains('used')) return;

  // Deselect any previously selected pool number
  document.querySelectorAll('.pool-num.selected-pool').forEach(b => b.classList.remove('selected-pool'));

  // Tap same button again → deselect
  if (orderSelected === btn) {
    orderSelected = null;
    return;
  }

  orderSelected = btn;
  btn.classList.add('selected-pool');
  beep(500, 'sine', 0.08);

  // Automatically place into the next empty slot
  autoPlace();
}

function autoPlace() {
  if (!orderSelected) return;
  const emptySlots = document.querySelectorAll('#order-track .order-slot:not(.filled)');
  if (emptySlots.length === 0) return;
  placeInSlot(emptySlots[0]);
}

function handleSlotClick(slot) {
  if (!orderSelected) return;
  if (slot.classList.contains('filled')) return;
  placeInSlot(slot);
}

function placeInSlot(slot) {
  if (!orderSelected) return;

  const num      = parseInt(orderSelected.dataset.num);
  const idx      = parseInt(slot.dataset.idx);
  const expected = orderNumbers[idx];

  // Fill the slot
  orderFilled[idx]   = num;
  slot.classList.add('filled');
  slot.textContent   = num;

  // Remove number from pool
  orderSelected.classList.add('used');
  orderSelected.classList.remove('selected-pool');
  orderSelected = null;

  if (num === expected) {
    // ✅ Correct position
    slot.classList.add('correct-slot');
    playCorrect();
    launchConfetti();
    orderScore++;
    document.getElementById('order-score').textContent = orderScore;

    // If all slots are correctly filled, advance
    const allCorrect = orderFilled.every((v, i) => v === orderNumbers[i]);
    if (allCorrect) {
      launchConfetti(true);
      playWin();
      setTimeout(() => nextOrderRound(), 1000);
    }
  } else {
    // ❌ Wrong position — shake and return
    slot.classList.add('wrong-slot');
    playWrong();
    setTimeout(() => {
      slot.classList.remove('filled', 'correct-slot', 'wrong-slot');
      slot.textContent = '?';
      orderFilled[idx] = null;
      // Return the number to the pool
      document.querySelectorAll('.pool-num').forEach(b => {
        if (parseInt(b.dataset.num) === num) b.classList.remove('used');
      });
    }, 600);
  }
}

document.getElementById('order-back').addEventListener('click', () => {
  beep(400); showScreen('home');
});

/* ============================================================
   END GAME / CELEBRATION SCREEN
   ============================================================ */

function endGame(game, score, total) {
  const emoji = CELEBRATION_EMOJIS[rnd(0, CELEBRATION_EMOJIS.length - 1)];
  const stars = Math.max(1, Math.round((score / total) * 5));

  document.getElementById('cel-emoji').textContent      = emoji;
  document.getElementById('cel-stars').textContent      = '⭐'.repeat(stars);
  document.getElementById('cel-score-text').textContent = `You got ${score} out of ${total}!`;

  launchConfetti(true);
  playWin();
  showScreen('celebrate');
}

document.getElementById('play-again-btn').addEventListener('click', () => {
  beep(600); showScreen('home');
});

// Gentle pulse animation on the Play Again button
setInterval(() => {
  const btn = document.getElementById('play-again-btn');
  if (btn) {
    btn.style.transform = 'scale(1.03)';
    setTimeout(() => (btn.style.transform = ''), 300);
  }
}, 1500);

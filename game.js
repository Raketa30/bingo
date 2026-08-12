const METRICS = [
  {id: 'metric', label: 'метрика'},
  {id: 'ai', label: 'ИИ'},
  {id: 'cqi', label: 'cqi'},
  {id: 'tqi', label: 'tqi'},
  {id: 'kpi', label: 'kpi'},
];

const BOARD = [
  'metric', 'ai', 'cqi', 'tqi', 'kpi',
  'ai', 'kpi', 'metric', 'cqi', 'tqi',
  'tqi', 'cqi', 'free', 'ai', 'metric',
  'kpi', 'metric', 'tqi', 'cqi', 'ai',
  'cqi', 'ai', 'kpi', 'metric', 'tqi',
];

const LINES = [
  [0,1,2,3,4], [5,6,7,8,9], [10,11,12,13,14], [15,16,17,18,19], [20,21,22,23,24],
  [0,5,10,15,20], [1,6,11,16,21], [2,7,12,17,22], [3,8,13,18,23], [4,9,14,19,24],
  [0,6,12,18,24], [4,8,12,16,20],
];

const board = document.querySelector('#board');
const lever = document.querySelector('#lever');
const reels = [...document.querySelectorAll('.reel')];
const status = document.querySelector('#status');
const machine = document.querySelector('#machine');
const confettiLayer = document.querySelector('#confetti');
const resetButton = document.querySelector('#reset');
const marked = new Set();
let spinning = false;
let dragStart = null;
let progress = 0;
let suppressClick = false;

function labelFor(id) {
  return id === 'free' ? 'FREE' : METRICS.find(metric => metric.id === id).label;
}

function renderBoard() {
  board.replaceChildren(...BOARD.map((id) => {
    const cell = document.createElement('div');
    cell.className = `cell${id === 'free' ? ' free marked' : ''}`;
    cell.dataset.metric = id;
    const label = document.createElement('span');
    label.textContent = labelFor(id);
    cell.append(label);
    return cell;
  }));
}

function randomMetric() {
  return METRICS[Math.floor(Math.random() * METRICS.length)];
}

function setStatus(text, isWin = false) {
  status.querySelector('span').textContent = text;
  status.classList.toggle('win', isWin);
  machine.classList.toggle('win', isWin);
}

function setHandle(nextProgress) {
  progress = Math.min(Math.max(nextProgress, 0), 1);
  lever.style.setProperty('--lever-angle', `${-14 + progress * 82}deg`);
}

function hasBingo() {
  return LINES.some(line => line.every(index => BOARD[index] === 'free' || marked.has(BOARD[index])));
}

function markMetric(metric) {
  marked.add(metric.id);
  document.querySelectorAll(`[data-metric="${metric.id}"]`).forEach(cell => cell.classList.add('marked'));
}

function launchConfetti(count) {
  const colors = ['#ef7547', '#f2b94b', '#4ca977', '#6b83c7', '#d76583'];
  const pieces = Array.from({length: count}, (_, index) => {
    const piece = document.createElement('i');
    piece.className = 'confetti';
    piece.style.setProperty('--x', `${Math.random() * 100}%`);
    piece.style.setProperty('--drift', `${-90 + Math.random() * 180}px`);
    piece.style.setProperty('--delay', `${Math.random() * .35}s`);
    piece.style.setProperty('--duration', `${1.8 + Math.random() * 1.4}s`);
    piece.style.setProperty('--rotation', `${180 + Math.random() * 720}deg`);
    piece.style.setProperty('--color', colors[index % colors.length]);
    return piece;
  });
  confettiLayer.replaceChildren(...pieces);
  window.setTimeout(() => confettiLayer.replaceChildren(), 3600);
}

function spin() {
  if (spinning) return;
  spinning = true;
  lever.disabled = true;
  setStatus('Барабаны крутятся…');
  setHandle(1);
  window.setTimeout(() => setHandle(0), 260);
  reels.forEach(reel => reel.classList.add('spinning'));

  const shuffle = window.setInterval(() => {
    reels.forEach(reel => { reel.querySelector('span').textContent = randomMetric().label; });
  }, 82);

  const win = Math.random() < .36;
  const result = win ? randomMetric() : null;
  const finalReels = win ? [result, result, result] : [randomMetric(), randomMetric(), randomMetric()];
  if (!win && finalReels.every(metric => metric.id === finalReels[0].id)) {
    finalReels[2] = METRICS[(METRICS.indexOf(finalReels[2]) + 1) % METRICS.length];
  }

  window.setTimeout(() => {
    window.clearInterval(shuffle);
    reels.forEach((reel, index) => {
      reel.classList.remove('spinning');
      reel.querySelector('span').textContent = finalReels[index].label;
    });

    if (result) {
      markMetric(result);
      const bingo = hasBingo();
      setStatus(bingo ? 'BINGO! Линия собрана' : 'Совпадение! Метрика открыта', bingo);
      launchConfetti(bingo ? 110 : 58);
    } else {
      setStatus('Почти! Попробуй ещё раз');
    }

    spinning = false;
    lever.disabled = false;
  }, 1320);
}

lever.addEventListener('click', () => {
  if (!suppressClick) spin();
});

lever.addEventListener('pointerdown', event => {
  if (spinning) return;
  dragStart = event.clientY;
  lever.setPointerCapture(event.pointerId);
});

lever.addEventListener('pointermove', event => {
  if (dragStart === null || spinning) return;
  setHandle((event.clientY - dragStart) / 86);
});

function finishDrag(event) {
  if (dragStart === null) return;
  const pulled = progress >= .42;
  dragStart = null;
  if (lever.hasPointerCapture(event.pointerId)) lever.releasePointerCapture(event.pointerId);
  if (pulled) {
    suppressClick = true;
    spin();
    window.setTimeout(() => { suppressClick = false; }, 0);
  } else {
    setHandle(0);
  }
}

lever.addEventListener('pointerup', finishDrag);
lever.addEventListener('pointercancel', finishDrag);

resetButton.addEventListener('click', () => {
  marked.clear();
  spinning = false;
  lever.disabled = false;
  setHandle(0);
  setStatus('Ручка ждёт тебя');
  confettiLayer.replaceChildren();
  reels.forEach((reel, index) => {
    reel.classList.remove('spinning');
    reel.querySelector('span').textContent = ['cqi', 'ИИ', 'kpi'][index];
  });
  renderBoard();
});

renderBoard();

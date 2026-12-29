import { addRandomTile, canMove, createBoard, move } from './game.js';

const BEST_KEY = '2048-best';
const WIN_VALUE = 2048;
const SLIDE_MS = 120;
const SWIPE_MIN_PX = 24;
const KEY_DIRECTIONS = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
};

const boardElement = document.querySelector('#board');
const tilesElement = document.querySelector('#tiles');
const rowsElement = document.querySelector('#board-rows');
const scoreElement = document.querySelector('#score');
const bestElement = document.querySelector('#best');
const liveElement = document.querySelector('#live');
const noticeElement = document.querySelector('#notice');
const noticeTitle = document.querySelector('#notice-title');
const noticeText = document.querySelector('#notice-text');
const continueButton = document.querySelector('#continue');
const restartButton = document.querySelector('#restart');
const newGameButton = document.querySelector('#new-game');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

let board;
let score;
let best = readBest();
let status; // 'playing' | 'won' | 'over'
let winShown;
let slideTimer = null;

/* 최고 점수 */
function readBest() {
  try {
    const saved = localStorage.getItem(BEST_KEY) ?? '';
    const value = /^\d+$/.test(saved) ? Number(saved) : 0;
    return Number.isSafeInteger(value) ? value : 0;
  } catch {
    return 0;
  }
}

function addScore(gained) {
  score += gained;
  if (score <= best) return;
  // 다른 탭에서 세운 더 높은 기록을 덮어쓰지 않는다.
  best = Math.max(score, readBest());
  if (best > score) return;
  try {
    localStorage.setItem(BEST_KEY, String(best));
  } catch {
    // 저장할 수 없으면 페이지를 닫을 때까지만 유지한다.
  }
}

/* 화면 그리기 */
function createTile(value, { row, col }) {
  const tile = document.createElement('div');
  tile.className = 'tile';
  tile.dataset.value = value;
  tile.dataset.digits = String(value).length;
  tile.style.setProperty('--row', row);
  tile.style.setProperty('--col', col);
  tile.textContent = value;
  return tile;
}

// 현재 판을 그대로 그린다. effects는 "행,열"을 키로 하는 효과 클래스다.
function renderTiles(effects = new Map()) {
  const tiles = [];
  board.forEach((values, row) => {
    values.forEach((value, col) => {
      if (value === 0) return;
      const tile = createTile(value, { row, col });
      const effect = effects.get(`${row},${col}`);
      if (effect) tile.classList.add(effect);
      tiles.push(tile);
    });
  });
  tilesElement.replaceChildren(...tiles);
}

function renderInfo() {
  scoreElement.textContent = score;
  bestElement.textContent = best;
  rowsElement.replaceChildren(...board.map((values, row) => {
    const item = document.createElement('li');
    item.textContent = `${row + 1}행: ${values.map((value) => value || '빈칸').join(', ')}`;
    return item;
  }));
}

function renderNotice() {
  noticeElement.hidden = status === 'playing';
  if (status === 'playing') return;

  const won = status === 'won';
  noticeTitle.textContent = won ? '2048을 만들었습니다!' : '게임 오버';
  noticeText.textContent = won ? `현재 점수 ${score}점` : `최종 점수 ${score}점`;
  continueButton.hidden = !won;
  (won ? continueButton : restartButton).focus();
}

function announce() {
  const messages = {
    playing: `점수 ${score}점`,
    won: `2048을 만들었습니다! 점수 ${score}점`,
    over: `게임 오버. 최종 점수 ${score}점`,
  };
  liveElement.textContent = messages[status];
}

/* 이동 애니메이션 */
function slideTiles(previous, motions, effects) {
  const tiles = motions.map(({ from, to }) => {
    const tile = createTile(previous[from.row][from.col], from);
    tile.classList.add('is-sliding');
    tile.dataset.toRow = to.row;
    tile.dataset.toCol = to.col;
    return tile;
  });
  tilesElement.replaceChildren(...tiles);
  // 출발 위치를 먼저 확정해야 도착 위치까지 전환 효과가 생긴다.
  tilesElement.getBoundingClientRect();
  for (const tile of tiles) {
    tile.style.setProperty('--row', tile.dataset.toRow);
    tile.style.setProperty('--col', tile.dataset.toCol);
  }
  slideTimer = setTimeout(() => finishMove(effects), SLIDE_MS);
}

function finishMove(effects) {
  clearTimeout(slideTimer);
  slideTimer = null;
  renderTiles(effects);
  renderNotice();
}

/* 게임 진행 */
function startGame() {
  clearTimeout(slideTimer);
  slideTimer = null;
  board = createBoard();
  score = 0;
  status = 'playing';
  winShown = false;

  const effects = new Map();
  board.forEach((values, row) => values.forEach((value, col) => {
    if (value) effects.set(`${row},${col}`, 'is-new');
  }));
  renderTiles(effects);
  renderInfo();
  renderNotice();
}

function play(direction) {
  // 진행 중인 애니메이션을 바로 끝내고 이번 입력을 처리한다.
  if (slideTimer !== null) finishMove();
  if (status !== 'playing') return;

  const previous = board;
  const result = move(previous, direction);
  if (!result.moved) return;

  board = addRandomTile(result.board);
  addScore(result.gained);
  if (!winShown && board.flat().includes(WIN_VALUE)) {
    winShown = true;
    status = 'won';
  } else if (!canMove(board)) {
    status = 'over';
  }

  const effects = new Map();
  for (const { to, merged } of result.motions) {
    if (merged) effects.set(`${to.row},${to.col}`, 'is-merged');
  }
  board.forEach((values, row) => values.forEach((value, col) => {
    if (value !== result.board[row][col]) effects.set(`${row},${col}`, 'is-new');
  }));

  renderInfo();
  announce();
  if (reducedMotion.matches) finishMove();
  else slideTiles(previous, result.motions, effects);
}

/* 버튼 */
newGameButton.addEventListener('click', () => {
  startGame();
  liveElement.textContent = '새 게임을 시작했습니다. 점수 0점';
});

restartButton.addEventListener('click', () => {
  startGame();
  liveElement.textContent = '새 게임을 시작했습니다. 점수 0점';
  // 안내와 함께 초점이 사라지지 않도록 판으로 옮긴다.
  boardElement.focus({ preventScroll: true });
});

continueButton.addEventListener('click', () => {
  status = canMove(board) ? 'playing' : 'over';
  renderNotice();
  if (status === 'over') announce();
  else boardElement.focus({ preventScroll: true });
});

/* 방향키 */
document.addEventListener('keydown', (event) => {
  const direction = KEY_DIRECTIONS[event.key];
  if (!direction || event.ctrlKey || event.altKey || event.shiftKey || event.metaKey) return;
  // 안내가 뜨기 전 마지막 애니메이션 동안에도 스크롤을 막는다.
  if (status !== 'playing' && slideTimer === null) return;
  event.preventDefault();
  if (!event.repeat) play(direction);
});

/* 스와이프 */
const activePointers = new Set();
let swipeStart = null;

boardElement.addEventListener('pointerdown', (event) => {
  if (event.pointerType === 'mouse') return;
  if (event.isPrimary) activePointers.clear();
  activePointers.add(event.pointerId);
  // 두 손가락 이상이면 스와이프로 보지 않는다.
  swipeStart = activePointers.size === 1 ? { x: event.clientX, y: event.clientY } : null;
});

window.addEventListener('pointerup', (event) => {
  if (!activePointers.delete(event.pointerId) || !swipeStart) return;
  const dx = event.clientX - swipeStart.x;
  const dy = event.clientY - swipeStart.y;
  swipeStart = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_MIN_PX) return;
  if (Math.abs(dx) > Math.abs(dy)) play(dx > 0 ? 'right' : 'left');
  else play(dy > 0 ? 'down' : 'up');
});

window.addEventListener('pointercancel', (event) => {
  if (activePointers.delete(event.pointerId)) swipeStart = null;
});

/* 테마: 블로그에서 고른 적이 없으면 시스템 설정 변화를 따른다. */
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (event) => {
  let saved = null;
  try {
    saved = localStorage.getItem('theme');
  } catch {
    // 읽을 수 없으면 시스템 설정을 따른다.
  }
  if (saved !== 'dark' && saved !== 'light') {
    document.documentElement.dataset.theme = event.matches ? 'dark' : 'light';
  }
});

startGame();

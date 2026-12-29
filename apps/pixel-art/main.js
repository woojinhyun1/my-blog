import {
  GRID_SIZE, PALETTE, cellAt, cellsOnLine, createGrid, isEmpty, paint, toPixels,
} from './art.js';

const FILE_NAME = 'pixel-art.png';
const SAVE_SCALE = 32;
const HISTORY_MAX = 100;
const URL_LIFETIME_MS = 60000;
const KEY_STEPS = {
  ArrowLeft: { row: 0, col: -1 },
  ArrowRight: { row: 0, col: 1 },
  ArrowUp: { row: -1, col: 0 },
  ArrowDown: { row: 1, col: 0 },
};

const gridElement = document.querySelector('#grid');
const canvas = document.querySelector('#canvas');
const cursorElement = document.querySelector('#cursor');
const paletteElement = document.querySelector('#palette');
const undoButton = document.querySelector('#undo');
const clearButton = document.querySelector('#clear');
const saveButton = document.querySelector('#save');
const messageElement = document.querySelector('#message');
const liveElement = document.querySelector('#live');
const context = canvas.getContext('2d');

let grid = createGrid();
let selectedColor = PALETTE[0].color; // 지우개는 null
let cursor = { row: 0, col: 0 };
let stroke = null; // 긋는 중인 획: { pointerId, last, before }
const history = []; // 각 동작을 하기 전의 그림

/* 화면 그리기 */
function toImageData(scale) {
  const { width, height, data } = toPixels(grid, scale);
  return new ImageData(data, width, height);
}

function renderGrid() {
  context.putImageData(toImageData(1), 0, 0);
}

function renderButtons() {
  undoButton.setAttribute('aria-disabled', String(history.length === 0));
  clearButton.setAttribute('aria-disabled', String(isEmpty(grid)));
}

function renderCursor() {
  cursorElement.style.setProperty('--row', cursor.row);
  cursorElement.style.setProperty('--col', cursor.col);
}

function announceCell() {
  const color = grid[cursor.row * GRID_SIZE + cursor.col];
  const name = PALETTE.find((item) => item.color === color)?.name ?? '빈칸';
  liveElement.textContent = `${cursor.row + 1}행 ${cursor.col + 1}열, ${name}`;
}

/* 팔레트 */
function createSwatch({ name, color }) {
  const swatch = document.createElement('label');
  swatch.className = 'swatch';
  swatch.title = name;

  const input = document.createElement('input');
  input.type = 'radio';
  input.name = 'color';
  input.autocomplete = 'off';
  input.checked = color === selectedColor;
  input.setAttribute('aria-label', name);
  input.addEventListener('change', () => {
    selectedColor = color;
  });

  const chip = document.createElement('span');
  chip.className = 'chip';
  chip.setAttribute('aria-hidden', 'true');
  if (color === null) {
    swatch.classList.add('is-eraser');
    chip.textContent = name;
  } else {
    chip.style.setProperty('--chip-color', color);
  }

  swatch.append(input, chip);
  return swatch;
}

/* 그림 바꾸기 */
function draw(cells) {
  grid = paint(grid, cells, selectedColor);
  renderGrid();
}

// 동작 하나를 마친다. 그림이 바뀌었을 때만 되돌리기 기록에 남긴다.
function commit(before) {
  if (grid.some((color, index) => color !== before[index])) {
    history.push(before);
    if (history.length > HISTORY_MAX) history.shift();
    messageElement.textContent = '';
  }
  renderButtons();
}

undoButton.addEventListener('click', () => {
  if (stroke || history.length === 0) return;
  grid = history.pop();
  renderGrid();
  renderButtons();
  messageElement.textContent = '';
  liveElement.textContent = `되돌렸습니다. ${history.length}번 더 되돌릴 수 있습니다.`;
});

clearButton.addEventListener('click', () => {
  if (stroke || isEmpty(grid)) return;
  const before = grid;
  grid = createGrid();
  renderGrid();
  commit(before);
  liveElement.textContent = '모두 지웠습니다.';
});

/* 마우스, 터치, 펜 */
function cellFromEvent(event) {
  const { left, top, width } = gridElement.getBoundingClientRect();
  return cellAt(event.clientX - left, event.clientY - top, width);
}

gridElement.addEventListener('pointerdown', (event) => {
  cursorElement.hidden = true;
  if (stroke || !event.isPrimary || event.button !== 0) return;
  // macOS에서 Ctrl+클릭은 오른쪽 클릭이다.
  if (event.pointerType === 'mouse' && event.ctrlKey) return;

  const cell = cellFromEvent(event);
  stroke = { pointerId: event.pointerId, last: cell, before: grid };
  liveElement.textContent = '';
  draw([cell]);
  try {
    gridElement.setPointerCapture(event.pointerId);
  } catch {
    // 이미 끝난 포인터는 붙잡을 수 없다. 첫 도트만 남긴다.
  }
});

gridElement.addEventListener('pointermove', (event) => {
  if (event.pointerId !== stroke?.pointerId) return;
  // 다른 버튼을 누른 채 왼쪽 버튼만 떼면 pointerup이 오지 않는다.
  if (event.pointerType === 'mouse' && !(event.buttons & 1)) {
    endStroke(event);
    return;
  }
  const cell = cellFromEvent(event);
  if (cell.row === stroke.last.row && cell.col === stroke.last.col) return;
  draw(cellsOnLine(stroke.last, cell));
  stroke.last = cell;
});

function endStroke(event) {
  if (event.pointerId !== stroke?.pointerId) return;
  const { before } = stroke;
  stroke = null;
  commit(before);
}

window.addEventListener('pointerup', endStroke);
window.addEventListener('pointercancel', endStroke);
gridElement.addEventListener('lostpointercapture', endStroke);

// 길게 눌러 그릴 때 메뉴가 획을 끊지 않게 한다.
gridElement.addEventListener('contextmenu', (event) => {
  if (stroke) event.preventDefault();
});

/* 키보드 */
gridElement.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.altKey || event.shiftKey || event.metaKey) return;
  const step = KEY_STEPS[event.key];
  const isPaintKey = event.key === ' ' || event.key === 'Enter';
  if (!step && !isPaintKey) return;
  event.preventDefault();
  if (stroke) return;

  cursorElement.hidden = false;
  if (step) {
    const clamp = (value) => Math.min(Math.max(value, 0), GRID_SIZE - 1);
    cursor = { row: clamp(cursor.row + step.row), col: clamp(cursor.col + step.col) };
    renderCursor();
  } else {
    const before = grid;
    draw([cursor]);
    commit(before);
  }
  announceCell();
});

gridElement.addEventListener('focus', () => {
  cursorElement.hidden = !gridElement.matches(':focus-visible');
});

gridElement.addEventListener('blur', () => {
  cursorElement.hidden = true;
});

/* PNG 저장 */
function createPng() {
  const image = toImageData(SAVE_SCALE);
  const output = document.createElement('canvas');
  output.width = image.width;
  output.height = image.height;
  output.getContext('2d').putImageData(image, 0, 0);
  return new Promise((resolve, reject) => {
    output.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('PNG를 만들지 못했습니다.'));
    }, 'image/png');
  });
}

saveButton.addEventListener('click', async () => {
  if (isEmpty(grid)) {
    messageElement.textContent = '먼저 그림을 그려 주세요.';
    return;
  }
  messageElement.textContent = '';
  try {
    const url = URL.createObjectURL(await createPng());
    const link = document.createElement('a');
    link.href = url;
    link.download = FILE_NAME;
    link.click();
    // 내려받기가 시작되기 전에 주소가 사라지지 않도록 늦게 해제한다.
    setTimeout(() => URL.revokeObjectURL(url), URL_LIFETIME_MS);
    messageElement.textContent = `${FILE_NAME} 파일을 내려받습니다.`;
  } catch {
    messageElement.textContent = '저장하지 못했습니다. 다시 시도해 주세요.';
  }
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

paletteElement.append(...[...PALETTE, { name: '지우개', color: null }].map(createSwatch));
renderCursor();
renderGrid();
renderButtons();

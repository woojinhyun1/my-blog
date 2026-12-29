// 그림은 길이 256의 배열이다. 칸의 위치는 row * 16 + col, 값은 '#rrggbb' 또는 빈칸인 null이다.
export const GRID_SIZE = 16;

export const PALETTE = [
  { name: '검정', color: '#000000' },
  { name: '진회색', color: '#555555' },
  { name: '연회색', color: '#aaaaaa' },
  { name: '흰색', color: '#ffffff' },
  { name: '갈색', color: '#8b4a2b' },
  { name: '살구', color: '#f6c99f' },
  { name: '빨강', color: '#e03131' },
  { name: '주황', color: '#f76707' },
  { name: '노랑', color: '#ffd43b' },
  { name: '연두', color: '#94d82d' },
  { name: '초록', color: '#2b8a3e' },
  { name: '청록', color: '#15aabf' },
  { name: '하늘', color: '#74c0fc' },
  { name: '파랑', color: '#1c5fd4' },
  { name: '보라', color: '#7b2fbe' },
  { name: '분홍', color: '#f783ac' },
];

export function createGrid() {
  return Array(GRID_SIZE * GRID_SIZE).fill(null);
}

// 한 변이 size인 격자 안의 좌표를 칸으로 바꾼다. 격자 밖이면 범위를 벗어난 값이 나온다.
export function cellAt(x, y, size) {
  return {
    row: Math.floor((y * GRID_SIZE) / size),
    col: Math.floor((x * GRID_SIZE) / size),
  };
}

// 브레젠험 직선: 두 칸을 잇는 모든 칸(양 끝 포함)
export function cellsOnLine(from, to) {
  const rowDistance = Math.abs(to.row - from.row);
  const colDistance = Math.abs(to.col - from.col);
  const rowStep = Math.sign(to.row - from.row);
  const colStep = Math.sign(to.col - from.col);
  const cells = [];
  let { row, col } = from;
  let error = colDistance - rowDistance;

  while (true) {
    cells.push({ row, col });
    if (row === to.row && col === to.col) return cells;
    const doubled = error * 2;
    if (doubled > -rowDistance) {
      error -= rowDistance;
      col += colStep;
    }
    if (doubled < colDistance) {
      error += colDistance;
      row += rowStep;
    }
  }
}

function isInside({ row, col }) {
  return row >= 0 && row < GRID_SIZE && col >= 0 && col < GRID_SIZE;
}

// 칸들을 칠한 새 그림을 돌려준다. color가 null이면 지운다.
export function paint(grid, cells, color) {
  const next = [...grid];
  for (const cell of cells) {
    if (isInside(cell)) next[cell.row * GRID_SIZE + cell.col] = color;
  }
  return next;
}

export function isEmpty(grid) {
  return grid.every((color) => color === null);
}

// 칸 하나를 scale×scale 픽셀로 채운 RGBA 데이터. 빈칸은 투명하다.
export function toPixels(grid, scale) {
  const side = GRID_SIZE * scale;
  const data = new Uint8ClampedArray(side * side * 4);
  grid.forEach((color, index) => {
    if (color === null) return;
    const rgba = [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16));
    rgba.push(255);
    const top = Math.floor(index / GRID_SIZE) * scale;
    const left = (index % GRID_SIZE) * scale;
    for (let y = top; y < top + scale; y += 1) {
      for (let x = left; x < left + scale; x += 1) {
        data.set(rgba, (y * side + x) * 4);
      }
    }
  });
  return { width: side, height: side, data };
}

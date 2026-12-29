// 2048 게임 규칙. 화면이나 저장소에 의존하지 않는 순수 함수만 둔다.
// 판은 0을 빈칸으로 쓰는 4×4 숫자 배열이다.

const SIZE = 4;
const FOUR_PROBABILITY = 0.1;

// 미는 방향 쪽 칸부터 순서대로 늘어놓은 네 줄의 좌표를 구한다.
function getLines(direction) {
  const vertical = direction === 'up' || direction === 'down';
  const reversed = direction === 'right' || direction === 'down';
  return Array.from({ length: SIZE }, (_, line) =>
    Array.from({ length: SIZE }, (_, step) => {
      const offset = reversed ? SIZE - 1 - step : step;
      return vertical ? { row: offset, col: line } : { row: line, col: offset };
    })
  );
}

export function createBoard(random = Math.random) {
  const empty = Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
  return addRandomTile(addRandomTile(empty, random), random);
}

export function addRandomTile(board, random = Math.random) {
  const next = board.map((row) => [...row]);
  const emptyCells = [];
  board.forEach((values, row) => {
    values.forEach((value, col) => {
      if (value === 0) emptyCells.push({ row, col });
    });
  });
  if (emptyCells.length === 0) return next;

  const { row, col } = emptyCells[Math.floor(random() * emptyCells.length)];
  next[row][col] = random() < FOUR_PROBABILITY ? 4 : 2;
  return next;
}

// motions의 각 항목은 { from: { row, col }, to: { row, col }, merged }이다.
export function move(board, direction) {
  const next = board.map((row) => row.map(() => 0));
  const motions = [];
  let gained = 0;

  for (const line of getLines(direction)) {
    const tiles = line.filter(({ row, col }) => board[row][col] !== 0);
    let target = 0;

    for (let i = 0; i < tiles.length; i += 1) {
      const from = tiles[i];
      const partner = tiles[i + 1];
      const to = line[target];
      const value = board[from.row][from.col];
      const merged = partner !== undefined && board[partner.row][partner.col] === value;

      next[to.row][to.col] = merged ? value * 2 : value;
      motions.push({ from, to, merged });
      if (merged) {
        motions.push({ from: partner, to, merged });
        gained += value * 2;
        // 짝이 된 타일은 이번 이동에서 다시 쓰지 않는다.
        i += 1;
      }
      target += 1;
    }
  }

  const moved = motions.some(({ from, to }) => from.row !== to.row || from.col !== to.col);
  return { board: next, gained, moved, motions };
}

export function canMove(board) {
  return board.some((values, row) =>
    values.some((value, col) =>
      value === 0 ||
      (col + 1 < SIZE && value === values[col + 1]) ||
      (row + 1 < SIZE && value === board[row + 1][col])
    )
  );
}

const SIZE = 8;
const COLORS = ["#6d78ff", "#22c7ad", "#f0b44c", "#f16d91", "#9b69ef", "#43a8e9"];

const SHAPES = [
  [[1]],
  [[1, 1]],
  [[1], [1]],
  [[1, 1, 1]],
  [[1], [1], [1]],
  [[1, 1], [1, 1]],
  [[1, 1, 1], [1, 0, 0]],
  [[1, 1, 1], [0, 0, 1]],
  [[1, 1, 1], [0, 1, 0]],
  [[1, 1], [1, 1], [1, 1]],
  [[1, 1, 1, 1]],
  [[1], [1], [1], [1]],
];

const boardElement = document.querySelector("#board");
const piecesElement = document.querySelector("#pieces");
const scoreElement = document.querySelector("#score");
const bestElement = document.querySelector("#best");
const shiftCountElement = document.querySelector("#shift-count");
const meterFill = document.querySelector("#meter-fill");
const gravityPercent = document.querySelector("#gravity-percent");
const gravityButton = document.querySelector("#gravity-button");
const gameOverElement = document.querySelector("#game-over");
const toastElement = document.querySelector("#toast");

let board = [];
let pieces = [];
let score = 0;
let best = Number(localStorage.getItem("blocktwist-best") || 0);
let gravity = 0;
let shifts = 0;
let dragState = null;

function createBoard() {
  board = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
  score = 0;
  gravity = 0;
  shifts = 0;
  gameOverElement.hidden = true;
  renderPieces();
  updateHud();
  renderBoard();
}

function randomPiece() {
  const shape = SHAPES[Math.floor(Math.random() * SHAPES.length)].map(row => [...row]);
  return { shape, color: COLORS[Math.floor(Math.random() * COLORS.length)], used: false };
}

function renderPieces() {
  pieces = [randomPiece(), randomPiece(), randomPiece()];
  piecesElement.innerHTML = "";

  pieces.forEach((piece, pieceIndex) => {
    const slot = document.createElement("div");
    slot.className = "piece-slot";
    slot.dataset.pieceIndex = pieceIndex;

    const grid = document.createElement("div");
    grid.className = "piece-grid";
    grid.style.setProperty("--piece-color", piece.color);
    grid.style.gridTemplateColumns = `repeat(${piece.shape[0].length}, 18px)`;

    piece.shape.forEach(row => row.forEach(value => {
      const cell = document.createElement("div");
      cell.className = value ? "piece-cell" : "piece-cell empty";
      grid.appendChild(cell);
    }));

    slot.appendChild(grid);
    slot.addEventListener("pointerdown", event => beginDrag(event, pieceIndex, slot, grid));
    piecesElement.appendChild(slot);
  });

  checkGameOver();
}

function renderBoard() {
  boardElement.innerHTML = "";
  board.forEach((row, rowIndex) => row.forEach((color, colIndex) => {
    const cell = document.createElement("div");
    cell.className = "cell";
    cell.dataset.row = rowIndex;
    cell.dataset.col = colIndex;
    cell.setAttribute("role", "gridcell");
    if (color) {
      cell.classList.add("block");
      cell.style.setProperty("--piece-color", color);
    }
    boardElement.appendChild(cell);
  }));
}

function beginDrag(event, pieceIndex, slot, grid) {
  if (pieces[pieceIndex].used) return;
  event.preventEventDefault?.();
  event.preventDefault();

  const rect = grid.getBoundingRect?.() || grid.getBoundingClientRect();
  const clone = grid.cloneNode(true);
  clone.className = "piece-grid dragging";
  document.body.appendChild(clone);

  dragState = {
    pieceIndex,
    slot,
    original: grid,
    clone,
    offsetX: rect.width / 2,
    offsetY: rect.height / 2,
  };

  moveClone(event.clientX, event.clientY);
  grid.style.visibility = "hidden";
  window.addEventListener("pointermove", onDragMove);
  window.addEventListener("pointerup", endDrag, { once: true });
}

function moveClone(clientX, clientY) {
  if (!dragState) return;
  dragState.clone.style.left = `${clientX - dragState.offsetX}px`;
  dragState.clone.style.top = `${clientY - dragState.offsetY}px`;
  previewPiece(clientX, clientY);
}

function onDragMove(event) {
  moveClone(event.clientX, event.clientY);
}

function getDropPosition(clientX, clientY) {
  const boardRect = boardElement.getBoundingClientRect();
  const piece = pieces[dragState.pieceIndex];
  const shapeWidth = piece.shape[0].length;
  const shapeHeight = piece.shape.length;
  const cellSize = boardRect.width / SIZE;

  const col = Math.round((clientX - boardRect.left - (shapeWidth * cellSize) / 2) / cellSize);
  const row = Math.round((clientY - boardRect.top - (shapeHeight * cellSize) / 2) / cellSize);
  return { row, col };
}

function previewPiece(clientX, clientY) {
  clearPreview();
  if (!dragState) return;
  const piece = pieces[dragState.pieceIndex];
  const { row, col } = getDropPosition(clientX, clientY);
  const valid = canPlace(piece.shape, row, col);

  piece.shape.forEach((shapeRow, shapeRowIndex) => {
    shapeRow.forEach((value, shapeColIndex) => {
      if (!value) return;
      const targetRow = row + shapeRowIndex;
      const targetCol = col + shapeColIndex;
      if (targetRow >= 0 && targetRow < SIZE && targetCol >= 0 && targetCol < SIZE) {
        const cell = boardElement.children[targetRow * SIZE + targetCol];
        cell.classList.add(valid ? "preview" : "preview-invalid");
      }
    });
  });
}

function clearPreview() {
  boardElement.querySelectorAll(".preview, .preview-invalid").forEach(cell => {
    cell.classList.remove("preview", "preview-invalid");
  });
}

function endDrag(event) {
  if (!dragState) return;
  const piece = pieces[dragState.pieceIndex];
  const { row, col } = getDropPosition(event.clientX, event.clientY);

  if (canPlace(piece.shape, row, col)) {
    placePiece(piece, row, col);
  }

  dragState.clone.remove();
  dragState.original.style.visibility = "";
  dragState = null;
  clearPreview();
  window.removeEventListener("pointermove", onDragMove);
  renderBoard();
}

function canPlace(shape, row, col) {
  return shape.every((shapeRow, rowIndex) => shapeRow.every((value, colIndex) => {
    if (!value) return true;
    const targetRow = row + rowIndex;
    const targetCol = col + colIndex;
    return targetRow >= 0 && targetRow < SIZE &&
      targetCol >= 0 && targetCol < SIZE &&
      board[targetRow][targetCol] === null;
  }));
}

function placePiece(piece, row, col) {
  piece.shape.forEach((shapeRow, rowIndex) => {
    shapeRow.forEach((value, colIndex) => {
      if (value) board[row + rowIndex][col + colIndex] = piece.color;
    });
  });

  piece.used = true;
  const slot = piecesElement.querySelector(`[data-piece-index="${pieces.indexOf(piece)}"]`);
  if (slot) slot.classList.add("used");

  score += piece.shape.flat().filter(Boolean).length * 10;
  clearCompleteLines();

  if (pieces.every(item => item.used)) renderPieces();
  else checkGameOver();
  updateHud();
}

function clearCompleteLines() {
  const rows = [];
  const cols = [];

  board.forEach((row, rowIndex) => {
    if (row.every(Boolean)) rows.push(rowIndex);
  });

  for (let col = 0; col < SIZE; col++) {
    if (board.every(row => row[col])) cols.push(col);
  }

  if (!rows.length && !cols.length) return;

  const lineCount = rows.length + cols.length;
  const cellsToClear = new Set();
  rows.forEach(row => {
    for (let col = 0; col < SIZE; col++) cellsToClear.add(`${row}-${col}`);
  });
  cols.forEach(col => {
    for (let row = 0; row < SIZE; row++) cellsToClear.add(`${row}-${col}`);
  });

  cellsToClear.forEach(key => {
    const [row, col] = key.split("-").map(Number);
    const cell = boardElement.children[row * SIZE + col];
    cell?.classList.add("clearing");
  });

  setTimeout(() => {
    cellsToClear.forEach(key => {
      const [row, col] = key.split("-").map(Number);
      board[row][col] = null;
    });
    score += lineCount * 100;
    gravity = Math.min(100, gravity + lineCount * 25);
    updateHud();
    renderBoard();
  }, 250);

  showToast(lineCount > 1 ? `${lineCount}x COMBO!` : "LINE CLEAR!");
}

function gravityShift() {
  if (gravity < 100) return;

  const newBoard = board.map(row => [...row]);
  const clockwise = newBoard[0].map((_, col) => newBoard.map(row => row[col]).reverse());
  board = settle(clockwise);
  gravity = 0;
  shifts++;
  score += 250;
  renderBoard();

  setTimeout(() => {
    clearCompleteLines();
    updateHud();
    checkGameOver();
  }, 180);

  showToast("GRAVITY SHIFT!");
}

function settle(matrix) {
  const result = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
  for (let col = 0; col < SIZE; col++) {
    const blocks = [];
    for (let row = 0; row < SIZE; row++) {
      if (matrix[row][col]) blocks.push(matrix[row][col]);
    }
    for (let row = SIZE - blocks.length, index = 0; row < SIZE; row++, index++) {
      result[row][col] = blocks[index];
    }
  }
  return result;
}

function updateHud() {
  if (score > best) {
    best = score;
    localStorage.setItem("blocktwist-best", String(best));
  }
  scoreElement.textContent = score;
  bestElement.textContent = best;
  shiftCountElement.textContent = shifts;
  gravityPercent.textContent = `${gravity}%`;
  meterFill.style.width = `${gravity}%`;
  gravityButton.disabled = gravity < 100;
  gravityButton.classList.toggle("ready", gravity >= 100);
}

function checkGameOver() {
  if (pieces.length && pieces.every(piece => piece.used)) return;
  const canMove = pieces.some(piece => !piece.used && board.some((_, row) => {
    return board[row].some((_, col) => canPlace(piece.shape, row, col));
  }));
  if (!canMove) gameOverElement.hidden = false;
}

function showToast(message) {
  toastElement.textContent = message;
  toastElement.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toastElement.classList.remove("show"), 900);
}

gravityButton.addEventListener("click", gravityShift);
document.querySelector("#new-game").addEventListener("click", createBoard);
document.querySelector("#retry").addEventListener("click", createBoard);

createBoard();

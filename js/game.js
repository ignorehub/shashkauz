/* O'yin boshqaruvi, render va UI */
const boardEl = document.getElementById('board');
const turnEl = document.getElementById('turnColor');
const whiteCountEl = document.getElementById('whiteCount');
const blackCountEl = document.getElementById('blackCount');
const historyList = document.getElementById('historyList');
const undoBtn = document.getElementById('undoBtn');
const newGameBtn = document.getElementById('newGameBtn');
const resultModal = document.getElementById('resultModal');
const resultTitle = document.getElementById('resultTitle');
const resultMessage = document.getElementById('resultMessage');
const playAgainBtn = document.getElementById('playAgainBtn');
const modalBackdrop = document.getElementById('modalBackdrop');

const { WHITE, BLACK, createBoard, getValidMoves, getPieceValidMoves,
  hasMoreCaptures, applyMove, countPieces, squareName, opponent } = window.CheckersRules;

let state = null;

function colorName(c) { return c === WHITE ? 'Oq' : 'Qora'; }
function opponentColor(c) { return c === WHITE ? BLACK : WHITE; }

function deepCopyBoard(b) { return b.map(row => row.map(cell => cell ? { ...cell } : null)); }

function newGame() {
  state = {
    board: createBoard(),
    turn: WHITE,
    selected: null,
    validMoves: [],
    history: [],
    moveStack: [],
    gameOver: false,
    winner: null,
    whiteCount: 12,
    blackCount: 12,
    pliesWithoutProgress: 0,
    lastMove: null
  };
  render();
  save();
}

function save() {
  const persist = {
    board: state.board,
    turn: state.turn,
    history: state.history,
    whiteCount: state.whiteCount,
    blackCount: state.blackCount,
    pliesWithoutProgress: state.pliesWithoutProgress,
    gameOver: state.gameOver,
    winner: state.winner,
    lastMove: state.lastMove
  };
  window.CheckersStorage.save(persist);
}

function loadSaved() {
  const s = window.CheckersStorage.load();
  if (!s) { newGame(); return; }
  if (!Array.isArray(s.board) || s.board.length !== 8) { newGame(); return; }
  state = {
    board: s.board,
    turn: s.turn,
    selected: null,
    validMoves: [],
    history: s.history || [],
    moveStack: [],
    gameOver: !!s.gameOver,
    winner: s.winner || null,
    whiteCount: s.whiteCount ?? countPieces(s.board, WHITE),
    blackCount: s.blackCount ?? countPieces(s.board, BLACK),
    pliesWithoutProgress: s.pliesWithoutProgress ?? 0,
    lastMove: s.lastMove || null
  };
  render();
  if (state.gameOver) showResult();
}

function selectPiece(r, c) {
  if (state.gameOver) return;
  const p = state.board[r][c];
  if (state.selected && state.selected.r === r && state.selected.c === c) {
    state.selected = null;
    state.validMoves = [];
    render();
    return;
  }
  if (p && p.color === state.turn) {
    state.selected = { r, c };
    state.validMoves = getPieceValidMoves(state.board, p, r, c);
    render();
  } else {
    state.selected = null;
    state.validMoves = [];
    render();
  }
}

function applyMoveToState(move) {
  const prev = {
    board: deepCopyBoard(state.board),
    turn: state.turn,
    whiteCount: state.whiteCount,
    blackCount: state.blackCount,
    pliesWithoutProgress: state.pliesWithoutProgress,
    historyLen: state.history.length,
    lastMove: state.lastMove
  };
  state.moveStack.push(prev);

  const moved = state.board[move.from.r][move.from.c];
  const wasMan = !moved.king;

  state.board = applyMove(state.board, move);
  state.lastMove = move;

  move.captured.forEach(() => {
    if (state.turn === WHITE) state.blackCount--;
    else state.whiteCount--;
  });

  if (move.captured.length > 0 || wasMan) state.pliesWithoutProgress = 0;
  else state.pliesWithoutProgress++;

  const cn = colorName(state.turn);
  const cap = move.captured.length > 0 ? '\u00D7' : '\u2013';
  const kingTag = move.kinged ? ' (dama)' : '';
  state.history.push((state.history.length + 1) + '. ' + cn + ': ' +
    squareName(move.from.r, move.from.c) + cap + squareName(move.to.r, move.to.c) + kingTag);

  const piece = state.board[move.to.r][move.to.c];
  const canContinue = move.captured.length > 0 && piece &&
    hasMoreCaptures(state.board, piece, move.to.r, move.to.c);

  if (canContinue) {
    state.selected = { r: move.to.r, c: move.to.c };
    state.validMoves = getPieceValidMoves(state.board, piece, move.to.r, move.to.c);
    render();
    save();
    return;
  }

  state.turn = opponentColor(state.turn);
  state.selected = null;
  state.validMoves = [];
  checkGameOver();
  render();
  save();
}

function undo() {
  if (state.moveStack.length === 0) return;
  const prev = state.moveStack.pop();
  state.board = prev.board;
  state.turn = prev.turn;
  state.whiteCount = prev.whiteCount;
  state.blackCount = prev.blackCount;
  state.pliesWithoutProgress = prev.pliesWithoutProgress;
  state.history.length = prev.historyLen;
  state.lastMove = prev.lastMove;
  state.selected = null;
  state.validMoves = [];
  state.gameOver = false;
  state.winner = null;
  hideResult();
  render();
  save();
}

function checkGameOver() {
  const moves = getValidMoves(state.board, state.turn);
  if (moves.length === 0) {
    state.gameOver = true;
    if (state.pliesWithoutProgress >= 30) state.winner = 'draw';
    else state.winner = opponentColor(state.turn);
    showResult();
  }
}

function showResult() {
  if (state.winner === 'draw') {
    resultTitle.textContent = 'Durang';
    resultMessage.textContent = "O'yin durang bo'ldi (yurishlar yo'q).";
  } else {
    const cn = colorName(state.winner);
    resultTitle.textContent = cn + " g‘olib bo‘ldi!";
    resultMessage.textContent = "Raqibning donalari yo‘q yoki u uchun yurish imkoniyati yo‘q.";
  }
  resultModal.classList.add('open');
}

function hideResult() { resultModal.classList.remove('open'); }

function renderBoard() {
  boardEl.innerHTML = '';
  const frag = document.createDocumentFragment();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = document.createElement('div');
      sq.className = 'square ' + ((r + c) % 2 === 1 ? 'dark' : 'light');
      sq.dataset.r = r;
      sq.dataset.c = c;
      const p = state.board[r][c];
      if (p) {
        const piece = document.createElement('div');
        piece.className = 'piece ' + p.color + (p.king ? ' king' : '');
        piece.dataset.r = r;
        piece.dataset.c = c;
        sq.appendChild(piece);
      }
      if (state.selected && state.selected.r === r && state.selected.c === c) sq.classList.add('selected');
      if (state.lastMove &&
        ((state.lastMove.from.r === r && state.lastMove.from.c === c) ||
         (state.lastMove.to.r === r && state.lastMove.to.c === c))) {
        sq.classList.add('last-move');
      }
      state.validMoves.forEach(m => {
        if (m.to.r === r && m.to.c === c) {
          const d = document.createElement('div');
          d.className = 'move-dot' + (m.captured.length > 0 ? ' capture' : '');
          sq.appendChild(d);
        }
      });
      frag.appendChild(sq);
    }
  }
  boardEl.appendChild(frag);
}

function renderUI() {
  turnEl.textContent = colorName(state.turn);
  whiteCountEl.textContent = state.whiteCount;
  blackCountEl.textContent = state.blackCount;
  undoBtn.disabled = state.moveStack.length === 0;
  historyList.innerHTML = state.history.map(function (h) { return '<li>' + h + '</li>'; }).join('');
}

function render() {
  renderBoard();
  renderUI();
}

boardEl.addEventListener('click', function (e) {
  if (state.gameOver) return;
  const sq = e.target.closest('.square');
  if (!sq) return;
  const r = Number(sq.dataset.r);
  const c = Number(sq.dataset.c);
  const p = state.board[r][c];
  if (p && p.color === state.turn) { selectPiece(r, c); return; }
  if (state.selected) {
    const move = state.validMoves.find(function (m) { return m.to.r === r && m.to.c === c; });
    if (move) { applyMoveToState(move); return; }
  }
  state.selected = null;
  state.validMoves = [];
  render();
});

undoBtn.addEventListener('click', undo);
newGameBtn.addEventListener('click', newGame);
playAgainBtn.addEventListener('click', function () { hideResult(); newGame(); });
modalBackdrop.addEventListener('click', hideResult);

loadSaved();

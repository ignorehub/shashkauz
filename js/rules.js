/* Rus shashkasi qoidalari: 8x8 taxta, faqat qora kataklar, 12 dona har bir tarafa,
   majburiy urish, orqaga urish (oddiy donada), dama (uzoq yurish/urish), ketma-ket urish. */
window.CheckersRules = (function () {
  const ROWS = 8;
  const COLS = 8;
  const WHITE = 'white';
  const BLACK = 'black';
  const DIAGONALS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

  function inBounds(r, c) { return r >= 0 && r < ROWS && c >= 0 && c < COLS; }
  function opponent(color) { return color === WHITE ? BLACK : WHITE; }
  function forwardDir(color) { return color === WHITE ? 1 : -1; }

  function createBoard() {
    const board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if ((r + c) % 2 === 1) {
          if (r < 3) board[r][c] = { color: WHITE, king: false };
          else if (r > 4) board[r][c] = { color: BLACK, king: false };
        }
      }
    }
    return board;
  }

  function getPieceMoves(board, piece, r, c) {
    const moves = [];
    const color = piece.color;
    const fwd = forwardDir(color);

    const simpleDirs = piece.king ? DIAGONALS : [[fwd, -1], [fwd, 1]];
    for (const [dr, dc] of simpleDirs) {
      if (piece.king) {
        let nr = r + dr, nc = c + dc;
        while (inBounds(nr, nc) && board[nr][nc] === null) {
          moves.push({ from: { r, c }, to: { r: nr, c: nc }, captured: [] });
          nr += dr; nc += dc;
        }
      } else {
        const nr = r + fwd, nc = c + dc;
        if (inBounds(nr, nc) && board[nr][nc] === null) {
          moves.push({ from: { r, c }, to: { r: nr, c: nc }, captured: [] });
        }
      }
    }

    for (const [dr, dc] of DIAGONALS) {
      if (piece.king) {
        let nr = r + dr, nc = c + dc;
        let jumped = null;
        while (inBounds(nr, nc)) {
          const cell = board[nr][nc];
          if (cell === null) {
            if (jumped) moves.push({ from: { r, c }, to: { r: nr, c: nc }, captured: [jumped] });
          } else if (cell.color === color) {
            break;
          } else {
            if (jumped) break;
            jumped = { r: nr, c: nc };
          }
          nr += dr; nc += dc;
        }
      } else {
        const mr = r + dr, mc = c + dc;
        const lr = r + 2 * dr, lc = c + 2 * dc;
        if (inBounds(lr, lc) && board[mr][mc] && board[mr][mc].color === opponent(color) && board[lr][lc] === null) {
          moves.push({ from: { r, c }, to: { r: lr, c: lc }, captured: [{ r: mr, c: mc }] });
        }
      }
    }
    return moves;
  }

  function getValidMoves(board, color) {
    let moves = [];
    let anyCapture = false;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const p = board[r][c];
        if (!p || p.color !== color) continue;
        const ms = getPieceMoves(board, p, r, c);
        if (ms.some(m => m.captured.length > 0)) anyCapture = true;
        moves.push(...ms);
      }
    }
    if (anyCapture) moves = moves.filter(m => m.captured.length > 0);
    return moves;
  }

  function getPieceValidMoves(board, piece, r, c) {
    let moves = getPieceMoves(board, piece, r, c);
    let anyCapture = false;
    outer: for (let rr = 0; rr < ROWS; rr++) {
      for (let cc = 0; cc < COLS; cc++) {
        const p2 = board[rr][cc];
        if (p2 && p2.color === piece.color) {
          const m2 = getPieceMoves(board, p2, rr, cc);
          if (m2.some(m => m.captured.length > 0)) { anyCapture = true; break outer; }
        }
      }
    }
    if (anyCapture) moves = moves.filter(m => m.captured.length > 0);
    return moves;
  }

  function hasMoreCaptures(board, piece, r, c) {
    return getPieceMoves(board, piece, r, c).some(m => m.captured.length > 0);
  }

  function applyMove(board, move) {
    const b = board.map(row => row.map(cell => cell ? { ...cell } : null));
    const piece = b[move.from.r][move.from.c];
    b[move.from.r][move.from.c] = null;
    let kinged = false;
    if (!piece.king) {
      const lastRow = piece.color === WHITE ? ROWS - 1 : 0;
      if (move.to.r === lastRow) { piece.king = true; kinged = true; }
    }
    b[move.to.r][move.to.c] = piece;
    move.captured.forEach(cp => { b[cp.r][cp.c] = null; });
    move.kinged = kinged;
    return b;
  }

  function countPieces(board, color) {
    let n = 0;
    for (const row of board) for (const cell of row) if (cell && cell.color === color) n++;
    return n;
  }

  function squareName(r, c) { return 'abcdefgh'[c] + String(8 - r); }

  return {
    WHITE, BLACK, ROWS, COLS,
    createBoard,
    getValidMoves,
    getPieceValidMoves,
    hasMoreCaptures,
    applyMove,
    countPieces,
    squareName,
    opponent
  };
})();

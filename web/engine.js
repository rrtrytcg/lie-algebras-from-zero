// Exact-integer algebraic engine for Lie Algebras from Zero (web interactive layer).
// Mirrors src/liezero/exact_mat.py and src/liezero/examples.py verbatim (Conventions C-01..C-10).
// Zero floating-point arithmetic is used in any algebraic operation.

export const R_X = [
  [1, 0, 0],
  [0, 0, -1],
  [0, 1, 0],
];

export const R_Y = [
  [0, 0, 1],
  [0, 1, 0],
  [-1, 0, 0],
];

export const R_Z = [
  [0, -1, 0],
  [1, 0, 0],
  [0, 0, 1],
];

export const L_X = [
  [0, 0, 0],
  [0, 0, -1],
  [0, 1, 0],
];

export const L_Y = [
  [0, 0, 1],
  [0, 0, 0],
  [-1, 0, 0],
];

export const L_Z = [
  [0, -1, 0],
  [1, 0, 0],
  [0, 0, 0],
];

export const K2_X = [
  [0, 1, 0],
  [0, 0, 0],
  [0, 0, 0],
];

export const K2_Y = [
  [0, 0, 0],
  [0, 0, 1],
  [0, 0, 0],
];

export const K2_Z = [
  [0, 0, 1],
  [0, 0, 0],
  [0, 0, 0],
];

export const SL2_H = [
  [1, 0],
  [0, -1],
];

export const SL2_E = [
  [0, 1],
  [0, 0],
];

export const SL2_F = [
  [0, 0],
  [1, 0],
];

export function identityMat(n) {
  return Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (_, c) => (r === c ? 1 : 0))
  );
}

export function matMul(A, B) {
  const nrows = A.length;
  const inner = A[0].length;
  const ncols = B[0].length;
  const out = [];
  for (let r = 0; r < nrows; r++) {
    const row = [];
    for (let c = 0; c < ncols; c++) {
      let s = 0;
      for (let k = 0; k < inner; k++) s += A[r][k] * B[k][c];
      row.push(s === 0 ? 0 : s); // avoid -0
    }
    out.push(row);
  }
  return out;
}

export function matSub(A, B) {
  return A.map((row, r) =>
    row.map((v, c) => {
      const d = v - B[r][c];
      return d === 0 ? 0 : d;
    })
  );
}

export function matAdd(A, B) {
  return A.map((row, r) =>
    row.map((v, c) => {
      const s = v + B[r][c];
      return s === 0 ? 0 : s;
    })
  );
}

export function matScale(k, A) {
  return A.map((row) =>
    row.map((v) => {
      const p = k * v;
      return p === 0 ? 0 : p;
    })
  );
}

export function commutator(A, B) {
  return matSub(matMul(A, B), matMul(B, A));
}

export function applyMove(M, vec) {
  return M.map((row) => {
    const s = row.reduce((acc, v, i) => acc + v * vec[i], 0);
    return s === 0 ? 0 : s;
  });
}

export function matEq(A, B) {
  if (A.length !== B.length || A[0].length !== B[0].length) return false;
  for (let r = 0; r < A.length; r++) {
    for (let c = 0; c < A[0].length; c++) {
      if (A[r][c] !== B[r][c]) return false;
    }
  }
  return true;
}

export function isZeroMat(M) {
  return M.every((row) => row.every((v) => v === 0));
}

export function isStrictlyUpperTriangular(M) {
  const n = M.length;
  if (n === 0 || M[0].length !== n) return false;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c <= r; c++) {
      if (M[r][c] !== 0) return false;
    }
  }
  return true;
}

export function checkM1Challenge(M) {
  if (!isStrictlyUpperTriangular(M)) {
    return {
      passed: false,
      title: "Not strictly upper-triangular",
      detail:
        "Every entry on or below the main diagonal (the shaded cells) must be 0 so the move stays inside K_2.",
    };
  }
  if (isZeroMat(M)) {
    return {
      passed: false,
      title: "All zeros doesn't count!",
      detail:
        "The zero matrix commutes with everything trivially. Put at least one nonzero integer in the upper-right cells.",
    };
  }
  const cx = commutator(M, K2_X);
  const cy = commutator(M, K2_Y);
  if (!isZeroMat(cx) || !isZeroMat(cy)) {
    return {
      passed: false,
      title: "Doesn't commute with both X and Y",
      detail:
        "Look at the two commutator grids below — at least one leftover is nonzero. Try moving your nonzero number to a different upper-triangular cell!",
      cx,
      cy,
    };
  }
  return {
    passed: true,
    title: `Exact match! (${M[0][2]} × K2_Z)`,
    detail:
      "Strictly upper-triangular, nonzero, and both [M, X] and [M, Y] are identically 0! Only multiples of the top-right corner Z are invisible to both X and Y.",
    cx,
    cy,
  };
}

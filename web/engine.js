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

// ---------------------------------------------------------------------------
// Modules 2 & 3: Exact mod-p matrix reduction + basis-table algebras
// ---------------------------------------------------------------------------

export function matMod(M, p) {
  return M.map((row) => row.map((v) => ((v % p) + p) % p));
}

export function jacobiSumMat(A, B, C) {
  return matAdd(
    matAdd(commutator(A, commutator(B, C)), commutator(B, commutator(C, A))),
    commutator(C, commutator(A, B))
  );
}

function buildAlgebra(name, basis, skewPairs, modulus = null) {
  const dim = basis.length;
  const idx = Object.fromEntries(basis.map((b, i) => [b, i]));
  const norm = (x) => (modulus === null ? (x === 0 ? 0 : x) : ((x % modulus) + modulus) % modulus);
  const table = new Map();
  for (const [a, b, rhs] of skewPairs) {
    const ia = idx[a];
    const ib = idx[b];
    const vec = Array(dim).fill(0);
    for (const [k, c] of Object.entries(rhs)) vec[idx[k]] += c;
    table.set(`${ia},${ib}`, vec.map(norm));
    if (ia !== ib) {
      table.set(`${ib},${ia}`, vec.map((v) => norm(-v)));
    }
  }
  return { name, basis, dim, modulus, table, norm };
}

export const ALG_K2 = buildAlgebra("K_2 (Heisenberg)", ["A", "B", "e_AB"], [
  ["A", "B", { e_AB: 1 }],
]);

export const ALG_P3 = buildAlgebra("P_3 (path A — B — C)", ["A", "B", "C", "e_AB", "e_BC"], [
  ["A", "B", { e_AB: 1 }],
  ["B", "C", { e_BC: 1 }],
]);

export const ALG_SL2 = buildAlgebra("sl_2 (over Z)", ["H", "E", "F"], [
  ["H", "E", { E: 2 }],
  ["H", "F", { F: -2 }],
  ["E", "F", { H: 1 }],
]);

export const ALG_SL2_F2 = buildAlgebra(
  "sl_2 (mod 2)",
  ["H", "E", "F"],
  [
    ["H", "E", { E: 2 }],
    ["H", "F", { F: -2 }],
    ["E", "F", { H: 1 }],
  ],
  2
);

export const ALG_F2_TRAP = {
  name: "F_2 skew-symmetry trap",
  basis: ["x"],
  dim: 1,
  modulus: 2,
  norm: (x) => ((x % 2) + 2) % 2,
  table: new Map([["0,0", [1]]]),
};

export function algBracketBasis(alg, i, j) {
  return alg.table.get(`${i},${j}`) || Array(alg.dim).fill(0);
}

export function formatAlgVec(alg, vec) {
  const parts = [];
  for (let i = 0; i < alg.dim; i++) {
    const c = alg.norm(vec[i]);
    if (c === 0) continue;
    const name = alg.basis[i];
    if (c === 1) parts.push(name);
    else if (c === -1 && alg.modulus === null) parts.push(`-${name}`);
    else parts.push(`${c}${name}`);
  }
  return parts.length ? parts.join(" + ").replace(/\+ -/g, "− ") : "0";
}

export function checkSkewSymmetry(alg) {
  for (let i = 0; i < alg.dim; i++) {
    for (let j = 0; j < alg.dim; j++) {
      const a = algBracketBasis(alg, i, j);
      const b = algBracketBasis(alg, j, i);
      for (let k = 0; k < alg.dim; k++) {
        if (alg.norm(a[k] + b[k]) !== 0) return false;
      }
    }
  }
  return true;
}

export function checkStrictAlternation(alg) {
  for (let i = 0; i < alg.dim; i++) {
    const self = algBracketBasis(alg, i, i);
    if (self.some((v) => alg.norm(v) !== 0)) return false;
  }
  return checkSkewSymmetry(alg);
}

export function centerBasis(alg) {
  const out = [];
  for (let i = 0; i < alg.dim; i++) {
    let ok = true;
    for (let j = 0; j < alg.dim; j++) {
      if (algBracketBasis(alg, i, j).some((v) => alg.norm(v) !== 0)) {
        ok = false;
        break;
      }
    }
    if (ok) out.push(alg.basis[i]);
  }
  return out;
}

export function checkSubalgebraSubset(alg, chosenNames) {
  const chosenSet = new Set(chosenNames);
  const chosenIdx = alg.basis
    .map((b, i) => (chosenSet.has(b) ? i : -1))
    .filter((i) => i >= 0);
  for (const i of chosenIdx) {
    for (const j of chosenIdx) {
      const res = algBracketBasis(alg, i, j);
      for (let k = 0; k < alg.dim; k++) {
        if (alg.norm(res[k]) !== 0 && !chosenSet.has(alg.basis[k])) {
          return {
            ok: false,
            leak: `[${alg.basis[i]}, ${alg.basis[j]}] = ${formatAlgVec(alg, res)} escapes outside {${[...chosenSet].join(", ")}}`,
          };
        }
      }
    }
  }
  return { ok: true, leak: null };
}


export function checkIdealSubset(alg, chosenNames) {
  const chosenSet = new Set(chosenNames);
  const chosenIdx = alg.basis
    .map((b, i) => (chosenSet.has(b) ? i : -1))
    .filter((i) => i >= 0);
  for (let i = 0; i < alg.dim; i++) {
    for (const j of chosenIdx) {
      const res = algBracketBasis(alg, i, j);
      for (let k = 0; k < alg.dim; k++) {
        if (alg.norm(res[k]) !== 0 && !chosenSet.has(alg.basis[k])) {
          return {
            ok: false,
            leak: `[${alg.basis[i]}, ${alg.basis[j]}] = ${formatAlgVec(alg, res)} escapes outside {${[...chosenSet].join(", ")}}`,
          };
        }
      }
    }
  }
  return { ok: true, leak: null };
}

// ---------------------------------------------------------------------------
// Module 4: Exact Derived Series & Lower Central Series (zero floats)
// ---------------------------------------------------------------------------

export const ALG_E2 = buildAlgebra("E_2 (abelian, 2 dots)", ["A", "B"], []);
export const ALG_B2 = buildAlgebra("B_2 = span(H, E)", ["H", "E"], [
  ["H", "E", { E: 2 }],
]);

function gcdInt(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    [x, y] = [y, x % y];
  }
  return x;
}

function primitiveRow(row) {
  let g = 0;
  let sign = 1;
  for (const v of row) {
    if (v !== 0) {
      if (g === 0) sign = v < 0 ? -1 : 1;
      g = gcdInt(g, Math.abs(v));
    }
  }
  return g === 0 ? row : row.map((v) => (sign * v) / g);
}

function exactSpanBasis(vectors) {
  const pivots = new Map();
  for (const raw of vectors) {
    let row = raw.slice();
    const cols = [...pivots.keys()].sort((a, b) => a - b);
    for (const col of cols) {
      if (row[col] !== 0) {
        const prow = pivots.get(col);
        const a = row[col];
        const b = prow[col];
        const g = gcdInt(a, b);
        const mRow = b / g;
        const mP = a / g;
        row = row.map((r, i) => {
          const val = mRow * r - mP * prow[i];
          return val === 0 ? 0 : val;
        });
      }
    }
    const lead = row.findIndex((v) => v !== 0);
    if (lead >= 0) pivots.set(lead, primitiveRow(row));
  }
  return [...pivots.keys()].sort((a, b) => a - b).map((c) => pivots.get(c));
}

function algBracketVec(alg, u, v) {
  const acc = Array(alg.dim).fill(0);
  for (let i = 0; i < alg.dim; i++) {
    if (u[i] === 0) continue;
    for (let j = 0; j < alg.dim; j++) {
      if (v[j] === 0) continue;
      const coeff = u[i] * v[j];
      const bij = algBracketBasis(alg, i, j);
      for (let k = 0; k < alg.dim; k++) acc[k] += coeff * bij[k];
    }
  }
  return acc.map((x) => (x === 0 ? 0 : x));
}

function bracketSpan(alg, left, right) {
  const products = [];
  for (const u of left) {
    for (const v of right) {
      const b = algBracketVec(alg, u, v);
      if (b.some((x) => x !== 0)) products.push(b);
    }
  }
  return exactSpanBasis(products);
}

export function derivedSeries(alg, maxSteps = 5) {
  let cur = identityMat(alg.dim);
  const hist = [{ step: 0, dim: cur.length, basis: cur.map((v) => formatAlgVec(alg, v)) }];
  for (let step = 1; step <= maxSteps; step++) {
    const nxt = bracketSpan(alg, cur, cur);
    hist.push({ step, dim: nxt.length, basis: nxt.map((v) => formatAlgVec(alg, v)) });
    if (nxt.length === 0 || nxt.length === cur.length) break;
    cur = nxt;
  }
  return hist;
}

export function lowerCentralSeries(alg, maxSteps = 5) {
  const full = identityMat(alg.dim);
  let cur = full.slice();
  const hist = [{ step: 0, dim: cur.length, basis: cur.map((v) => formatAlgVec(alg, v)) }];
  for (let step = 1; step <= maxSteps; step++) {
    const nxt = bracketSpan(alg, full, cur);
    hist.push({ step, dim: nxt.length, basis: nxt.map((v) => formatAlgVec(alg, v)) });
    if (nxt.length === 0 || nxt.length === cur.length) break;
    cur = nxt;
  }
  return hist;
}

export function isSolvable(alg) {
  const s = derivedSeries(alg, alg.dim + 1);
  return s[s.length - 1].dim === 0;
}

export function isNilpotent(alg) {
  const s = lowerCentralSeries(alg, alg.dim + 1);
  return s[s.length - 1].dim === 0;
}

export function nilpotencyClass(alg) {
  const s = lowerCentralSeries(alg, alg.dim + 1);
  if (s[s.length - 1].dim !== 0) return null;
  return alg.dim === 0 ? 0 : s[s.length - 1].step;
}

// ---------------------------------------------------------------------------
// Module 5: General Dani-Mainkar Graph Lie Algebras n_G (0-based 0..n-1)
// ---------------------------------------------------------------------------

export function canonicalEdges(n, rawEdges) {
  const seen = new Set();
  const out = [];
  for (const [a, b] of rawEdges) {
    if (a === b || a < 0 || b < 0 || a >= n || b >= n) continue;
    const u = Math.min(a, b);
    const v = Math.max(a, b);
    const key = `${u},${v}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push([u, v]);
    }
  }
  out.sort((e1, e2) => (e1[0] !== e2[0] ? e1[0] - e2[0] : e1[1] - e2[1]));
  return out;
}

export function analyzeGraph(n, rawEdges) {
  const edges = canonicalEdges(n, rawEdges);
  const edgeSet = new Set(edges.map(([u, v]) => `${u},${v}`));
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  const isolated = [];
  for (let u = 0; u < n; u++) {
    if (adj[u].length === 0) isolated.push(u);
  }

  // Connected components
  const visited = Array(n).fill(false);
  const components = [];
  for (let start = 0; start < n; start++) {
    if (visited[start]) continue;
    const stack = [start];
    const comp = [];
    visited[start] = true;
    while (stack.length) {
      const cur = stack.pop();
      comp.push(cur);
      for (const nxt of adj[cur]) {
        if (!visited[nxt]) {
          visited[nxt] = true;
          stack.push(nxt);
        }
      }
    }
    comp.sort((a, b) => a - b);
    components.push(comp);
  }

  // Triangles
  const triangles = [];
  for (let a = 0; a < n; a++) {
    for (let b = a + 1; b < n; b++) {
      if (!edgeSet.has(`${a},${b}`)) continue;
      for (let c = b + 1; c < n; c++) {
        if (edgeSet.has(`${a},${c}`) && edgeSet.has(`${b},${c}`)) {
          triangles.push([a, b, c]);
        }
      }
    }
  }

  // Build exact n_G BasisAlgebra
  const vNames = Array.from({ length: n }, (_, u) => `v_${u}`);
  const eNames = edges.map(([u, v]) => `e_${u}_${v}`);
  const skewPairs = edges.map(([u, v]) => [`v_${u}`, `v_${v}`, { [`e_${u}_${v}`]: 1 }]);
  const alg = buildAlgebra(`n_G (|V|=${n}, |E|=${edges.length})`, [...vNames, ...eNames], skewPairs);

  const center = [
    ...isolated.map((u) => `v_${u}`),
    ...eNames,
  ];

  return {
    n,
    edges,
    isolated,
    components,
    triangles,
    alg,
    dim: n + edges.length,
    center,
    nilpotencyClass: edges.length === 0 ? 1 : 2,
  };
}

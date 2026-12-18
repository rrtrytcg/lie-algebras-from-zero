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

// ---------------------------------------------------------------------------
// Modules 6-8: Exact-Integer Research Bridge Engine (100% parity with liezero)
// ---------------------------------------------------------------------------

function modPos(x, p) {
  const r = x % p;
  return r < 0 ? r + p : r;
}

function modPow(base, exp, mod) {
  let result = 1;
  let b = modPos(base, mod);
  let e = exp;
  while (e > 0) {
    if (e & 1) result = (result * b) % mod;
    b = (b * b) % mod;
    e >>= 1;
  }
  return result;
}

function sparseRankMod(rows, p) {
  const pivots = new Map();
  for (const row of rows) {
    const cur = new Map();
    for (const [col, val] of row.entries()) {
      const m = modPos(val, p);
      if (m !== 0) cur.set(col, m);
    }
    while (cur.size > 0) {
      let minCol = Infinity;
      for (const c of cur.keys()) {
        if (c < minCol) minCol = c;
      }
      if (pivots.has(minCol)) {
        const piv = pivots.get(minCol);
        const fac = cur.get(minCol);
        for (const [pc, pv] of piv.entries()) {
          const nv = modPos((cur.get(pc) || 0) - fac * pv, p);
          if (nv === 0) cur.delete(pc);
          else cur.set(pc, nv);
        }
      } else {
        const inv = p === 2 ? 1 : modPow(cur.get(minCol), p - 2, p);
        const normPiv = new Map();
        for (const [pc, pv] of cur.entries()) {
          normPiv.set(pc, modPos(pv * inv, p));
        }
        pivots.set(minCol, normPiv);
        break;
      }
    }
  }
  return pivots.size;
}

function combInt(n, k) {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= k; i++) {
    r = (r * (n - i + 1)) / i;
  }
  return r;
}

// --- Module 6: Derivations & Vicinal Preorder ---

export function vicinalRelations(n, rawEdges) {
  const edges = canonicalEdges(n, rawEdges);
  const adj = Array.from({ length: n }, () => new Set());
  for (const [u, v] of edges) {
    adj[u].add(v);
    adj[v].add(u);
  }
  const closed = adj.map((s, u) => new Set([...s, u]));
  const rels = [];
  for (let w = 0; w < n; w++) {
    for (let u = 0; u < n; u++) {
      let ok = true;
      for (const nb of adj[w]) {
        if (!closed[u].has(nb)) {
          ok = false;
          break;
        }
      }
      if (ok) rels.push([w, u]);
    }
  }
  return rels;
}

export function vicinalMatrix(n, rawEdges) {
  const rels = new Set(vicinalRelations(n, rawEdges).map(([w, u]) => `${w},${u}`));
  return Array.from({ length: n }, (_, u) =>
    Array.from({ length: n }, (_, w) => (rels.has(`${w},${u}`) ? 1 : 0))
  );
}

export function isVicinalAntichain(n, rawEdges) {
  return vicinalRelations(n, rawEdges).length === n;
}

export function findForbiddenSubgraph(n, rawEdges) {
  const edges = canonicalEdges(n, rawEdges);
  const edgeSet = new Set(edges.map(([u, v]) => `${u},${v}`));
  for (let a = 0; a < n; a++) {
    for (let b = a + 1; b < n; b++) {
      for (let c = b + 1; c < n; c++) {
        for (let d = c + 1; d < n; d++) {
          const quad = [a, b, c, d];
          const deg = [0, 0, 0, 0];
          let mSub = 0;
          for (let i = 0; i < 4; i++) {
            for (let j = i + 1; j < 4; j++) {
              if (edgeSet.has(`${quad[i]},${quad[j]}`)) {
                deg[i]++;
                deg[j]++;
                mSub++;
              }
            }
          }
          const sig = deg.slice().sort((x, y) => x - y).join(",");
          if (mSub === 2 && sig === "1,1,1,1") return { type: "2K_2", vertices: quad };
          if (mSub === 3 && sig === "1,1,2,2") return { type: "P_4", vertices: quad };
          if (mSub === 4 && sig === "2,2,2,2") return { type: "C_4", vertices: quad };
        }
      }
    }
  }
  return null;
}

export function isThresholdGraph(n, rawEdges) {
  return findForbiddenSubgraph(n, rawEdges) === null;
}

export function checkDerivation(alg, dMat) {
  const applyD = (vec) =>
    Array.from({ length: alg.dim }, (_, r) => {
      let s = 0;
      for (let c = 0; c < alg.dim; c++) s += dMat[r][c] * vec[c];
      return alg.norm(s);
    });
  const bvecs = identityMat(alg.dim);
  for (let i = 0; i < alg.dim; i++) {
    for (let j = i + 1; j < alg.dim; j++) {
      const lhs = applyD(algBracketBasis(alg, i, j));
      const t1 = algBracketVec(alg, applyD(bvecs[i]), bvecs[j]);
      const t2 = algBracketVec(alg, bvecs[i], applyD(bvecs[j]));
      const rhs = t1.map((v, k) => alg.norm(v + t2[k]));
      for (let k = 0; k < alg.dim; k++) {
        if (lhs[k] !== rhs[k]) {
          return {
            ok: false,
            witness: `Fails on [${alg.basis[i]}, ${alg.basis[j]}]: D([x,y]) = ${formatAlgVec(alg, lhs)} ≠ [D(x),y] + [x,D(y)] = ${formatAlgVec(alg, rhs)}`,
          };
        }
      }
    }
  }
  return { ok: true, witness: null };
}

export function derivationFormulaDim(n, rawEdges) {
  const edges = canonicalEdges(n, rawEdges);
  return vicinalRelations(n, edges).length + n * edges.length;
}

export function derivationDim(n, rawEdges, p = 10007) {
  const edges = canonicalEdges(n, rawEdges);
  const m = edges.length;
  const dim = n + m;
  if (dim === 0) return 0;
  const br = new Map();
  edges.forEach(([u, v], idx) => {
    br.set(`${u},${v}`, [n + idx, 1]);
    br.set(`${v},${u}`, [n + idx, -1]);
  });
  const leftBr = Array.from({ length: dim }, () => []);
  const rightBr = Array.from({ length: dim }, () => []);
  for (const [key, [k, val]] of br.entries()) {
    const [a, b] = key.split(",").map(Number);
    leftBr[b].push([a, k, val]);
    rightBr[a].push([b, k, val]);
  }
  const varIdx = (r, c) => r * dim + c;
  const eqs = [];
  for (let i = 0; i < dim; i++) {
    for (let j = i + 1; j < dim; j++) {
      const rowsByK = new Map();
      const getRow = (k) => {
        if (!rowsByK.has(k)) rowsByK.set(k, new Map());
        return rowsByK.get(k);
      };
      const bij = br.get(`${i},${j}`);
      if (bij) {
        const [r0, v0] = bij;
        for (let k = 0; k < dim; k++) {
          const row = getRow(k);
          const col = varIdx(k, r0);
          row.set(col, (row.get(col) || 0) + v0);
        }
      }
      for (const [r, k, v] of leftBr[j]) {
        const row = getRow(k);
        const col = varIdx(r, i);
        row.set(col, (row.get(col) || 0) - v);
      }
      for (const [r, k, v] of rightBr[i]) {
        const row = getRow(k);
        const col = varIdx(r, j);
        row.set(col, (row.get(col) || 0) - v);
      }
      for (const row of rowsByK.values()) {
        if (row.size > 0) eqs.push(row);
      }
    }
  }
  return dim * dim - sparseRankMod(eqs, p);
}

// --- Module 7: Chevalley-Eilenberg Cohomology H^2_CE & Complement Duality ---

export function graphComplement(n, rawEdges) {
  const edges = canonicalEdges(n, rawEdges);
  const edgeSet = new Set(edges.map(([u, v]) => `${u},${v}`));
  const out = [];
  for (let u = 0; u < n; u++) {
    for (let v = u + 1; v < n; v++) {
      if (!edgeSet.has(`${u},${v}`)) out.push([u, v]);
    }
  }
  return out;
}

export function ceCoboundary(alg, fMat) {
  const applyF = (vec) =>
    Array.from({ length: alg.dim }, (_, r) => {
      let s = 0;
      for (let c = 0; c < alg.dim; c++) s += fMat[r][c] * vec[c];
      return alg.norm(s);
    });
  const bvecs = identityMat(alg.dim);
  const phi = new Map();
  for (let i = 0; i < alg.dim; i++) {
    for (let j = 0; j < alg.dim; j++) {
      const t1 = algBracketVec(alg, bvecs[i], applyF(bvecs[j]));
      const t2 = algBracketVec(alg, applyF(bvecs[i]), bvecs[j]);
      const t3 = applyF(algBracketBasis(alg, i, j));
      phi.set(
        `${i},${j}`,
        Array.from({ length: alg.dim }, (_, k) => alg.norm(t1[k] + t2[k] - t3[k]))
      );
    }
  }
  return phi;
}

export function checkCocycle(alg, phiMap) {
  const z = Array(alg.dim).fill(0);
  const getPair = (i, j) => (phiMap.get(`${i},${j}`) || z).map((v) => alg.norm(v));
  for (let i = 0; i < alg.dim; i++) {
    if (getPair(i, i).some((v) => v !== 0)) {
      return { ok: false, witness: `Not strictly alternating on (${alg.basis[i]}, ${alg.basis[i]}).` };
    }
    for (let j = i + 1; j < alg.dim; j++) {
      const a = getPair(i, j);
      const b = getPair(j, i);
      if (a.some((v, k) => alg.norm(v + b[k]) !== 0)) {
        return { ok: false, witness: `Not skew-symmetric on (${alg.basis[i]}, ${alg.basis[j]}).` };
      }
    }
  }
  const evalVec = (u, v) => {
    const acc = Array(alg.dim).fill(0);
    for (let i = 0; i < alg.dim; i++) {
      if (u[i] === 0) continue;
      for (let j = 0; j < alg.dim; j++) {
        if (v[j] === 0) continue;
        const pij = getPair(i, j);
        const c = u[i] * v[j];
        for (let k = 0; k < alg.dim; k++) acc[k] += c * pij[k];
      }
    }
    return acc.map((x) => alg.norm(x));
  };
  const bvecs = identityMat(alg.dim);
  for (let i = 0; i < alg.dim; i++) {
    for (let j = i + 1; j < alg.dim; j++) {
      for (let k = j + 1; k < alg.dim; k++) {
        const bi = bvecs[i], bj = bvecs[j], bk = bvecs[k];
        const t1 = algBracketVec(alg, bi, getPair(j, k));
        const t2 = algBracketVec(alg, bj, getPair(i, k));
        const t3 = algBracketVec(alg, bk, getPair(i, j));
        const t4 = evalVec(algBracketBasis(alg, i, j), bk);
        const t5 = evalVec(algBracketBasis(alg, i, k), bj);
        const t6 = evalVec(algBracketBasis(alg, j, k), bi);
        const tot = Array.from({ length: alg.dim }, (_, r) =>
          alg.norm(t1[r] - t2[r] + t3[r] - t4[r] + t5[r] - t6[r])
        );
        if (tot.some((v) => v !== 0)) {
          return {
            ok: false,
            witness: `Linearized Jacobi fails on (${alg.basis[i]}, ${alg.basis[j]}, ${alg.basis[k]}): d²φ = ${formatAlgVec(alg, tot)} ≠ 0`,
          };
        }
      }
    }
  }
  return { ok: true, witness: null };
}

export function h2Weight0Formula(n, rawEdges) {
  const edges = canonicalEdges(n, rawEdges);
  const m = edges.length;
  const mbar = combInt(n, 2) - m;
  return m * mbar - n * n + vicinalRelations(n, edges).length;
}

export function h2Weight0Dim(n, rawEdges, p = 10007) {
  const edges = canonicalEdges(n, rawEdges);
  const nonEdges = graphComplement(n, edges);
  const m = edges.length;
  const mbar = nonEdges.length;
  if (m === 0 || mbar === 0) return 0;
  const rows = [];
  for (const [u, v] of nonEdges) {
    for (const [a, b] of edges) {
      const row = new Map();
      const add = (col, delta) => {
        const nv = modPos((row.get(col) || 0) + delta, p);
        if (nv === 0) row.delete(col);
        else row.set(col, nv);
      };
      if (v === b) add(a * n + u, 1);
      if (v === a) add(b * n + u, -1);
      if (u === a) add(b * n + v, 1);
      if (u === b) add(a * n + v, -1);
      if (row.size > 0) rows.push(row);
    }
  }
  return m * mbar - sparseRankMod(rows, p);
}

export function h2WeightNeg1Formula(n, rawEdges) {
  const edges = canonicalEdges(n, rawEdges);
  const m = edges.length;
  const adj = Array.from({ length: n }, () => new Set());
  for (const [u, v] of edges) {
    adj[u].add(v);
    adj[v].add(u);
  }
  const nCl = adj.map((s, u) => new Set([...s, u]));
  const nonEdges = graphComplement(n, edges);
  let i3 = 0;
  for (let a = 0; a < n; a++) {
    for (let b = a + 1; b < n; b++) {
      for (let c = b + 1; c < n; c++) {
        if (!adj[a].has(b) && !adj[a].has(c) && !adj[b].has(c)) i3++;
      }
    }
  }
  let disjVic = 0;
  for (let w = 0; w < n; w++) {
    for (const [b, c] of nonEdges) {
      let ok = true;
      for (const nb of adj[w]) {
        if (!nCl[b].has(nb) && !nCl[c].has(nb)) {
          ok = false;
          break;
        }
      }
      if (ok) disjVic++;
    }
  }
  return m * (n * m - combInt(n, 3) + i3) + disjVic;
}

function buildD2Neg2Sparse(n, rawEdges) {
  const edges = canonicalEdges(n, rawEdges);
  const m = edges.length;
  if (m === 0) return { nvars: 0, rows: [] };
  const eidx = new Map(edges.map(([u, v], i) => [`${u},${v}`, i]));
  const br = (u, v) => {
    if (u < v && eidx.has(`${u},${v}`)) return [eidx.get(`${u},${v}`), 1];
    if (v < u && eidx.has(`${v},${u}`)) return [eidx.get(`${v},${u}`), -1];
    return null;
  };
  const ng = n * m * n;
  const dpairs = [];
  const didx = new Map();
  for (let i = 0; i < m; i++) {
    for (let j = i + 1; j < m; j++) {
      didx.set(`${i},${j}`, dpairs.length);
      dpairs.push([i, j]);
    }
  }
  const nvars = ng + dpairs.length * m;
  const gv = (u, e, w) => (u * m + e) * n + w;
  const dv = (i, j, f) => {
    if (i === j) return null;
    if (i < j) return [ng + didx.get(`${i},${j}`) * m + f, 1];
    return [ng + didx.get(`${j},${i}`) * m + f, -1];
  };
  const rows = [];
  const addEntry = (row, col, delta) => {
    const nv = (row.get(col) || 0) + delta;
    if (nv === 0) row.delete(col);
    else row.set(col, nv);
  };
  for (let a = 0; a < n; a++) {
    for (let b = a + 1; b < n; b++) {
      for (let c = b + 1; c < n; c++) {
        for (let w = 0; w < n; w++) {
          const row = new Map();
          for (const [x, y, z, sgn] of [[c, a, b, 1], [b, a, c, -1], [a, b, c, 1]]) {
            const byz = br(y, z);
            if (byz) addEntry(row, gv(x, byz[0], w), sgn * byz[1]);
          }
          if (row.size > 0) rows.push(row);
        }
      }
    }
  }
  for (let a = 0; a < n; a++) {
    for (let b = a + 1; b < n; b++) {
      for (let e = 0; e < m; e++) {
        for (let f = 0; f < m; f++) {
          const [fp, fq] = edges[f];
          const row = new Map();
          if (a === fp) addEntry(row, gv(b, e, fq), 1);
          if (a === fq) addEntry(row, gv(b, e, fp), -1);
          if (b === fp) addEntry(row, gv(a, e, fq), -1);
          if (b === fq) addEntry(row, gv(a, e, fp), 1);
          const bab = br(a, b);
          if (bab) {
            const d = dv(bab[0], e, f);
            if (d) addEntry(row, d[0], -bab[1] * d[1]);
          }
          if (row.size > 0) rows.push(row);
        }
      }
    }
  }
  return { nvars, rows };
}

export function ceD2Neg2Matrix(n, rawEdges) {
  const { nvars, rows } = buildD2Neg2Sparse(n, rawEdges);
  if (nvars === 0 || rows.length === 0) return [[0]];
  return rows.map((row) => {
    const out = Array(nvars).fill(0);
    for (const [c, v] of row.entries()) out[c] = v;
    return out;
  });
}

export function h2WeightNeg2Dim(n, rawEdges, p = 10007) {
  const { nvars, rows } = buildD2Neg2Sparse(n, rawEdges);
  if (nvars === 0) return 0;
  return nvars - sparseRankMod(rows, p);
}

export function h2GradedSpectrum(n, rawEdges, p = 10007) {
  const w0 = h2Weight0Dim(n, rawEdges, p);
  const wNeg1 = h2WeightNeg1Formula(n, rawEdges);
  const wNeg2 = h2WeightNeg2Dim(n, rawEdges, p);
  return { w0, wNeg1, wNeg2, wNeg3: 0, total: w0 + wNeg1 + wNeg2 };
}

export function isGraded2StepRigid(n, rawEdges) {
  return h2Weight0Formula(n, rawEdges) === 0;
}

// --- Module 8: Exact BigInt Smith Normal Form (U M V = D), Census, k = 3 ---

function absBig(x) {
  return x < 0n ? -x : x;
}

function divNearestBig(a, b) {
  // Exact integer quotient rounded to nearest integer (zero floats)
  let q = a / b;
  let r = a % b;
  if (r !== 0n) {
    const absB = absBig(b);
    const absR = absBig(r);
    if (2n * absR > absB) {
      q += (a >= 0n) === (b >= 0n) ? 1n : -1n;
    }
  }
  return q;
}

function primeFactorsInt(num) {
  let x = Math.abs(num);
  if (x <= 1) return [];
  const out = [];
  for (let d = 2; d * d <= x; d = d === 2 ? 3 : d + 2) {
    if (x % d === 0) {
      out.push(d);
      while (x % d === 0) x /= d;
    }
  }
  if (x > 1) out.push(x);
  return out;
}

export function smithNormalForm(mat) {
  const nrows = mat.length;
  const ncols = mat[0].length;
  const a = mat.map((row) => row.map((v) => BigInt(v)));
  const u = Array.from({ length: nrows }, (_, i) =>
    Array.from({ length: nrows }, (_, j) => (i === j ? 1n : 0n))
  );
  const v = Array.from({ length: ncols }, (_, i) =>
    Array.from({ length: ncols }, (_, j) => (i === j ? 1n : 0n))
  );

  const swapRows = (r1, r2) => {
    if (r1 !== r2) {
      [a[r1], a[r2]] = [a[r2], a[r1]];
      [u[r1], u[r2]] = [u[r2], u[r1]];
    }
  };
  const swapCols = (c1, c2) => {
    if (c1 !== c2) {
      for (let r = 0; r < nrows; r++) [a[r][c1], a[r][c2]] = [a[r][c2], a[r][c1]];
      for (let r = 0; r < ncols; r++) [v[r][c1], v[r][c2]] = [v[r][c2], v[r][c1]];
    }
  };
  const addRow = (dst, src, mult) => {
    if (mult === 0n) return;
    for (let c = 0; c < ncols; c++) a[dst][c] += mult * a[src][c];
    for (let c = 0; c < nrows; c++) u[dst][c] += mult * u[src][c];
  };
  const addCol = (dst, src, mult) => {
    if (mult === 0n) return;
    for (let r = 0; r < nrows; r++) a[r][dst] += mult * a[r][src];
    for (let r = 0; r < ncols; r++) v[r][dst] += mult * v[r][src];
  };
  const negRow = (rIdx) => {
    for (let c = 0; c < ncols; c++) a[rIdx][c] = -a[rIdx][c];
    for (let c = 0; c < nrows; c++) u[rIdx][c] = -u[rIdx][c];
  };

  const limit = Math.min(nrows, ncols);
  for (let s = 0; s < limit; s++) {
    let bestVal = null;
    let bestPos = null;
    for (let r = s; r < nrows; r++) {
      for (let c = s; c < ncols; c++) {
        const val = absBig(a[r][c]);
        if (val !== 0n && (bestVal === null || val < bestVal)) {
          bestVal = val;
          bestPos = [r, c];
          if (bestVal === 1n) break;
        }
      }
      if (bestVal === 1n) break;
    }
    if (bestPos === null) break;
    swapRows(s, bestPos[0]);
    swapCols(s, bestPos[1]);

    while (true) {
      let changed = false;
      for (let r = s + 1; r < nrows; r++) {
        if (a[r][s] !== 0n) {
          const q = divNearestBig(a[r][s], a[s][s]);
          addRow(r, s, -q);
          if (a[r][s] !== 0n) {
            swapRows(s, r);
            changed = true;
            break;
          }
        }
      }
      if (changed) continue;

      for (let c = s + 1; c < ncols; c++) {
        if (a[s][c] !== 0n) {
          const q = divNearestBig(a[s][c], a[s][s]);
          addCol(c, s, -q);
          if (a[s][c] !== 0n) {
            swapCols(s, c);
            changed = true;
            break;
          }
        }
      }
      if (changed) continue;

      const pivot = a[s][s];
      let badRow = -1;
      for (let r = s + 1; r < nrows && badRow === -1; r++) {
        for (let c = s + 1; c < ncols; c++) {
          if (a[r][c] % pivot !== 0n) {
            badRow = r;
            break;
          }
        }
      }
      if (badRow !== -1) {
        addRow(s, badRow, 1n);
        continue;
      }
      break;
    }
    if (a[s][s] < 0n) negRow(s);
  }

  const toNum = (grid) => grid.map((row) => row.map((x) => Number(x)));
  const D = toNum(a);
  const invariants = [];
  for (let i = 0; i < limit; i++) {
    if (D[i][i] > 0) invariants.push(D[i][i]);
  }
  const pSet = new Set();
  for (const d of invariants) {
    if (d > 1) primeFactorsInt(d).forEach((p) => pSet.add(p));
  }
  const torsionPrimes = [...pSet].sort((x, y) => x - y);
  return { D, U: toNum(u), V: toNum(v), invariants, torsionPrimes };
}

export function verifiedResearchTable() {
  const benchmarks = [
    ["K_2", 2, [[0, 1]]],
    ["P_3", 3, [[0, 1], [1, 2]]],
    ["K_3", 3, [[0, 1], [0, 2], [1, 2]]],
    ["2K_2", 4, [[0, 1], [2, 3]]],
    ["P_4", 4, [[0, 1], [1, 2], [2, 3]]],
    ["C_4", 4, [[0, 1], [1, 2], [2, 3], [0, 3]]],
    ["S_3 = K_{1,3}", 4, [[0, 1], [0, 2], [0, 3]]],
    ["K_4", 4, [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]]],
    ["C_5", 5, [[0, 1], [1, 2], [2, 3], [3, 4], [0, 4]]],
  ];
  return benchmarks.map(([name, n, edges]) => {
    const vic = vicinalRelations(n, edges).length;
    const der = derivationFormulaDim(n, edges);
    const h0 = h2Weight0Dim(n, edges, 10007);
    const hm1 = h2WeightNeg1Formula(n, edges);
    const hm2Q = h2WeightNeg2Dim(n, edges, 10007);
    const hm2F2 = h2WeightNeg2Dim(n, edges, 2);
    const hm2F3 = h2WeightNeg2Dim(n, edges, 3);
    return {
      name,
      n,
      m: edges.length,
      dim: n + edges.length,
      vicinal: vic,
      der,
      threshold: isThresholdGraph(n, edges),
      rigidW0: h0 === 0,
      h2_0: h0,
      h2_neg1: hm1,
      h2_neg2_generic: hm2Q,
      h2_neg2_F2: hm2F2,
      h2_neg2_F3: hm2F3,
      jumpP2: hm2F2 - hm2Q,
      jumpP3: hm2F3 - hm2Q,
    };
  });
}

export function analyzeHypergraph3(n, rawTriples) {
  const seen = new Set();
  const hyperedges = [];
  for (const t of rawTriples) {
    if (t.length !== 3) continue;
    const s = [...t].sort((a, b) => a - b);
    if (s[0] < 0 || s[2] >= n || s[0] === s[1] || s[1] === s[2]) continue;
    const key = s.join(",");
    if (!seen.has(key)) {
      seen.add(key);
      hyperedges.push(s);
    }
  }
  hyperedges.sort((a, b) => (a[0] !== b[0] ? a[0] - b[0] : a[1] !== b[1] ? a[1] - b[1] : a[2] - b[2]));
  const touched = new Set();
  for (const he of hyperedges) he.forEach((v) => touched.add(v));
  const isolated = [];
  for (let u = 0; u < n; u++) if (!touched.has(u)) isolated.push(u);
  const center = [
    ...isolated.map((u) => `v_${u}`),
    ...hyperedges.map(([a, b, c]) => `e_${a}_${b}_${c}`),
  ];
  const links = Array.from({ length: n }, (_, u) => {
    const set = new Set();
    for (const [a, b, c] of hyperedges) {
      if (a === u) set.add(`${b},${c}`);
      else if (b === u) set.add(`${a},${c}`);
      else if (c === u) set.add(`${a},${b}`);
    }
    return set;
  });
  let linkVicinalCount = 0;
  for (let w = 0; w < n; w++) {
    for (let u = 0; u < n; u++) {
      let ok = true;
      for (const pairKey of links[w]) {
        const [a, b] = pairKey.split(",").map(Number);
        if (u === a || u === b) continue;
        if (!links[u].has(pairKey)) {
          ok = false;
          break;
        }
      }
      if (ok) linkVicinalCount++;
    }
  }
  return {
    n,
    hyperedges,
    dim: n + hyperedges.length,
    isolated,
    center,
    linkVicinalCount,
    fundamentalIdentityAutomatic: true,
  };
}

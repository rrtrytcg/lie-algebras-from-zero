"""Exact-integer Research Bridge engine for Modules 6-8 (Conventions C-11..C-15).

Covers:
  - Module 6: Derivations, vicinal preorder (<=_G), threshold graphs, antichains
  - Module 7: Chevalley-Eilenberg cohomology (H^2_CE), cocycles, coboundaries,
              complement duality, and modular anomalies (char = 2, 3)
  - Module 8: Exact integer Smith Normal Form (U M V = D with unimodular U, V),
              torsion primes, verified Papers 1-3 census, and k = 3 hypergraphs

Zero floating-point arithmetic is permitted anywhere in this module.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass
from typing import Iterable, Mapping, Sequence

from .algebras import BasisAlgebra
from .exact_mat import IntMat, _require_int, identity_mat
from .graphs import SimpleGraph, from_graph, make_graph


# ---------------------------------------------------------------------------
# Internal exact sparse linear algebra over F_p (zero floats)
# ---------------------------------------------------------------------------


def _sparse_rank_mod(rows: Sequence[Mapping[int, int]], p: int) -> int:
    """Exact rank of a sparse integer matrix over F_p (p prime)."""
    p_int = _require_int(p, context="prime modulus")
    if p_int < 2:
        raise ValueError(f"Prime modulus must be >= 2; got {p_int}.")
    pivots: dict[int, dict[int, int]] = {}
    for row in rows:
        cur = {c: v % p_int for c, v in row.items() if v % p_int != 0}
        while cur:
            col = min(cur.keys())
            if col in pivots:
                piv = pivots[col]
                factor = cur[col]
                for pc, pv in piv.items():
                    nv = (cur.get(pc, 0) - factor * pv) % p_int
                    if nv == 0:
                        cur.pop(pc, None)
                    else:
                        cur[pc] = nv
            else:
                inv = 1 if p_int == 2 else pow(cur[col], p_int - 2, p_int)
                pivots[col] = {pc: (pv * inv) % p_int for pc, pv in cur.items()}
                break
    return len(pivots)


def _prime_factors(n: int) -> tuple[int, ...]:
    """Return sorted distinct prime factors of a positive integer n."""
    x = abs(_require_int(n, context="integer"))
    if x <= 1:
        return ()
    factors: list[int] = []
    d = 2
    while d * d <= x:
        if x % d == 0:
            factors.append(d)
            while x % d == 0:
                x //= d
        d = 3 if d == 2 else d + 2
    if x > 1:
        factors.append(x)
    return tuple(factors)


# ---------------------------------------------------------------------------
# Module 6: Derivations & the Vicinal Preorder (Paper 1)
# ---------------------------------------------------------------------------


def vicinal_relations(g: SimpleGraph) -> tuple[tuple[int, int], ...]:
    """Return all ordered pairs (w, u) satisfying N_G(w) subseteq N_G[u] (Convention C-11)."""
    if not isinstance(g, SimpleGraph):
        raise TypeError(f"Expected SimpleGraph; got {type(g).__name__}.")
    adj = [set(g.neighbors(u)) for u in range(g.n)]
    closed = [adj[u] | {u} for u in range(g.n)]
    rels: list[tuple[int, int]] = []
    for w in range(g.n):
        for u in range(g.n):
            if adj[w].issubset(closed[u]):
                rels.append((w, u))
    return tuple(rels)


def vicinal_matrix(g: SimpleGraph) -> IntMat:
    """Return the n x n 0/1 mask of Der_0(n_G): entry [u, w] = 1 iff w <=_G u."""
    if not isinstance(g, SimpleGraph):
        raise TypeError(f"Expected SimpleGraph; got {type(g).__name__}.")
    if g.n == 0:
        raise ValueError("vicinal_matrix requires a graph with at least 1 vertex.")
    rel_set = set(vicinal_relations(g))
    rows = [
        [1 if (w, u) in rel_set else 0 for w in range(g.n)]
        for u in range(g.n)
    ]
    return IntMat(rows)


def is_vicinal_antichain(g: SimpleGraph) -> bool:
    """Return True iff no two distinct vertices satisfy w <=_G u (i.e. |<=_G| == |V|)."""
    return len(vicinal_relations(g)) == g.n


def is_threshold_graph(g: SimpleGraph) -> bool:
    """Return True iff G has no induced P_4, C_4, or 2K_2 (Paper 1 threshold theorem)."""
    if not isinstance(g, SimpleGraph):
        raise TypeError(f"Expected SimpleGraph; got {type(g).__name__}.")
    edge_set = set(g.edges)
    for quad in itertools.combinations(range(g.n), 4):
        sub_edges = [
            (a, b) for a, b in itertools.combinations(quad, 2) if (a, b) in edge_set
        ]
        m_sub = len(sub_edges)
        if m_sub not in (2, 3, 4):
            continue
        deg = {v: 0 for v in quad}
        for a, b in sub_edges:
            deg[a] += 1
            deg[b] += 1
        sig = tuple(sorted(deg.values()))
        # 2K_2: (1,1,1,1), P_4: (1,1,2,2), C_4: (2,2,2,2)
        if sig in ((1, 1, 1, 1), (1, 1, 2, 2), (2, 2, 2, 2)):
            return False
    return True


def check_derivation(alg: BasisAlgebra, d_mat: IntMat) -> tuple[bool, str | None]:
    """Check whether linear map D (columns = images of basis) obeys D([x,y])=[D(x),y]+[x,D(y)]."""
    if not isinstance(alg, BasisAlgebra):
        raise TypeError(f"Expected BasisAlgebra; got {type(alg).__name__}.")
    if not isinstance(d_mat, IntMat):
        raise TypeError(f"Expected IntMat; got {type(d_mat).__name__}.")
    if d_mat.shape != (alg.dim, alg.dim):
        raise ValueError(
            f"Derivation matrix shape {d_mat.shape} must match ({alg.dim}, {alg.dim})."
        )

    def apply_d(vec: Sequence[int]) -> tuple[int, ...]:
        out = [
            sum(d_mat[r, c] * vec[c] for c in range(alg.dim))
            for r in range(alg.dim)
        ]
        return tuple(alg._norm(v) for v in out)

    basis_vecs = [
        tuple(1 if k == i else 0 for k in range(alg.dim))
        for i in range(alg.dim)
    ]
    for i in range(alg.dim):
        for j in range(i + 1, alg.dim):
            bi, bj = basis_vecs[i], basis_vecs[j]
            lhs = apply_d(alg.bracket(bi, bj))
            rhs = alg.add(
                alg.bracket(apply_d(bi), bj),
                alg.bracket(bi, apply_d(bj)),
            )
            if lhs != rhs:
                return (
                    False,
                    f"Fails on [{alg.basis[i]}, {alg.basis[j]}]: "
                    f"D([x,y]) = {alg.format_vec(lhs)} != "
                    f"[D(x),y] + [x,D(y)] = {alg.format_vec(rhs)}",
                )
    return (True, None)


def derivation_dim(g: SimpleGraph, p: int = 10007) -> int:
    """Compute exact dim Der(n_G) over F_p by solving D([x,y])=[D(x),y]+[x,D(y)] directly."""
    if not isinstance(g, SimpleGraph):
        raise TypeError(f"Expected SimpleGraph; got {type(g).__name__}.")
    n = g.n
    m = g.num_edges
    dim = n + m
    if dim == 0:
        return 0
    edge_idx = {e: n + i for i, e in enumerate(g.edges)}
    br: dict[tuple[int, int], tuple[int, int]] = {}
    for (u, v), e_id in edge_idx.items():
        br[(u, v)] = (e_id, 1)
        br[(v, u)] = (e_id, -1)

    left_br: list[list[tuple[int, int, int]]] = [[] for _ in range(dim)]
    right_br: list[list[tuple[int, int, int]]] = [[] for _ in range(dim)]
    for (a, b), (k, val) in br.items():
        left_br[b].append((a, k, val))
        right_br[a].append((b, k, val))

    def var_idx(r: int, c: int) -> int:
        return r * dim + c

    eqs: list[dict[int, int]] = []
    for i in range(dim):
        for j in range(i + 1, dim):
            rows_by_k: dict[int, dict[int, int]] = {}
            bij = br.get((i, j))
            if bij is not None:
                r0, v0 = bij
                for k in range(dim):
                    d = rows_by_k.setdefault(k, {})
                    col = var_idx(k, r0)
                    d[col] = d.get(col, 0) + v0
            for r, k, v in left_br[j]:
                d = rows_by_k.setdefault(k, {})
                col = var_idx(r, i)
                d[col] = d.get(col, 0) - v
            for r, k, v in right_br[i]:
                d = rows_by_k.setdefault(k, {})
                col = var_idx(r, j)
                d[col] = d.get(col, 0) - v
            for row in rows_by_k.values():
                cleaned = {c: v % p for c, v in row.items() if v % p != 0}
                if cleaned:
                    eqs.append(cleaned)
    return dim * dim - _sparse_rank_mod(eqs, p)


def derivation_formula_dim(g: SimpleGraph) -> int:
    """Return Paper 1's closed form |<=_G| + |V|*|E| for dim Der(n_G)."""
    return len(vicinal_relations(g)) + g.n * g.num_edges


# ---------------------------------------------------------------------------
# Module 7: Chevalley-Eilenberg Cohomology H^2_CE & Deformations (Papers 2-3)
# ---------------------------------------------------------------------------


def graph_complement(g: SimpleGraph) -> SimpleGraph:
    """Return the complement simple graph G_bar on {0, ..., n-1} (Convention C-13)."""
    if not isinstance(g, SimpleGraph):
        raise TypeError(f"Expected SimpleGraph; got {type(g).__name__}.")
    eset = set(g.edges)
    comp = [
        (u, v)
        for u in range(g.n)
        for v in range(u + 1, g.n)
        if (u, v) not in eset
    ]
    return make_graph(g.n, comp)


def ce_coboundary(
    alg: BasisAlgebra, f_mat: IntMat
) -> dict[tuple[int, int], tuple[int, ...]]:
    """Compute (d^1 f)(b_i, b_j) = [b_i, f(b_j)] + [f(b_i), b_j] - f([b_i, b_j]) (Convention C-12)."""
    if not isinstance(alg, BasisAlgebra):
        raise TypeError(f"Expected BasisAlgebra; got {type(alg).__name__}.")
    if not isinstance(f_mat, IntMat) or f_mat.shape != (alg.dim, alg.dim):
        raise ValueError(f"Expected {alg.dim}x{alg.dim} IntMat for f_mat.")

    def apply_f(vec: Sequence[int]) -> tuple[int, ...]:
        return tuple(
            alg._norm(sum(f_mat[r, c] * vec[c] for c in range(alg.dim)))
            for r in range(alg.dim)
        )

    bvecs = [
        tuple(1 if k == i else 0 for k in range(alg.dim))
        for i in range(alg.dim)
    ]
    phi: dict[tuple[int, int], tuple[int, ...]] = {}
    for i in range(alg.dim):
        for j in range(alg.dim):
            t1 = alg.bracket(bvecs[i], apply_f(bvecs[j]))
            t2 = alg.bracket(apply_f(bvecs[i]), bvecs[j])
            t3 = alg.neg(apply_f(alg.bracket(bvecs[i], bvecs[j])))
            phi[(i, j)] = alg.add(alg.add(t1, t2), t3)
    return phi


def check_cocycle(
    alg: BasisAlgebra,
    phi: Mapping[tuple[int, int], Sequence[int]],
) -> tuple[bool, str | None]:
    """Verify strict alternation and exact 2-cocycle condition d^2(phi) = 0 (Convention C-12)."""
    if not isinstance(alg, BasisAlgebra):
        raise TypeError(f"Expected BasisAlgebra; got {type(alg).__name__}.")
    z = alg.zero_vec()

    def eval_pair(i: int, j: int) -> tuple[int, ...]:
        raw = phi.get((i, j), z)
        if len(raw) != alg.dim:
            raise ValueError(f"phi[({i}, {j})] must have length {alg.dim}.")
        return tuple(alg._norm(x) for x in raw)

    # 1. Strict alternation check
    for i in range(alg.dim):
        if eval_pair(i, i) != z:
            return (
                False,
                f"Not strictly alternating: phi({alg.basis[i]}, {alg.basis[i]}) = "
                f"{alg.format_vec(eval_pair(i, i))} != 0",
            )
        for j in range(i + 1, alg.dim):
            if alg.add(eval_pair(i, j), eval_pair(j, i)) != z:
                return (
                    False,
                    f"Not skew-symmetric on ({alg.basis[i]}, {alg.basis[j]}).",
                )

    def eval_vec(u: Sequence[int], v: Sequence[int]) -> tuple[int, ...]:
        acc = [0] * alg.dim
        for i, ui in enumerate(u):
            if ui == 0:
                continue
            for j, vj in enumerate(v):
                if vj == 0:
                    continue
                pij = eval_pair(i, j)
                c = ui * vj
                for k, pk in enumerate(pij):
                    acc[k] += c * pk
        return tuple(alg._norm(x) for x in acc)

    bvecs = [
        tuple(1 if k == i else 0 for k in range(alg.dim))
        for i in range(alg.dim)
    ]
    for i in range(alg.dim):
        for j in range(i + 1, alg.dim):
            for k in range(j + 1, alg.dim):
                bi, bj, bk = bvecs[i], bvecs[j], bvecs[k]
                # d^2 phi(x,y,z) = [x, phi(y,z)] - [y, phi(x,z)] + [z, phi(x,y)]
                #                  - phi([x,y], z) + phi([x,z], y) - phi([y,z], x)
                terms = [
                    alg.bracket(bi, eval_pair(j, k)),
                    alg.neg(alg.bracket(bj, eval_pair(i, k))),
                    alg.bracket(bk, eval_pair(i, j)),
                    alg.neg(eval_vec(alg.bracket(bi, bj), bk)),
                    eval_vec(alg.bracket(bi, bk), bj),
                    alg.neg(eval_vec(alg.bracket(bj, bk), bi)),
                ]
                total = z
                for t in terms:
                    total = alg.add(total, t)
                if total != z:
                    return (
                        False,
                        f"Linearized Jacobi fails on ({alg.basis[i]}, {alg.basis[j]}, {alg.basis[k]}): "
                        f"d^2(phi) = {alg.format_vec(total)} != 0",
                    )
    return (True, None)


def h2_weight0_formula(g: SimpleGraph) -> int:
    """Paper 2/3 exact formula: dim H^2_CE(n_G, n_G)_0 = m*mbar - n^2 + |<=_G|."""
    n = g.n
    m = g.num_edges
    mbar = (n * (n - 1) // 2) - m
    return m * mbar - n * n + len(vicinal_relations(g))


def h2_weight0_dim(g: SimpleGraph, p: int = 10007) -> int:
    """Exact dim H^2_CE(n_G, n_G)_0 over F_p via Grassmannian orbit-tangent rank."""
    n = g.n
    edges = g.edges
    eset = set(edges)
    non_edges = [(u, v) for u in range(n) for v in range(u + 1, n) if (u, v) not in eset]
    m = len(edges)
    mbar = len(non_edges)
    if m == 0 or mbar == 0:
        return 0
    rows: list[dict[int, int]] = []
    for u, v in non_edges:
        for a, b in edges:
            row: dict[int, int] = {}
            if v == b:
                k = a * n + u
                row[k] = (row.get(k, 0) + 1) % p
            if v == a:
                k = b * n + u
                row[k] = (row.get(k, 0) - 1) % p
            if u == a:
                k = b * n + v
                row[k] = (row.get(k, 0) + 1) % p
            if u == b:
                k = a * n + v
                row[k] = (row.get(k, 0) - 1) % p
            cleaned = {k: val for k, val in row.items() if val}
            if cleaned:
                rows.append(cleaned)
    return m * mbar - _sparse_rank_mod(rows, p)


def h2_weight_neg1_formula(g: SimpleGraph) -> int:
    """Paper 2/3 exact formula: m*(n*m - C(n,3) + i_3(G)) + |<=^cup_G|."""
    n = g.n
    m = g.num_edges
    adj = [set(g.neighbors(u)) for u in range(n)]
    n_cl = [adj[u] | {u} for u in range(n)]
    non_edges = [(b, c) for b in range(n) for c in range(b + 1, n) if c not in adj[b]]
    i3 = sum(
        1
        for a, b, c in itertools.combinations(range(n), 3)
        if b not in adj[a] and c not in adj[a] and c not in adj[b]
    )
    disj_vic = sum(
        1
        for w in range(n)
        for b, c in non_edges
        if adj[w].issubset(n_cl[b] | n_cl[c])
    )
    z2_triv = n * m - math.comb(n, 3) + i3
    return m * z2_triv + disj_vic


def h2_weight_neg1_dim(g: SimpleGraph, p: int = 10007) -> int:
    """Exact dim H^2_CE(n_G, n_G)_{-1} over F_p via direct CE cocycle/coboundary matrices."""
    n = g.n
    edges = g.edges
    m = len(edges)
    eidx = {e: i for i, e in enumerate(edges)}
    pairs = [(u, v) for u in range(n) for v in range(u + 1, n)]
    pidx = {pair: i for i, pair in enumerate(pairs)}
    na = len(pairs) * n
    nb = n * m * m
    nvars = na + nb

    def av(u: int, v: int, w: int) -> tuple[int, int] | None:
        if u == v:
            return None
        if u < v:
            return (pidx[(u, v)] * n + w, 1)
        return (pidx[(v, u)] * n + w, (-1) % p)

    def bv(u: int, e: int, f: int) -> int:
        return na + (u * m + e) * m + f

    def br(u: int, v: int) -> tuple[int, int] | None:
        if u < v and (u, v) in eidx:
            return (eidx[(u, v)], 1)
        if v < u and (v, u) in eidx:
            return (eidx[(v, u)], (-1) % p)
        return None

    rows: list[dict[int, int]] = []
    for a in range(n):
        for b in range(a + 1, n):
            for c in range(b + 1, n):
                for f, (fp, fq) in enumerate(edges):
                    row: dict[int, int] = {}
                    for x, y, z, sgn in ((a, b, c, 1), (b, a, c, -1), (c, a, b, 1)):
                        if x == fp:
                            t = av(y, z, fq)
                            if t:
                                row[t[0]] = (row.get(t[0], 0) + sgn * t[1]) % p
                        if x == fq:
                            t = av(y, z, fp)
                            if t:
                                row[t[0]] = (row.get(t[0], 0) - sgn * t[1]) % p
                    for x, y, z, sgn in ((c, a, b, 1), (b, a, c, -1), (a, b, c, 1)):
                        b_yz = br(y, z)
                        if b_yz:
                            e, s = b_yz
                            col = bv(x, e, f)
                            row[col] = (row.get(col, 0) + sgn * s) % p
                    cleaned = {k: val for k, val in row.items() if val}
                    if cleaned:
                        rows.append(cleaned)
    dim_z2 = nvars - _sparse_rank_mod(rows, p)
    return dim_z2 - n * m


def _ce_d2_neg2_sparse_rows(g: SimpleGraph) -> tuple[int, list[dict[int, int]]]:
    """Assemble exact integer rows of d^2_{CE,-2} for n_G (entries in {-1, 0, 1})."""
    n = g.n
    edges = g.edges
    m = len(edges)
    if m == 0:
        return 0, []
    eidx = {e: i for i, e in enumerate(edges)}

    def br(u: int, v: int) -> tuple[int, int] | None:
        if u < v and (u, v) in eidx:
            return (eidx[(u, v)], 1)
        if v < u and (v, u) in eidx:
            return (eidx[(v, u)], -1)
        return None

    ng = n * m * n
    dpairs = [(i, j) for i in range(m) for j in range(i + 1, m)]
    didx = {pair: k for k, pair in enumerate(dpairs)}
    nvars = ng + len(dpairs) * m

    def gv(u: int, e: int, w: int) -> int:
        return (u * m + e) * n + w

    def dv(i: int, j: int, f: int) -> tuple[int, int] | None:
        if i == j:
            return None
        if i < j:
            return (ng + didx[(i, j)] * m + f, 1)
        return (ng + didx[(j, i)] * m + f, -1)

    rows: list[dict[int, int]] = []
    # 1. (v_a, v_b, v_c) -> v_w
    for a in range(n):
        for b in range(a + 1, n):
            for c in range(b + 1, n):
                for w in range(n):
                    row: dict[int, int] = {}
                    for x, y, z, sgn in ((c, a, b, 1), (b, a, c, -1), (a, b, c, 1)):
                        b_yz = br(y, z)
                        if b_yz:
                            e, s = b_yz
                            col = gv(x, e, w)
                            row[col] = row.get(col, 0) + sgn * s
                    cleaned = {k: val for k, val in row.items() if val != 0}
                    if cleaned:
                        rows.append(cleaned)
    # 2. (v_a, v_b, e) -> f
    for a in range(n):
        for b in range(a + 1, n):
            for e in range(m):
                for f, (fp, fq) in enumerate(edges):
                    row = {}
                    if a == fp:
                        col = gv(b, e, fq)
                        row[col] = row.get(col, 0) + 1
                    if a == fq:
                        col = gv(b, e, fp)
                        row[col] = row.get(col, 0) - 1
                    if b == fp:
                        col = gv(a, e, fq)
                        row[col] = row.get(col, 0) - 1
                    if b == fq:
                        col = gv(a, e, fp)
                        row[col] = row.get(col, 0) + 1
                    b_ab = br(a, b)
                    if b_ab:
                        e_ab, s = b_ab
                        d = dv(e_ab, e, f)
                        if d:
                            col, ds = d
                            row[col] = row.get(col, 0) - s * ds
                    cleaned = {k: val for k, val in row.items() if val != 0}
                    if cleaned:
                        rows.append(cleaned)
    return nvars, rows


def ce_d2_neg2_matrix(g: SimpleGraph) -> IntMat:
    """Build the exact integer matrix of d^2_{CE,-2} for a small graph G (for SNF torsion)."""
    nvars, sparse_rows = _ce_d2_neg2_sparse_rows(g)
    if nvars == 0 or not sparse_rows:
        return IntMat([[0]])
    dense = [[0] * nvars for _ in range(len(sparse_rows))]
    for r_idx, row in enumerate(sparse_rows):
        for c_idx, val in row.items():
            dense[r_idx][c_idx] = val
    return IntMat(dense)


def h2_weight_neg2_dim(g: SimpleGraph, p: int = 10007) -> int:
    """Exact dim H^2_CE(n_G, n_G)_{-2} over F_p (B^2_{-2} = 0)."""
    nvars, sparse_rows = _ce_d2_neg2_sparse_rows(g)
    if nvars == 0:
        return 0
    return nvars - _sparse_rank_mod(sparse_rows, p)


def h2_graded_spectrum(g: SimpleGraph, p: int = 10007) -> dict[str, int]:
    """Return exact graded deformation dimensions {w0, w_neg1, w_neg2, w_neg3, total} over F_p."""
    w0 = h2_weight0_dim(g, p=p)
    wm1 = h2_weight_neg1_dim(g, p=p)
    wm2 = h2_weight_neg2_dim(g, p=p)
    return {
        "w0": w0,
        "w_neg1": wm1,
        "w_neg2": wm2,
        "w_neg3": 0,
        "total": w0 + wm1 + wm2,
    }


def is_graded_2step_rigid(g: SimpleGraph) -> bool:
    """Return True iff H^2_CE(n_G, n_G)_0 = 0 (Paper 3 graded 2-step rigidity)."""
    return h2_weight0_formula(g) == 0


# ---------------------------------------------------------------------------
# Module 8: Exact Integer Smith Normal Form, Torsion, Census, k = 3 Frontier
# ---------------------------------------------------------------------------


def _div_nearest(a: int, b: int) -> int:
    """Exact integer quotient rounded to nearest integer (keeps unimodular entries tiny)."""
    q, r = divmod(a, b)
    if b > 0:
        if 2 * r > b:
            q += 1
    else:
        if 2 * r < b:
            q += 1
    return q


def smith_normal_form(mat: IntMat) -> tuple[IntMat, IntMat, IntMat]:
    """Compute exact integer Smith Normal Form (D, U, V) with U @ mat @ V == D (Convention C-14).

    U and V are unimodular integer matrices (|det U| = |det V| = 1) and D has
    nonnegative diagonal entries d_1 | d_2 | ... | d_r > 0 (followed by zeros).
    """
    if not isinstance(mat, IntMat):
        raise TypeError(f"Expected IntMat; got {type(mat).__name__}.")
    nrows, ncols = mat.shape
    a = [list(row) for row in mat.rows]
    u = [[1 if i == j else 0 for j in range(nrows)] for i in range(nrows)]
    v = [[1 if i == j else 0 for j in range(ncols)] for i in range(ncols)]

    def swap_rows(r1: int, r2: int) -> None:
        if r1 != r2:
            a[r1], a[r2] = a[r2], a[r1]
            u[r1], u[r2] = u[r2], u[r1]

    def swap_cols(c1: int, c2: int) -> None:
        if c1 != c2:
            for r in range(nrows):
                a[r][c1], a[r][c2] = a[r][c2], a[r][c1]
            for r in range(ncols):
                v[r][c1], v[r][c2] = v[r][c2], v[r][c1]

    def add_row(dst: int, src: int, mult: int) -> None:
        if mult == 0:
            return
        for c in range(ncols):
            a[dst][c] += mult * a[src][c]
        for c in range(nrows):
            u[dst][c] += mult * u[src][c]

    def add_col(dst: int, src: int, mult: int) -> None:
        if mult == 0:
            return
        for r in range(nrows):
            a[r][dst] += mult * a[r][src]
        for r in range(ncols):
            v[r][dst] += mult * v[r][src]

    def neg_row(r_idx: int) -> None:
        for c in range(ncols):
            a[r_idx][c] = -a[r_idx][c]
        for c in range(nrows):
            u[r_idx][c] = -u[r_idx][c]

    limit = min(nrows, ncols)
    for s in range(limit):
        # Pick smallest nonzero |entry| in submatrix [s:, s:]
        best_val: int | None = None
        best_pos: tuple[int, int] | None = None
        for r in range(s, nrows):
            for c in range(s, ncols):
                val = abs(a[r][c])
                if val != 0 and (best_val is None or val < best_val):
                    best_val = val
                    best_pos = (r, c)
                    if best_val == 1:
                        break
            if best_val == 1:
                break
        if best_pos is None:
            break
        swap_rows(s, best_pos[0])
        swap_cols(s, best_pos[1])

        while True:
            # 1. Clear column s below s (Euclidean reduction)
            changed = False
            for r in range(s + 1, nrows):
                if a[r][s] != 0:
                    q = _div_nearest(a[r][s], a[s][s])
                    add_row(r, s, -q)
                    if a[r][s] != 0:
                        swap_rows(s, r)
                        changed = True
                        break
            if changed:
                continue

            # 2. Clear row s right of s (Euclidean reduction)
            for c in range(s + 1, ncols):
                if a[s][c] != 0:
                    q = _div_nearest(a[s][c], a[s][s])
                    add_col(c, s, -q)
                    if a[s][c] != 0:
                        swap_cols(s, c)
                        changed = True
                        break
            if changed:
                continue

            # 3. Verify divisibility of remaining submatrix [s+1:, s+1:]
            pivot = a[s][s]
            bad_row: int | None = None
            for r in range(s + 1, nrows):
                for c in range(s + 1, ncols):
                    if a[r][c] % pivot != 0:
                        bad_row = r
                        break
                if bad_row is not None:
                    break
            if bad_row is not None:
                add_row(s, bad_row, 1)
                continue
            break

        if a[s][s] < 0:
            neg_row(s)

    return (IntMat(a), IntMat(u), IntMat(v))


def snf_invariants(mat: IntMat) -> tuple[int, ...]:
    """Return the positive diagonal invariant factors (d_1, ..., d_r) of mat's SNF."""
    d_mat, _, _ = smith_normal_form(mat)
    k = min(d_mat.shape[0], d_mat.shape[1])
    return tuple(d_mat[i, i] for i in range(k) if d_mat[i, i] > 0)


def torsion_primes(mat: IntMat) -> tuple[int, ...]:
    """Return sorted distinct primes dividing any invariant factor d_i > 1 of mat."""
    primes: set[int] = set()
    for d in snf_invariants(mat):
        if d > 1:
            primes.update(_prime_factors(d))
    return tuple(sorted(primes))


def verified_research_table() -> list[dict[str, object]]:
    """Reproduce the verified benchmark table from Papers 1-3 via live exact arithmetic."""
    benchmarks: list[tuple[str, SimpleGraph]] = [
        ("K_2", make_graph(2, [(0, 1)])),
        ("P_3", make_graph(3, [(0, 1), (1, 2)])),
        ("K_3", make_graph(3, [(0, 1), (0, 2), (1, 2)])),
        ("2K_2", make_graph(4, [(0, 1), (2, 3)])),
        ("P_4", make_graph(4, [(0, 1), (1, 2), (2, 3)])),
        ("C_4", make_graph(4, [(0, 1), (1, 2), (2, 3), (0, 3)])),
        ("S_3 = K_{1,3}", make_graph(4, [(0, 1), (0, 2), (0, 3)])),
        ("K_4", make_graph(4, [(i, j) for i in range(4) for j in range(i + 1, 4)])),
        ("C_5", make_graph(5, [(i, (i + 1) % 5) for i in range(5)])),
    ]
    rows: list[dict[str, object]] = []
    for name, g in benchmarks:
        vic = len(vicinal_relations(g))
        der = derivation_formula_dim(g)
        h0 = h2_weight0_dim(g, p=10007)
        hm1 = h2_weight_neg1_dim(g, p=10007)
        hm2_q = h2_weight_neg2_dim(g, p=10007)
        hm2_2 = h2_weight_neg2_dim(g, p=2)
        hm2_3 = h2_weight_neg2_dim(g, p=3)
        rows.append(
            {
                "name": name,
                "n": g.n,
                "m": g.num_edges,
                "dim": g.n + g.num_edges,
                "vicinal": vic,
                "der": der,
                "threshold": is_threshold_graph(g),
                "rigid_w0": h0 == 0,
                "h2_0": h0,
                "h2_neg1": hm1,
                "h2_neg2_generic": hm2_q,
                "h2_neg2_F2": hm2_2,
                "h2_neg2_F3": hm2_3,
                "jump_p2": hm2_2 - hm2_q,
                "jump_p3": hm2_3 - hm2_q,
            }
        )
    return rows


# ---------------------------------------------------------------------------
# Module 8 Frontier: 3-Uniform Hypergraph 3-Lie Algebras (k = 3)
# ---------------------------------------------------------------------------


@dataclass(frozen=True)
class Hypergraph3:
    """3-uniform simple hypergraph on 0-based vertices {0, ..., n-1} (Convention C-15)."""

    n: int
    hyperedges: tuple[tuple[int, int, int], ...]

    @property
    def num_hyperedges(self) -> int:
        return len(self.hyperedges)

    @property
    def dim(self) -> int:
        return self.n + len(self.hyperedges)

    def isolated_vertices(self) -> tuple[int, ...]:
        touched = {v for he in self.hyperedges for v in he}
        return tuple(u for u in range(self.n) if u not in touched)

    def link_pairs(self, u: int) -> tuple[tuple[int, int], ...]:
        """Return all unordered pairs (a, b) with a < b such that {u, a, b} is a hyperedge."""
        u_int = _require_int(u, context="vertex")
        if not (0 <= u_int < self.n):
            raise ValueError(f"Vertex {u_int} out of range 0..{self.n - 1}.")
        out: list[tuple[int, int]] = []
        for a, b, c in self.hyperedges:
            if a == u_int:
                out.append((b, c))
            elif b == u_int:
                out.append((a, c))
            elif c == u_int:
                out.append((a, b))
        return tuple(sorted(out))

    def center_basis(self) -> tuple[str, ...]:
        """Exact center z(n_H^(3)) = V^iso (+) E (all isolated vertices + all hyperedges)."""
        iso = [f"v_{u}" for u in self.isolated_vertices()]
        he = [f"e_{a}_{b}_{c}" for a, b, c in self.hyperedges]
        return tuple(iso + he)

    def link_vicinal_pairs(self) -> tuple[tuple[int, int], ...]:
        """Candidate k=3 vicinal preorder probe: (w, u) where every link pair of w hits u or links u."""
        rels: list[tuple[int, int]] = []
        links = [set(self.link_pairs(v)) for v in range(self.n)]
        for w in range(self.n):
            for u in range(self.n):
                ok = True
                for a, b in links[w]:
                    if u in (a, b):
                        continue
                    if (a, b) not in links[u]:
                        ok = False
                        break
                if ok:
                    rels.append((w, u))
        return tuple(rels)


def make_hypergraph3(n: int, hyperedges: Iterable[Sequence[int]]) -> Hypergraph3:
    """Build a canonical 3-uniform Hypergraph3 on {0, ..., n-1} with ordered triples a < b < c."""
    n_int = _require_int(n, context="vertex count n")
    if n_int < 0:
        raise ValueError(f"Vertex count n must be >= 0; got {n_int}.")
    canonical: set[tuple[int, int, int]] = set()
    for triple in hyperedges:
        if len(triple) != 3:
            raise ValueError(f"Each 3-hyperedge must have 3 distinct vertices; got {triple!r}.")
        vs = [_require_int(x, context="hyperedge vertex") for x in triple]
        if any(not (0 <= x < n_int) for x in vs):
            raise ValueError(f"Hyperedge {triple!r} out of range 0..{n_int - 1}.")
        if len(set(vs)) != 3:
            raise ValueError(f"Hyperedge {triple!r} has repeated vertices.")
        a, b, c = sorted(vs)
        canonical.add((a, b, c))
    return Hypergraph3(n=n_int, hyperedges=tuple(sorted(canonical)))


def hypergraph3_summary(h: Hypergraph3) -> dict[str, object]:
    """Return exact algebraic invariants of the 2-step nilpotent 3-Lie algebra n_H^(3)."""
    if not isinstance(h, Hypergraph3):
        raise TypeError(f"Expected Hypergraph3; got {type(h).__name__}.")
    return {
        "n": h.n,
        "num_hyperedges": h.num_hyperedges,
        "dim": h.dim,
        "isolated_vertices": h.isolated_vertices(),
        "center_basis": h.center_basis(),
        "fundamental_identity_automatic": True,
        "link_vicinal_count": len(h.link_vicinal_pairs()),
    }

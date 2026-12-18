#!/usr/bin/env python3
"""MESHUGAH-1.1 Article III Independent Verification Script.

Every claim in Modules 0 and 1 is checked via an independent mathematical
representation (zero reuse of liezero's IntMat multiplication or graders):
  - M0-C01: Discrete 6-face labeled cube permutation model in S_6
  - M0-C02: Exhaustive entry inspection (54/54 entries in {-1,0,1}) + float rejection
  - M0-C03, M0-C04: 3D cross-product linear operators v |-> e_i x v
  - M1-C01, M1-C02: Direct state-triple shift operators on (a, b, c) in Z^3
  - M1-C03: Differential-operator realization of sl_2 on linear polynomials {x, y}
  - M1-C04: Exhaustive brute-force scan over all 7^3 = 343 strictly upper-triangular
            3x3 integer matrices with entries in {-3..3}
"""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Callable

REPO_ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = REPO_ROOT / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

from liezero import (  # noqa: E402
    ALG_B2,
    ALG_E2,
    ALG_F2_TRAP,
    ALG_K2,
    ALG_P3,
    ALG_SL2,
    IntMat,
    K2_X,
    K2_Y,
    K2_Z,
    L_x,
    L_y,
    L_z,
    R_x,
    R_y,
    R_z,
    SL2_E,
    SL2_F,
    SL2_H,
    apply_move,
    center_basis,
    check_ideal_subset,
    check_skew_symmetry,
    check_strict_alternation,
    check_subalgebra_subset,
    commutator,
    derived_series,
    from_graph,
    graph_center_basis,
    is_lie_algebra,
    is_nilpotent,
    is_solvable,
    lower_central_series,
    make_graph,
    nilpotency_class,
    zero_mat,
)


def check_m0_c01_face_permutations() -> dict[str, object]:
    """Independent model: explicit S_6 permutations on the 6 signed axes (no matrices)."""
    axis_to_vec = {
        "+x": (1, 0, 0),
        "-x": (-1, 0, 0),
        "+y": (0, 1, 0),
        "-y": (0, -1, 0),
        "+z": (0, 0, 1),
        "-z": (0, 0, -1),
    }
    perm_rx = {"+x": "+x", "-x": "-x", "+y": "+z", "+z": "-y", "-y": "-z", "-z": "+y"}
    perm_ry = {"+y": "+y", "-y": "-y", "+z": "+x", "+x": "-z", "-z": "-x", "-x": "+z"}
    perm_rz = {"+z": "+z", "-z": "-z", "+x": "+y", "+y": "-x", "-x": "-y", "-y": "+x"}

    mismatches = []
    for label, vec in axis_to_vec.items():
        if apply_move(R_x, vec) != axis_to_vec[perm_rx[label]]:
            mismatches.append(f"R_x mismatch on {label}")
        if apply_move(R_y, vec) != axis_to_vec[perm_ry[label]]:
            mismatches.append(f"R_y mismatch on {label}")
        if apply_move(R_z, vec) != axis_to_vec[perm_rz[label]]:
            mismatches.append(f"R_z mismatch on {label}")

        xy_indep = axis_to_vec[perm_ry[perm_rx[label]]]
        yx_indep = axis_to_vec[perm_rx[perm_ry[label]]]
        xy_course = apply_move(R_y, apply_move(R_x, vec))
        yx_course = apply_move(R_x, apply_move(R_y, vec))
        if xy_indep != xy_course or yx_indep != yx_course:
            mismatches.append(f"Composition mismatch on {label}")

    xy_x = axis_to_vec[perm_ry[perm_rx["+x"]]]
    yx_x = axis_to_vec[perm_rx[perm_ry["+x"]]]
    passed = (len(mismatches) == 0) and (xy_x == (0, 0, -1)) and (yx_x == (0, 1, 0)) and (xy_x != yx_x)
    return {
        "claim_id": "M0-C01",
        "method": "S_6 signed-axis permutation model (exhaustive over 6 faces)",
        "coverage": "exhaustive",
        "xy_on_e1": list(xy_x),
        "yx_on_e1": list(yx_x),
        "mismatches": mismatches,
        "passed": passed,
    }


def check_m0_c02_entries_and_float_guard() -> dict[str, object]:
    """Exhaustively check all 54 entries in {-1,0,1} and verify float/bool rejection."""
    mats = [R_x, R_y, R_z, L_x, L_y, L_z]
    entries = [v for m in mats for row in m.rows for v in row]
    all_valid = (
        len(entries) == 54
        and all(type(v) is int and v in (-1, 0, 1) for v in entries)
    )
    float_rejected = False
    try:
        IntMat([[1.0, 0], [0, 1]])  # type: ignore[list-item]
    except TypeError:
        float_rejected = True

    bool_rejected = False
    try:
        IntMat([[True, 0], [0, 1]])
    except TypeError:
        bool_rejected = True

    return {
        "claim_id": "M0-C02",
        "method": "Exhaustive 54-entry audit + float/bool TypeError guard",
        "coverage": "exhaustive",
        "entry_count": len(entries),
        "all_in_minus1_0_1": all_valid,
        "float_rejected": float_rejected,
        "bool_rejected": bool_rejected,
        "passed": all_valid and float_rejected and bool_rejected,
    }


def _cross(u: tuple[int, int, int], v: tuple[int, int, int]) -> tuple[int, int, int]:
    return (
        u[1] * v[2] - u[2] * v[1],
        u[2] * v[0] - u[0] * v[2],
        u[0] * v[1] - u[1] * v[0],
    )


def _op_to_cols_3(op: Callable[[tuple[int, int, int]], tuple[int, int, int]]) -> list[list[int]]:
    basis = [(1, 0, 0), (0, 1, 0), (0, 0, 1)]
    cols = [op(e) for e in basis]
    return [[cols[c][r] for c in range(3)] for r in range(3)]


def check_m0_c03_c04_cross_product() -> dict[str, object]:
    """Independent model: cross-product operators T_i(v) = e_i x v (no matrix multiplication)."""
    e1, e2, e3 = (1, 0, 0), (0, 1, 0), (0, 0, 1)
    tx = lambda v: _cross(e1, v)
    ty = lambda v: _cross(e2, v)
    tz = lambda v: _cross(e3, v)

    def op_comm(f, g):
        return lambda v: tuple(a - b for a, b in zip(f(g(v)), g(f(v))))

    xy_indep = _op_to_cols_3(op_comm(tx, ty))
    yz_indep = _op_to_cols_3(op_comm(ty, tz))
    zx_indep = _op_to_cols_3(op_comm(tz, tx))
    yx_indep = _op_to_cols_3(op_comm(ty, tx))
    sum_indep = [[xy_indep[r][c] + yx_indep[r][c] for c in range(3)] for r in range(3)]

    passed = (
        xy_indep == commutator(L_x, L_y).to_lists() == L_z.to_lists()
        and yz_indep == commutator(L_y, L_z).to_lists() == L_x.to_lists()
        and zx_indep == commutator(L_z, L_x).to_lists() == L_y.to_lists()
        and yx_indep == commutator(L_y, L_x).to_lists() == (-L_z).to_lists()
        and sum_indep == zero_mat(3, 3).to_lists()
    )
    return {
        "claim_id": "M0-C03,M0-C04",
        "method": "3D cross-product operator composition v |-> e_i x v (exhaustive over basis)",
        "coverage": "exhaustive",
        "passed": passed,
    }


def check_m1_c01_c02_shift_operators() -> dict[str, object]:
    """Independent model: direct shift operators on triples (a, b, c) in Z^3."""
    op_x = lambda v: (v[1], 0, 0)
    op_y = lambda v: (0, v[2], 0)
    op_z = lambda v: (v[2], 0, 0)

    def compose(f, g):
        return lambda v: f(g(v))

    def op_comm(f, g):
        return lambda v: tuple(a - b for a, b in zip(f(g(v)), g(f(v))))

    xy = _op_to_cols_3(compose(op_x, op_y))
    yx = _op_to_cols_3(compose(op_y, op_x))
    comm_xy = _op_to_cols_3(op_comm(op_x, op_y))
    comm_xz = _op_to_cols_3(op_comm(op_x, op_z))
    comm_yz = _op_to_cols_3(op_comm(op_y, op_z))

    z0 = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]
    passed = (
        xy == (K2_X @ K2_Y).to_lists() == K2_Z.to_lists()
        and yx == (K2_Y @ K2_X).to_lists() == z0
        and comm_xy == commutator(K2_X, K2_Y).to_lists() == K2_Z.to_lists()
        and comm_xz == commutator(K2_X, K2_Z).to_lists() == z0
        and comm_yz == commutator(K2_Y, K2_Z).to_lists() == z0
    )
    return {
        "claim_id": "M1-C01,M1-C02",
        "method": "Direct coordinate-shift function composition on Z^3 basis",
        "coverage": "exhaustive",
        "passed": passed,
    }


def check_m1_c03_sl2_differential_operators() -> dict[str, object]:
    """Independent model: differential operators on linear polynomials p(x,y) = a*x + b*y."""
    d_h = lambda p: (p[0], -p[1])
    d_e = lambda p: (p[1], 0)
    d_f = lambda p: (0, p[0])

    def op_comm(f, g):
        return lambda p: (f(g(p))[0] - g(f(p))[0], f(g(p))[1] - g(f(p))[1])

    def to_mat_2(op):
        c0 = op((1, 0))
        c1 = op((0, 1))
        return [[c0[0], c1[0]], [c0[1], c1[1]]]

    he = to_mat_2(op_comm(d_h, d_e))
    hf = to_mat_2(op_comm(d_h, d_f))
    ef = to_mat_2(op_comm(d_e, d_f))

    passed = (
        he == commutator(SL2_H, SL2_E).to_lists() == (2 * SL2_E).to_lists()
        and hf == commutator(SL2_H, SL2_F).to_lists() == ((-2) * SL2_F).to_lists()
        and ef == commutator(SL2_E, SL2_F).to_lists() == SL2_H.to_lists()
    )
    return {
        "claim_id": "M1-C03",
        "method": "Differential-operator representation on homogeneous linear polynomials {x, y}",
        "coverage": "exhaustive",
        "passed": passed,
    }


def check_m1_c04_exhaustive_centralizer() -> dict[str, object]:
    """Exhaustive scan of all 7^3 = 343 strictly upper-triangular 3x3 integer matrices in {-3..3}."""

    def mat_mul_raw(a: list[list[int]], b: list[list[int]]) -> list[list[int]]:
        return [
            [sum(a[r][k] * b[k][c] for k in range(3)) for c in range(3)]
            for r in range(3)
        ]

    def mat_comm_zero(a: list[list[int]], b: list[list[int]]) -> bool:
        return mat_mul_raw(a, b) == mat_mul_raw(b, a)

    x_raw = [[0, 1, 0], [0, 0, 0], [0, 0, 0]]
    y_raw = [[0, 0, 0], [0, 0, 1], [0, 0, 0]]

    commuting: list[tuple[int, int, int]] = []
    domain = range(-3, 4)
    total_checked = 0
    for u in domain:
        for v in domain:
            for w in domain:
                total_checked += 1
                m = [[0, u, w], [0, 0, v], [0, 0, 0]]
                if mat_comm_zero(m, x_raw) and mat_comm_zero(m, y_raw):
                    commuting.append((u, v, w))

    expected = [(0, 0, w) for w in domain]
    passed = total_checked == 343 and commuting == expected
    return {
        "claim_id": "M1-C04",
        "method": "Exhaustive brute force over all 343 strictly upper-triangular matrices with entries in {-3..3}",
        "coverage": "exhaustive",
        "domain_size": total_checked,
        "commuting_count": len(commuting),
        "passed": passed,
    }


def check_m2_f2_trap_and_jacobi() -> dict[str, object]:
    """Independent brute-force verification of M2-C01, M2-C02, M2-C03 over Z and F_2."""
    # M2-C01: Exhaustively check all 4 pairs in F_2 x F_2 for [a, b] = (a*b) mod 2
    all_skew_f2 = all(((a * b + b * a) % 2) == 0 for a in (0, 1) for b in (0, 1))
    fails_strict_f2 = any(((a * a) % 2) != 0 for a in (0, 1))
    trap_ok = (
        all_skew_f2
        and fails_strict_f2
        and check_skew_symmetry(ALG_F2_TRAP) is True
        and check_strict_alternation(ALG_F2_TRAP) is False
    )

    # M2-C02 & M2-C03: Raw matrix commutator triple loop over all 27 triples (Z and mod 2)
    def mul(a: list[list[int]], b: list[list[int]], mod: int | None) -> list[list[int]]:
        n = len(a)
        out = [[sum(a[r][k] * b[k][c] for k in range(n)) for c in range(n)] for r in range(n)]
        return [[v % mod for v in row] for row in out] if mod else out

    def sub(a: list[list[int]], b: list[list[int]], mod: int | None) -> list[list[int]]:
        n = len(a)
        out = [[a[r][c] - b[r][c] for c in range(n)] for r in range(n)]
        return [[v % mod for v in row] for row in out] if mod else out

    def add3(a, b, c, mod):
        n = len(a)
        out = [[a[r][k] + b[r][k] + c[r][k] for k in range(n)] for r in range(n)]
        return [[v % mod for v in row] for row in out] if mod else out

    def comm(a, b, mod):
        return sub(mul(a, b, mod), mul(b, a, mod), mod)

    k2_raw = [K2_X.to_lists(), K2_Y.to_lists(), K2_Z.to_lists()]
    sl2_raw = [SL2_H.to_lists(), SL2_E.to_lists(), SL2_F.to_lists()]

    jacobi_ok = True
    for mats in (k2_raw, sl2_raw):
        n = len(mats[0])
        z = [[0] * n for _ in range(n)]
        for mod in (None, 2):
            for a in mats:
                if comm(a, a, mod) != z:
                    jacobi_ok = False
                for b in mats:
                    for c in mats:
                        s = add3(comm(a, comm(b, c, mod), mod), comm(b, comm(c, a, mod), mod), comm(c, comm(a, b, mod), mod), mod)
                        if s != z:
                            jacobi_ok = False

    he2 = comm(sl2_raw[0], sl2_raw[1], 2)
    hf2 = comm(sl2_raw[0], sl2_raw[2], 2)
    ef2 = comm(sl2_raw[1], sl2_raw[2], 2)
    mod2_sl2_ok = (
        he2 == [[0, 0], [0, 0]]
        and hf2 == [[0, 0], [0, 0]]
        and ef2 == [[1, 0], [0, 1]]
        and ef2 == SL2_H.mod(2).to_lists()
    )

    return {
        "claim_id": "M2-C01,M2-C02,M2-C03",
        "method": "Exhaustive 4-pair F_2 trap + 4x27 raw-matrix Jacobi triples + mod-2 sl_2 check",
        "coverage": "exhaustive",
        "trap_ok": trap_ok,
        "jacobi_ok": jacobi_ok,
        "mod2_sl2_ok": mod2_sl2_ok,
        "passed": trap_ok and jacobi_ok and mod2_sl2_ok,
    }


def check_m3_centers_and_ideals() -> dict[str, object]:
    """Independent incidence-graph & exhaustive power-set verification of M3-C01..C03."""
    # Independent incidence closure rule for P_3: A-B-C
    p3_basis = ("A", "B", "C", "e_AB", "e_BC")
    p3_incident = {"A": {"e_AB"}, "B": {"e_AB", "e_BC"}, "C": {"e_BC"}, "e_AB": set(), "e_BC": set()}

    p3_matches = 0
    p3_ideal_count = 0
    for mask in range(1 << len(p3_basis)):
        subset = [p3_basis[i] for i in range(len(p3_basis)) if (mask >> i) & 1]
        s_set = set(subset)
        indep_ideal = all(p3_incident[u].issubset(s_set) for u in s_set)
        alg_ideal, _ = check_ideal_subset(ALG_P3, subset)
        if indep_ideal == alg_ideal:
            p3_matches += 1
        if indep_ideal:
            p3_ideal_count += 1

    # Exhaustive check of all 2^3 = 8 basis subsets of sl_2 over Z
    sl2_basis = ("H", "E", "F")
    sl2_ideals = []
    for mask in range(1 << 3):
        subset = [sl2_basis[i] for i in range(3) if (mask >> i) & 1]
        ok, _ = check_ideal_subset(ALG_SL2, subset)
        if ok:
            sl2_ideals.append(tuple(subset))

    he_sub, _ = check_subalgebra_subset(ALG_SL2, ["H", "E"])
    he_id, _ = check_ideal_subset(ALG_SL2, ["H", "E"])
    centers_ok = (
        center_basis(ALG_K2) == ("e_AB",)
        and center_basis(ALG_P3) == ("e_AB", "e_BC")
        and center_basis(ALG_SL2) == ()
    )
    passed = (
        centers_ok
        and p3_matches == 32
        and p3_ideal_count == 13
        and sl2_ideals == [(), ("H", "E", "F")]
        and he_sub is True
        and he_id is False
    )
    return {
        "claim_id": "M3-C01,M3-C02,M3-C03",
        "method": "Exhaustive 32-subset P_3 incidence check + 8-subset sl_2 ideal scan + center audit",
        "coverage": "exhaustive",
        "p3_subset_agreement": f"{p3_matches}/32",
        "p3_ideal_count": p3_ideal_count,
        "sl2_basis_ideals": [list(x) for x in sl2_ideals],
        "passed": passed,
    }


def check_m4_series_and_two_step() -> dict[str, object]:
    """Independent matrix & triple verification of M4-C01, M4-C02, M4-C03."""
    # Direct 2x2 matrix commutator check for B_2 = span(H, E)
    he = commutator(SL2_H, SL2_E)
    ee = commutator(SL2_E, SL2_E)
    h_he = commutator(SL2_H, he)
    b2_mat_ok = (he == 2 * SL2_E) and ee.is_zero() and (h_he == 4 * SL2_E)

    series_ok = (
        [s["dim"] for s in derived_series(ALG_B2)] == [2, 1, 0]
        and [s["dim"] for s in lower_central_series(ALG_B2)] == [2, 1, 1]
        and is_solvable(ALG_B2) is True
        and is_nilpotent(ALG_B2) is False
        and is_solvable(ALG_SL2) is False
        and is_nilpotent(ALG_SL2) is False
        and (
            nilpotency_class(ALG_E2),
            nilpotency_class(ALG_K2),
            nilpotency_class(ALG_P3),
            nilpotency_class(ALG_B2),
            nilpotency_class(ALG_SL2),
        )
        == (1, 2, 2, None, None)
    )

    # Verify every individual term [x, [y, z]] = 0 on all basis triples of K_2 and P_3
    two_step_ok = True
    for alg in (ALG_K2, ALG_P3):
        z = alg.zero_vec()
        bvecs = [tuple(1 if k == i else 0 for k in range(alg.dim)) for i in range(alg.dim)]
        for x in bvecs:
            for y in bvecs:
                for w in bvecs:
                    if alg.bracket(x, alg.bracket(y, w)) != z:
                        two_step_ok = False

    return {
        "claim_id": "M4-C01,M4-C02,M4-C03",
        "method": "Direct 2x2 matrix B_2 check + exhaustive individual-term [x,[y,z]]=0 scan on K_2 and P_3",
        "coverage": "exhaustive",
        "b2_mat_ok": b2_mat_ok,
        "series_ok": series_ok,
        "two_step_ok": two_step_ok,
        "passed": b2_mat_ok and series_ok and two_step_ok,
    }


def check_m5_all_64_n4_graphs() -> dict[str, object]:
    """Exhaustive verification over ALL 2^6 = 64 labeled simple graphs on n=4 vertices."""
    all_pairs = [(u, v) for u in range(4) for v in range(u + 1, 4)]
    checked = 0
    failures = []
    for mask in range(1 << 6):
        edges = [all_pairs[i] for i in range(6) if (mask >> i) & 1]
        g = make_graph(4, edges)
        alg = from_graph(4, edges)
        checked += 1

        # Independent degree-0 check for isolated vertices
        deg = [0, 0, 0, 0]
        for u, v in edges:
            deg[u] += 1
            deg[v] += 1
        indep_center = {f"v_{u}" for u in range(4) if deg[u] == 0} | {
            f"e_{u}_{v}" for u, v in edges
        }
        expected_class = 1 if len(edges) == 0 else 2

        if alg.dim != 4 + len(edges):
            failures.append(f"mask {mask}: dim mismatch")
        if not is_lie_algebra(alg):
            failures.append(f"mask {mask}: failed Lie algebra axioms")
        if nilpotency_class(alg) != expected_class:
            failures.append(f"mask {mask}: nilpotency class mismatch")
        if set(center_basis(alg)) != indep_center or set(graph_center_basis(g)) != indep_center:
            failures.append(f"mask {mask}: center mismatch")

    g_k3 = make_graph(3, [(0, 1), (0, 2), (1, 2)])
    g_2k2 = make_graph(4, [(0, 1), (2, 3)])
    k3_2k2_ok = g_k3.triangles() == ((0, 1, 2),) and g_2k2.connected_components() == ((0, 1), (2, 3))

    return {
        "claim_id": "M5-C01,M5-C02,M5-C03",
        "method": "Exhaustive verification over all 64/64 labeled graphs on n=4 + independent K_3/2K_2 invariants",
        "coverage": "exhaustive",
        "graphs_checked": checked,
        "failures": failures,
        "k3_2k2_ok": k3_2k2_ok,
        "passed": checked == 64 and len(failures) == 0 and k3_2k2_ok,
    }


def main() -> int:
    checks = [
        check_m0_c01_face_permutations(),
        check_m0_c02_entries_and_float_guard(),
        check_m0_c03_c04_cross_product(),
        check_m1_c01_c02_shift_operators(),
        check_m1_c03_sl2_differential_operators(),
        check_m1_c04_exhaustive_centralizer(),
        check_m2_f2_trap_and_jacobi(),
        check_m3_centers_and_ideals(),
        check_m4_series_and_two_step(),
        check_m5_all_64_n4_graphs(),
    ]
    overall = all(c["passed"] for c in checks)
    report = {
        "protocol": "MESHUGAH-1.1 Art. III",
        "checks": checks,
        "passed": overall,
    }

    out_dir = REPO_ROOT / "outputs" / "hostile_audit"
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "independent_verify_report.json").write_text(
        json.dumps(report, indent=2) + "\n", encoding="utf-8"
    )
    print(json.dumps(report, indent=2))
    return 0 if overall else 1


if __name__ == "__main__":
    raise SystemExit(main())

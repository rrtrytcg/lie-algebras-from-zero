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
    commutator,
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


def main() -> int:
    checks = [
        check_m0_c01_face_permutations(),
        check_m0_c02_entries_and_float_guard(),
        check_m0_c03_c04_cross_product(),
        check_m1_c01_c02_shift_operators(),
        check_m1_c03_sl2_differential_operators(),
        check_m1_c04_exhaustive_centralizer(),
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

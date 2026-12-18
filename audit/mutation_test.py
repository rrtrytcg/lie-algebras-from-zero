#!/usr/bin/env python3
"""MESHUGAH-1.1 Article IV.3 Mandatory Mutation Testing Suite.

Injects controlled mutations into every auto-grader for Modules 0 and 1 and
classifies every mutant as:
  - killed: grader rejects the broken input (mechanical PASS)
  - equivalent: mathematically valid alternative solution (logged with explicit rationale)
  - insensitive: grader wrongly accepts a genuinely false mutation (AUDIT FAILURE)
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
    GradeResult,
    IntMat,
    K2_X,
    K2_Y,
    K2_Z,
    L_x,
    L_y,
    L_z,
    SL2_E,
    SL2_F,
    SL2_H,
    check_m0_ex1,
    check_m0_ex2,
    check_m0_ex3,
    check_m1_ex1,
    check_m1_ex2,
    check_m1_ex3,
    check_m1_ex4,
    check_m2_ex1,
    check_m2_ex2,
    check_m2_ex3,
    check_m3_ex1,
    check_m3_ex2,
    check_m3_ex3,
    check_m4_ex1,
    check_m4_ex2,
    check_m5_ex1,
    check_m5_ex2,
    check_m5_ex3,
    identity_mat,
    make_graph,
    zero_mat,
)


def run_suite() -> dict[str, object]:
    cases: list[dict[str, object]] = []

    def record(
        module_id: int,
        grader_name: str,
        mutant_id: str,
        description: str,
        expected_class: str,
        fn: Callable[[], GradeResult],
        rationale: str = "",
    ) -> None:
        res = fn()
        if expected_class == "baseline":
            outcome = "baseline_pass" if res.passed else "baseline_fail"
        elif expected_class == "equivalent":
            outcome = "equivalent" if res.passed else "equivalent_unexpectedly_killed"
        else:
            outcome = "killed" if not res.passed else "insensitive"

        cases.append(
            {
                "module_id": module_id,
                "grader": grader_name,
                "mutant_id": mutant_id,
                "description": description,
                "expected": expected_class,
                "outcome": outcome,
                "grader_message": res.message,
                "rationale": rationale,
            }
        )

    z3 = zero_mat(3, 3)
    z2 = zero_mat(2, 2)

    # --- Module 0 ---
    record(0, "check_m0_ex1", "M0-EX1-BASE", "Valid baseline", "baseline", lambda: check_m0_ex1((0, 0, -1), (0, 1, 0)))
    record(0, "check_m0_ex1", "M0-EX1-M1", "Swapped order of arguments", "killed", lambda: check_m0_ex1((0, 1, 0), (0, 0, -1)))
    record(0, "check_m0_ex1", "M0-EX1-M2", "Sign flip on z-coordinate", "killed", lambda: check_m0_ex1((0, 0, 1), (0, 1, 0)))
    record(0, "check_m0_ex1", "M0-EX1-M3", "Float coordinates violate C-01", "killed", lambda: check_m0_ex1((0.0, 0.0, -1.0), (0, 1, 0)))
    record(0, "check_m0_ex1", "M0-EX1-M4", "Both equal (false commuting claim)", "killed", lambda: check_m0_ex1((0, 0, -1), (0, 0, -1)))

    record(0, "check_m0_ex2", "M0-EX2-BASE", "Valid baseline", "baseline", lambda: check_m0_ex2(L_z, L_x, L_y))
    record(0, "check_m0_ex2", "M0-EX2-M1", "Sign flip on [L_x, L_y]", "killed", lambda: check_m0_ex2(-L_z, L_x, L_y))
    record(0, "check_m0_ex2", "M0-EX2-M2", "Sign flip on [L_y, L_z]", "killed", lambda: check_m0_ex2(L_z, -L_x, L_y))
    record(0, "check_m0_ex2", "M0-EX2-M3", "Sign flip on [L_z, L_x]", "killed", lambda: check_m0_ex2(L_z, L_x, -L_y))
    record(0, "check_m0_ex2", "M0-EX2-M4", "Permuted cyclic targets", "killed", lambda: check_m0_ex2(L_x, L_y, L_z))
    record(0, "check_m0_ex2", "M0-EX2-M5", "Zero matrix substituted", "killed", lambda: check_m0_ex2(z3, L_x, L_y))

    record(0, "check_m0_ex3", "M0-EX3-BASE", "Valid baseline", "baseline", lambda: check_m0_ex3(-L_z, z3))
    record(0, "check_m0_ex3", "M0-EX3-M1", "Forgot sign flip (+L_z)", "killed", lambda: check_m0_ex3(L_z, z3))
    record(0, "check_m0_ex3", "M0-EX3-M2", "Nonzero sum (2*L_z)", "killed", lambda: check_m0_ex3(-L_z, 2 * L_z))
    record(0, "check_m0_ex3", "M0-EX3-M3", "Wrong shape 2x2 zero matrix", "killed", lambda: check_m0_ex3(-L_z, z2))

    # --- Module 1 ---
    record(1, "check_m1_ex1", "M1-EX1-BASE", "Valid baseline", "baseline", lambda: check_m1_ex1(K2_Z, z3, K2_Z))
    record(1, "check_m1_ex1", "M1-EX1-M1", "Swapped XY and YX", "killed", lambda: check_m1_ex1(z3, K2_Z, K2_Z))
    record(1, "check_m1_ex1", "M1-EX1-M2", "Sign flip on commutator (-Z)", "killed", lambda: check_m1_ex1(K2_Z, z3, -K2_Z))
    record(1, "check_m1_ex1", "M1-EX1-M3", "Claimed commutator is 0", "killed", lambda: check_m1_ex1(K2_Z, z3, z3))

    record(1, "check_m1_ex2", "M1-EX2-BASE", "Valid baseline", "baseline", lambda: check_m1_ex2(z3, z3))
    record(1, "check_m1_ex2", "M1-EX2-M1", "Nonzero [X, Z]", "killed", lambda: check_m1_ex2(K2_Z, z3))
    record(1, "check_m1_ex2", "M1-EX2-M2", "Nonzero [Y, Z]", "killed", lambda: check_m1_ex2(z3, K2_Z))
    record(1, "check_m1_ex2", "M1-EX2-M3", "Wrong shape 2x2 zero", "killed", lambda: check_m1_ex2(z2, z3))

    record(1, "check_m1_ex3", "M1-EX3-BASE", "Valid baseline", "baseline", lambda: check_m1_ex3(2 * SL2_E, (-2) * SL2_F, SL2_H))
    record(1, "check_m1_ex3", "M1-EX3-M1", "Missing factor 2 on [H, E]", "killed", lambda: check_m1_ex3(SL2_E, (-2) * SL2_F, SL2_H))
    record(1, "check_m1_ex3", "M1-EX3-M2", "Sign flip on [H, F] (+2F)", "killed", lambda: check_m1_ex3(2 * SL2_E, 2 * SL2_F, SL2_H))
    record(1, "check_m1_ex3", "M1-EX3-M3", "Sign flip on [E, F] (-H)", "killed", lambda: check_m1_ex3(2 * SL2_E, (-2) * SL2_F, -SL2_H))
    record(1, "check_m1_ex3", "M1-EX3-M4", "Swapped E and F targets", "killed", lambda: check_m1_ex3(2 * SL2_F, (-2) * SL2_E, SL2_H))

    record(1, "check_m1_ex4", "M1-EX4-BASE", "Valid baseline (5*K2_Z)", "baseline", lambda: check_m1_ex4(5 * K2_Z))
    record(
        1,
        "check_m1_ex4",
        "M1-EX4-EQ1",
        "Equivalent multiple (1*K2_Z)",
        "equivalent",
        lambda: check_m1_ex4(K2_Z),
        rationale="Any nonzero integer multiple k*K2_Z (k in Z\\{0}) is strictly upper-triangular, nonzero, and commutes with K2_X and K2_Y.",
    )
    record(
        1,
        "check_m1_ex4",
        "M1-EX4-EQ2",
        "Equivalent negative multiple (-7*K2_Z)",
        "equivalent",
        lambda: check_m1_ex4((-7) * K2_Z),
        rationale="Negative nonzero integer multiples of K2_Z satisfy the exact same open-ended specification.",
    )
    record(1, "check_m1_ex4", "M1-EX4-M1", "Zero matrix (trivial)", "killed", lambda: check_m1_ex4(z3))
    record(1, "check_m1_ex4", "M1-EX4-M2", "Identity matrix I_3 (commutes but not strictly upper-triangular)", "killed", lambda: check_m1_ex4(identity_mat(3)))
    record(1, "check_m1_ex4", "M1-EX4-M3", "K2_X (does not commute with K2_Y)", "killed", lambda: check_m1_ex4(K2_X))
    record(1, "check_m1_ex4", "M1-EX4-M4", "K2_Y (does not commute with K2_X)", "killed", lambda: check_m1_ex4(K2_Y))
    record(1, "check_m1_ex4", "M1-EX4-M5", "K2_X + K2_Z (does not commute with K2_Y)", "killed", lambda: check_m1_ex4(K2_X + K2_Z))
    record(1, "check_m1_ex4", "M1-EX4-M6", "Lower-triangular entry (1 at (2,0))", "killed", lambda: check_m1_ex4(IntMat([[0, 0, 1], [0, 0, 0], [1, 0, 0]])))
    record(1, "check_m1_ex4", "M1-EX4-M7", "Wrong size 2x2 upper-triangular", "killed", lambda: check_m1_ex4(SL2_E))

    # --- Module 2 ---
    record(2, "check_m2_ex1", "M2-EX1-BASE", "Valid baseline (True, False)", "baseline", lambda: check_m2_ex1(True, False))
    record(2, "check_m2_ex1", "M2-EX1-M1", "Swapped booleans (False, True)", "killed", lambda: check_m2_ex1(False, True))
    record(2, "check_m2_ex1", "M2-EX1-M2", "Both True", "killed", lambda: check_m2_ex1(True, True))
    record(2, "check_m2_ex1", "M2-EX1-M3", "Both False", "killed", lambda: check_m2_ex1(False, False))
    record(2, "check_m2_ex1", "M2-EX1-M4", "Non-boolean ints (1, 0)", "killed", lambda: check_m2_ex1(1, 0))

    record(2, "check_m2_ex2", "M2-EX2-BASE", "Valid baseline (zero 3x3, zero 2x2)", "baseline", lambda: check_m2_ex2(z3, z2))
    record(2, "check_m2_ex2", "M2-EX2-M1", "Nonzero K_2 Jacobi sum", "killed", lambda: check_m2_ex2(K2_Z, z2))
    record(2, "check_m2_ex2", "M2-EX2-M2", "Nonzero sl_2 Jacobi sum", "killed", lambda: check_m2_ex2(z3, SL2_H))
    record(2, "check_m2_ex2", "M2-EX2-M3", "Swapped shapes", "killed", lambda: check_m2_ex2(z2, z3))

    record(2, "check_m2_ex3", "M2-EX3-BASE", "Valid baseline (0, 0, H mod 2)", "baseline", lambda: check_m2_ex3(z2, z2, SL2_H.mod(2)))
    record(2, "check_m2_ex3", "M2-EX3-M1", "Unreduced 2*E", "killed", lambda: check_m2_ex3(2 * SL2_E, z2, SL2_H.mod(2)))
    record(2, "check_m2_ex3", "M2-EX3-M2", "Unreduced -2*F", "killed", lambda: check_m2_ex3(z2, (-2) * SL2_F, SL2_H.mod(2)))
    record(2, "check_m2_ex3", "M2-EX3-M3", "Unreduced SL2_H with -1 entry", "killed", lambda: check_m2_ex3(z2, z2, SL2_H))
    record(2, "check_m2_ex3", "M2-EX3-M4", "Zero [E, F]", "killed", lambda: check_m2_ex3(z2, z2, z2))

    # --- Module 3 ---
    record(3, "check_m3_ex1", "M3-EX1-BASE", "Valid baseline", "baseline", lambda: check_m3_ex1(("e_AB",), ("e_AB", "e_BC"), ()))
    record(3, "check_m3_ex1", "M3-EX1-M1", "Added vertex A to K_2 center", "killed", lambda: check_m3_ex1(("A", "e_AB"), ("e_AB", "e_BC"), ()))
    record(3, "check_m3_ex1", "M3-EX1-M2", "Omitted e_BC from P_3 center", "killed", lambda: check_m3_ex1(("e_AB",), ("e_AB",), ()))
    record(3, "check_m3_ex1", "M3-EX1-M3", "Claimed H is central in sl_2 over Z", "killed", lambda: check_m3_ex1(("e_AB",), ("e_AB", "e_BC"), ("H",)))

    record(3, "check_m3_ex2", "M3-EX2-BASE", "Valid baseline (A, e_AB)", "baseline", lambda: check_m3_ex2(["A", "e_AB"]))
    record(
        3,
        "check_m3_ex2",
        "M3-EX2-EQ1",
        "Equivalent ideal ({e_AB, e_BC})",
        "equivalent",
        lambda: check_m3_ex2(["e_AB", "e_BC"]),
        rationale="The center span(e_AB, e_BC) is a valid proper nonzero ideal of P_3.",
    )
    record(
        3,
        "check_m3_ex2",
        "M3-EX2-EQ2",
        "Equivalent ideal ({C, e_BC})",
        "equivalent",
        lambda: check_m3_ex2(["C", "e_BC"]),
        rationale="By symmetry of P_3 (swapping A and C), span(C, e_BC) is also a valid proper nonzero ideal.",
    )
    record(3, "check_m3_ex2", "M3-EX2-M1", "Empty set (trivial)", "killed", lambda: check_m3_ex2([]))
    record(3, "check_m3_ex2", "M3-EX2-M2", "Whole P_3 (improper)", "killed", lambda: check_m3_ex2(["A", "B", "C", "e_AB", "e_BC"]))
    record(3, "check_m3_ex2", "M3-EX2-M3", "Leaking vertex {A}", "killed", lambda: check_m3_ex2(["A"]))
    record(3, "check_m3_ex2", "M3-EX2-M4", "Leaking middle vertex {B, e_AB}", "killed", lambda: check_m3_ex2(["B", "e_AB"]))
    record(3, "check_m3_ex2", "M3-EX2-M5", "Unknown basis name", "killed", lambda: check_m3_ex2(["Z"]))

    record(3, "check_m3_ex3", "M3-EX3-BASE", "Valid baseline (True, False)", "baseline", lambda: check_m3_ex3(True, False))
    record(3, "check_m3_ex3", "M3-EX3-M1", "Claimed ideal = True", "killed", lambda: check_m3_ex3(True, True))
    record(3, "check_m3_ex3", "M3-EX3-M2", "Claimed subalgebra = False", "killed", lambda: check_m3_ex3(False, False))
    record(3, "check_m3_ex3", "M3-EX3-M3", "Swapped booleans", "killed", lambda: check_m3_ex3(False, True))
    record(3, "check_m3_ex3", "M3-EX3-M4", "Non-boolean input", "killed", lambda: check_m3_ex3("yes", "no"))

    # --- Module 4 ---
    record(4, "check_m4_ex1", "M4-EX1-BASE", "Valid baseline (True, True, False, False)", "baseline", lambda: check_m4_ex1(True, True, False, False))
    record(4, "check_m4_ex1", "M4-EX1-M1", "Claimed K_2 not nilpotent", "killed", lambda: check_m4_ex1(False, True, False, False))
    record(4, "check_m4_ex1", "M4-EX1-M2", "Claimed B_2 not solvable", "killed", lambda: check_m4_ex1(True, False, False, False))
    record(4, "check_m4_ex1", "M4-EX1-M3", "Claimed B_2 nilpotent", "killed", lambda: check_m4_ex1(True, True, True, False))
    record(4, "check_m4_ex1", "M4-EX1-M4", "Claimed sl_2 solvable", "killed", lambda: check_m4_ex1(True, True, False, True))
    record(4, "check_m4_ex1", "M4-EX1-M5", "Non-boolean int input", "killed", lambda: check_m4_ex1(1, True, False, False))

    record(4, "check_m4_ex2", "M4-EX2-BASE", "Valid baseline (1, 2, 2, None)", "baseline", lambda: check_m4_ex2(1, 2, 2, None))
    record(4, "check_m4_ex2", "M4-EX2-M1", "Wrong E_2 class (0)", "killed", lambda: check_m4_ex2(0, 2, 2, None))
    record(4, "check_m4_ex2", "M4-EX2-M2", "Wrong K_2 class (1)", "killed", lambda: check_m4_ex2(1, 1, 2, None))
    record(4, "check_m4_ex2", "M4-EX2-M3", "Wrong P_3 class (3)", "killed", lambda: check_m4_ex2(1, 2, 3, None))
    record(4, "check_m4_ex2", "M4-EX2-M4", "Claimed B_2 has class 2", "killed", lambda: check_m4_ex2(1, 2, 2, 2))
    record(4, "check_m4_ex2", "M4-EX2-M5", "Boolean True masquerading as int 1", "killed", lambda: check_m4_ex2(True, 2, 2, None))

    # --- Module 5 ---
    record(5, "check_m5_ex1", "M5-EX1-BASE", "Valid baseline K_3", "baseline", lambda: check_m5_ex1(6, ("e_0_1", "e_0_2", "e_1_2"), ((0, 1, 2),)))
    record(5, "check_m5_ex1", "M5-EX1-M1", "Wrong dim (3)", "killed", lambda: check_m5_ex1(3, ("e_0_1", "e_0_2", "e_1_2"), ((0, 1, 2),)))
    record(5, "check_m5_ex1", "M5-EX1-M2", "Missing edge in center", "killed", lambda: check_m5_ex1(6, ("e_0_1", "e_0_2"), ((0, 1, 2),)))
    record(5, "check_m5_ex1", "M5-EX1-M3", "Empty triangle list", "killed", lambda: check_m5_ex1(6, ("e_0_1", "e_0_2", "e_1_2"), ()))

    record(5, "check_m5_ex2", "M5-EX2-BASE", "Valid baseline", "baseline", lambda: check_m5_ex2(("v_2", "e_0_1"), ((0, 1), (2, 3))))
    record(5, "check_m5_ex2", "M5-EX2-M1", "Omitted isolated vertex v_2 from center", "killed", lambda: check_m5_ex2(("e_0_1",), ((0, 1), (2, 3))))
    record(5, "check_m5_ex2", "M5-EX2-M2", "Merged components of 2K_2", "killed", lambda: check_m5_ex2(("v_2", "e_0_1"), ((0, 1, 2, 3),)))
    record(5, "check_m5_ex2", "M5-EX2-M3", "Wrong isolated vertex v_0", "killed", lambda: check_m5_ex2(("v_0", "e_0_1"), ((0, 1), (2, 3))))

    record(5, "check_m5_ex3", "M5-EX3-BASE", "Valid baseline (K_3 on {0,1,2} + iso 3)", "baseline", lambda: check_m5_ex3(make_graph(4, [(0, 1), (0, 2), (1, 2)])))
    record(
        5,
        "check_m5_ex3",
        "M5-EX3-EQ1",
        "Equivalent relabeling (iso vertex 0)",
        "equivalent",
        lambda: check_m5_ex3(make_graph(4, [(1, 2), (1, 3), (2, 3)])),
        rationale="Relabeling the isolated vertex to 0 yields an isomorphic 4-vertex graph with 1 triangle and 1 isolated vertex.",
    )
    record(
        5,
        "check_m5_ex3",
        "M5-EX3-EQ2",
        "Equivalent relabeling (iso vertex 1)",
        "equivalent",
        lambda: check_m5_ex3(make_graph(4, [(0, 2), (0, 3), (2, 3)])),
        rationale="Relabeling the isolated vertex to 1 satisfies the exact same open-ended specification.",
    )
    record(5, "check_m5_ex3", "M5-EX3-M1", "Empty 4-vertex graph (no triangle)", "killed", lambda: check_m5_ex3(make_graph(4, [])))
    record(5, "check_m5_ex3", "M5-EX3-M2", "P_4 (no triangle, no isolated vertex)", "killed", lambda: check_m5_ex3(make_graph(4, [(0, 1), (1, 2), (2, 3)])))
    record(5, "check_m5_ex3", "M5-EX3-M3", "K_4 (triangles but 0 isolated vertices)", "killed", lambda: check_m5_ex3(make_graph(4, [(0, 1), (0, 2), (0, 3), (1, 2), (1, 3), (2, 3)])))
    record(5, "check_m5_ex3", "M5-EX3-M4", "K_3 on 3 vertices (wrong n=3)", "killed", lambda: check_m5_ex3(make_graph(3, [(0, 1), (0, 2), (1, 2)])))
    record(5, "check_m5_ex3", "M5-EX3-M5", "Raw list instead of SimpleGraph", "killed", lambda: check_m5_ex3([(0, 1), (0, 2), (1, 2)]))

    def summarize(mod_filter: int | None = None) -> dict[str, int]:
        subset = [c for c in cases if mod_filter is None or c["module_id"] == mod_filter]
        return {
            "baseline_pass": sum(1 for c in subset if c["outcome"] == "baseline_pass"),
            "baseline_fail": sum(1 for c in subset if c["outcome"] == "baseline_fail"),
            "killed": sum(1 for c in subset if c["outcome"] == "killed"),
            "equivalent": sum(1 for c in subset if c["outcome"] == "equivalent"),
            "insensitive": sum(1 for c in subset if c["outcome"] == "insensitive"),
            "equivalent_unexpectedly_killed": sum(
                1 for c in subset if c["outcome"] == "equivalent_unexpectedly_killed"
            ),
        }

    overall_counts = summarize()
    passed = (
        overall_counts["baseline_fail"] == 0
        and overall_counts["insensitive"] == 0
        and overall_counts["equivalent_unexpectedly_killed"] == 0
    )

    return {
        "protocol": "MESHUGAH-1.1 Art. IV.3",
        "overall": overall_counts,
        "by_module": {
            "0": summarize(0),
            "1": summarize(1),
            "2": summarize(2),
            "3": summarize(3),
            "4": summarize(4),
            "5": summarize(5),
        },
        "cases": cases,
        "passed": passed,
    }


def main() -> int:
    report = run_suite()
    out_dir = REPO_ROOT / "outputs" / "hostile_audit"
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "mutation_report.json").write_text(
        json.dumps(report, indent=2) + "\n", encoding="utf-8"
    )
    print(json.dumps({"overall": report["overall"], "by_module": report["by_module"], "passed": report["passed"]}, indent=2))
    return 0 if report["passed"] else 1


if __name__ == "__main__":
    raise SystemExit(main())

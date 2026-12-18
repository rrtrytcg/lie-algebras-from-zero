"""Auto-graders for Modules 0 and 1 exercises (MESHUGAH-1.1 Art. IV mutation-tested)."""

from __future__ import annotations

from dataclasses import dataclass

from .algebras import (
    ALG_B2,
    ALG_E2,
    ALG_F2_TRAP,
    ALG_K2,
    ALG_P3,
    ALG_SL2,
    check_ideal_subset,
    check_subalgebra_subset,
    derived_series,
    is_nilpotent,
    is_solvable,
    lower_central_series,
    nilpotency_class,
)
from .exact_mat import IntMat, _require_int, commutator, zero_mat
from .examples import K2_X, K2_Y, K2_Z, L_x, L_y, L_z, SL2_E, SL2_F, SL2_H
from .graphs import SimpleGraph, from_graph, graph_center_basis, make_graph


@dataclass(frozen=True)
class GradeResult:
    passed: bool
    message: str
    hint: str = ""

    def __bool__(self) -> bool:
        return self.passed

    def __str__(self) -> str:
        prefix = "PASS" if self.passed else "TRY AGAIN"
        if self.hint and not self.passed:
            return f"[{prefix}] {self.message}\nHint: {self.hint}"
        return f"[{prefix}] {self.message}"


def _validate_int_triple(obj: object, label: str) -> tuple[int, int, int] | None:
    if not isinstance(obj, (tuple, list)) or len(obj) != 3:
        return None
    try:
        return tuple(_require_int(v, context=label) for v in obj)  # type: ignore[return-value]
    except TypeError:
        return None


# ===========================================================================
# Module 0 Graders
# ===========================================================================


def check_m0_ex1(after_x_then_y: object, after_y_then_x: object) -> GradeResult:
    """Check Module 0 Exercise 1: applying R_x then R_y vs R_y then R_x to (1, 0, 0)."""
    xy = _validate_int_triple(after_x_then_y, "after_x_then_y")
    yx = _validate_int_triple(after_y_then_x, "after_y_then_x")
    if xy is None or yx is None:
        return GradeResult(
            False,
            "Both answers must be 3-tuples of exact integers (no floats).",
            "Use apply_move(R_y, apply_move(R_x, (1, 0, 0))) and the reversed order.",
        )

    expected_xy = (0, 0, -1)
    expected_yx = (0, 1, 0)

    if xy == expected_yx and yx == expected_xy:
        return GradeResult(
            False,
            "You computed the two final positions accurately, but their order is swapped.",
            "Remember Convention C-02: 'do X first, then Y' means apply_move(R_y, apply_move(R_x, start)).",
        )
    if xy != expected_xy:
        return GradeResult(
            False,
            f"after_x_then_y = {xy} is not the final position of (1, 0, 0) after R_x then R_y.",
            "Trace step by step: what does R_x do to (1, 0, 0), and then what does R_y do to that result?",
        )
    if yx != expected_yx:
        return GradeResult(
            False,
            f"after_y_then_x = {yx} is not the final position of (1, 0, 0) after R_y then R_x.",
            "Trace step by step: first apply R_y to (1, 0, 0), then apply R_x to that intermediate position.",
        )
    return GradeResult(
        True,
        "Exact match! Doing R_x then R_y sends (1, 0, 0) to (0, 0, -1), whereas R_y then R_x sends it to (0, 1, 0).",
    )


def check_m0_ex2(bracket_xy: object, bracket_yz: object, bracket_zx: object) -> GradeResult:
    """Check Module 0 Exercise 2: cyclic brackets [L_x, L_y], [L_y, L_z], [L_z, L_x]."""
    for name, val in (("bracket_xy", bracket_xy), ("bracket_yz", bracket_yz), ("bracket_zx", bracket_zx)):
        if not isinstance(val, IntMat):
            return GradeResult(
                False,
                f"{name} must be an IntMat (got {type(val).__name__}).",
                "Compute each bracket using commutator(L_i, L_j).",
            )
        if val.shape != (3, 3):
            return GradeResult(
                False,
                f"{name} has shape {val.shape}; expected (3, 3).",
                "Each L_i is a 3x3 integer matrix.",
            )

    if bracket_xy == -L_z or bracket_yz == -L_x or bracket_zx == -L_y:
        return GradeResult(
            False,
            "At least one cyclic bracket has the opposite sign.",
            "Check the order of inputs to commutator(A, B) = A @ B - B @ A: cyclic order is (x, y), (y, z), (z, x).",
        )
    if bracket_xy != L_z:
        return GradeResult(False, "[L_x, L_y] does not match the expected 3x3 matrix.", "Evaluate commutator(L_x, L_y).")
    if bracket_yz != L_x:
        return GradeResult(False, "[L_y, L_z] does not match the expected 3x3 matrix.", "Evaluate commutator(L_y, L_z).")
    if bracket_zx != L_y:
        return GradeResult(False, "[L_z, L_x] does not match the expected 3x3 matrix.", "Evaluate commutator(L_z, L_x).")

    return GradeResult(
        True,
        "Exact match! The cyclic brackets close cleanly: [L_x, L_y] = L_z, [L_y, L_z] = L_x, [L_z, L_x] = L_y.",
    )


def check_m0_ex3(bracket_yx: object, sum_xy_yx: object) -> GradeResult:
    """Check Module 0 Exercise 3: reversing order negates the bracket, so [L_x, L_y] + [L_y, L_x] = 0."""
    if not isinstance(bracket_yx, IntMat) or not isinstance(sum_xy_yx, IntMat):
        return GradeResult(
            False,
            "Both arguments must be IntMat objects.",
            "Compute commutator(L_y, L_x) and add it to commutator(L_x, L_y).",
        )
    if bracket_yx.shape != (3, 3) or sum_xy_yx.shape != (3, 3):
        return GradeResult(
            False,
            "Both matrices must have shape (3, 3).",
            "Use the 3x3 generators L_x and L_y.",
        )
    if bracket_yx == L_z:
        return GradeResult(
            False,
            "[L_y, L_x] is not +L_z — reversing the order flips the sign.",
            "Compare L_y @ L_x - L_x @ L_y with L_x @ L_y - L_y @ L_x.",
        )
    if bracket_yx != -L_z:
        return GradeResult(
            False,
            "[L_y, L_x] does not match the expected matrix.",
            "Compute commutator(L_y, L_x).",
        )
    if sum_xy_yx != zero_mat(3, 3):
        return GradeResult(
            False,
            "[L_x, L_y] + [L_y, L_x] is not the 3x3 zero matrix.",
            "Add commutator(L_x, L_y) and commutator(L_y, L_x).",
        )
    return GradeResult(
        True,
        "Exact match! Reversing order flips the sign ([L_y, L_x] = -L_z), and the two opposites cancel to 0.",
    )


# ===========================================================================
# Module 1 Graders
# ===========================================================================


def check_m1_ex1(prod_xy: object, prod_yx: object, comm_xy: object) -> GradeResult:
    """Check Module 1 Exercise 1: K2_X @ K2_Y, K2_Y @ K2_X, and [K2_X, K2_Y]."""
    for name, val in (("prod_xy", prod_xy), ("prod_yx", prod_yx), ("comm_xy", comm_xy)):
        if not isinstance(val, IntMat):
            return GradeResult(
                False,
                f"{name} must be an IntMat (got {type(val).__name__}).",
                "Use K2_X @ K2_Y, K2_Y @ K2_X, and commutator(K2_X, K2_Y).",
            )
        if val.shape != (3, 3):
            return GradeResult(False, f"{name} must be 3x3.", "K2_X and K2_Y are 3x3 matrices.")

    z0 = zero_mat(3, 3)
    if prod_xy == z0 and prod_yx == K2_Z:
        return GradeResult(
            False,
            "prod_xy and prod_yx are swapped.",
            "Check which product shifts slot 3 -> 2 -> 1 (K2_X @ K2_Y) and which dies immediately (K2_Y @ K2_X).",
        )
    if prod_xy != K2_Z:
        return GradeResult(False, "prod_xy does not equal K2_X @ K2_Y.", "Multiply K2_X @ K2_Y.")
    if prod_yx != z0:
        return GradeResult(False, "prod_yx does not equal K2_Y @ K2_X.", "Multiply K2_Y @ K2_X.")
    if comm_xy != K2_Z:
        return GradeResult(
            False,
            "comm_xy does not equal [K2_X, K2_Y] = K2_X @ K2_Y - K2_Y @ K2_X.",
            "Subtract prod_yx from prod_xy.",
        )
    return GradeResult(
        True,
        "Exact match! K2_X @ K2_Y = K2_Z, K2_Y @ K2_X = 0, so [K2_X, K2_Y] = K2_Z.",
    )


def check_m1_ex2(comm_xz: object, comm_yz: object) -> GradeResult:
    """Check Module 1 Exercise 2: K2_Z commutes with both K2_X and K2_Y."""
    for name, val in (("comm_xz", comm_xz), ("comm_yz", comm_yz)):
        if not isinstance(val, IntMat) or val.shape != (3, 3):
            return GradeResult(
                False,
                f"{name} must be a 3x3 IntMat.",
                "Use commutator(K2_X, K2_Z) and commutator(K2_Y, K2_Z).",
            )
    z0 = zero_mat(3, 3)
    if comm_xz != z0 or comm_yz != z0:
        return GradeResult(
            False,
            "At least one of [K2_X, K2_Z] or [K2_Y, K2_Z] is nonzero.",
            "Compute both products in commutator(K2_X, K2_Z) and commutator(K2_Y, K2_Z).",
        )
    return GradeResult(
        True,
        "Exact match! Both [K2_X, K2_Z] and [K2_Y, K2_Z] are 0 — the leftover Z commutes with everything in K_2.",
    )


def check_m1_ex3(comm_he: object, comm_hf: object, comm_ef: object) -> GradeResult:
    """Check Module 1 Exercise 3: sl_2(Z) commutators [H, E], [H, F], [E, F]."""
    for name, val in (("comm_he", comm_he), ("comm_hf", comm_hf), ("comm_ef", comm_ef)):
        if not isinstance(val, IntMat) or val.shape != (2, 2):
            return GradeResult(
                False,
                f"{name} must be a 2x2 IntMat.",
                "Use commutator(SL2_H, SL2_E), commutator(SL2_H, SL2_F), and commutator(SL2_E, SL2_F).",
            )
    if comm_he != 2 * SL2_E:
        return GradeResult(
            False,
            "[H, E] is incorrect.",
            "Compute SL2_H @ SL2_E - SL2_E @ SL2_H; note the factor of 2!",
        )
    if comm_hf != (-2) * SL2_F:
        return GradeResult(
            False,
            "[H, F] is incorrect.",
            "Check the sign of SL2_H @ SL2_F - SL2_F @ SL2_H.",
        )
    if comm_ef != SL2_H:
        return GradeResult(
            False,
            "[E, F] is incorrect.",
            "Compute SL2_E @ SL2_F - SL2_F @ SL2_E.",
        )
    return GradeResult(
        True,
        "Exact match! [H, E] = 2E, [H, F] = -2F, [E, F] = H — unlike K_2, sl_2 never dies out under repeated brackets.",
    )


def check_m1_ex4(candidate: object) -> GradeResult:
    """Check Module 1 Exercise 4: any nonzero 3x3 strictly upper-triangular IntMat commuting with K2_X and K2_Y."""
    if not isinstance(candidate, IntMat):
        return GradeResult(
            False,
            f"Expected a 3x3 IntMat (got {type(candidate).__name__}).",
            "Build a 3x3 matrix with IntMat([[0, a, c], [0, 0, b], [0, 0, 0]]).",
        )
    if candidate.shape != (3, 3):
        return GradeResult(
            False,
            f"Matrix has shape {candidate.shape}; expected (3, 3).",
            "Construct a 3x3 matrix.",
        )
    if not candidate.is_strictly_upper_triangular():
        return GradeResult(
            False,
            "Your matrix is not strictly upper-triangular (entries on or below the diagonal must all be 0).",
            "Remember: only the three positions strictly above the diagonal can be nonzero.",
        )
    if candidate.is_zero():
        return GradeResult(
            False,
            "The zero matrix commutes with everything trivially, so the prompt asks for a NONZERO matrix.",
            "Try placing a nonzero integer in one of the strictly upper-triangular slots and testing its commutators.",
        )
    cx = commutator(candidate, K2_X)
    cy = commutator(candidate, K2_Y)
    if not cx.is_zero() or not cy.is_zero():
        return GradeResult(
            False,
            "Your matrix fails to commute with K2_X or K2_Y.",
            "Test commutator(M, K2_X) and commutator(M, K2_Y): which of the 3 upper-triangular slots forces both to vanish?",
        )
    return GradeResult(
        True,
        f"Exact match! Your matrix ({candidate[0, 2]} * K2_Z) is strictly upper-triangular, nonzero, and commutes with both K2_X and K2_Y.",
    )


# ===========================================================================
# Module 2 Graders (What a Lie algebra is)
# ===========================================================================


def check_m2_ex1(skew_ok: object, strict_alt_ok: object) -> GradeResult:
    """Check Module 2 Exercise 1: ALG_F2_TRAP fools skew-symmetry (True) but fails strict alternation (False)."""
    if not isinstance(skew_ok, bool) or not isinstance(strict_alt_ok, bool):
        return GradeResult(
            False,
            "Both arguments must be booleans (True or False).",
            "Call check_skew_symmetry(ALG_F2_TRAP) and check_strict_alternation(ALG_F2_TRAP).",
        )
    if skew_ok is False and strict_alt_ok is True:
        return GradeResult(
            False,
            "The two booleans are reversed.",
            "Over F_2, 1 == -1 (mod 2), so skew-symmetry is fooled (True) while strict alternation catches [x, x] = x != 0 (False).",
        )
    if skew_ok is not True:
        return GradeResult(
            False,
            "skew_ok should be True on ALG_F2_TRAP.",
            "Evaluate check_skew_symmetry(ALG_F2_TRAP): 1 + 1 = 0 (mod 2)!",
        )
    if strict_alt_ok is not False:
        return GradeResult(
            False,
            "strict_alt_ok should be False on ALG_F2_TRAP.",
            "Evaluate check_strict_alternation(ALG_F2_TRAP): [x, x] = x != 0.",
        )
    return GradeResult(
        True,
        "Exact match! Over F_2, skew-symmetry is fooled (True), while strict alternation [x, x] = 0 catches the fake bracket (False).",
    )


def check_m2_ex2(jac_k2: object, jac_sl2: object) -> GradeResult:
    """Check Module 2 Exercise 2: Jacobi sum vanishes for (K2_X, K2_Y, K2_Z) and (SL2_H, SL2_E, SL2_F)."""
    if not isinstance(jac_k2, IntMat) or jac_k2.shape != (3, 3):
        return GradeResult(
            False,
            "jac_k2 must be a 3x3 IntMat.",
            "Compute jacobi_sum_mat(K2_X, K2_Y, K2_Z).",
        )
    if not isinstance(jac_sl2, IntMat) or jac_sl2.shape != (2, 2):
        return GradeResult(
            False,
            "jac_sl2 must be a 2x2 IntMat.",
            "Compute jacobi_sum_mat(SL2_H, SL2_E, SL2_F).",
        )
    if jac_k2 != zero_mat(3, 3):
        return GradeResult(
            False,
            "jac_k2 is not the 3x3 zero matrix.",
            "Check all three cyclic terms in jacobi_sum_mat(K2_X, K2_Y, K2_Z).",
        )
    if jac_sl2 != zero_mat(2, 2):
        return GradeResult(
            False,
            "jac_sl2 is not the 2x2 zero matrix.",
            "Check all three cyclic terms in jacobi_sum_mat(SL2_H, SL2_E, SL2_F).",
        )
    return GradeResult(
        True,
        "Exact match! Both K_2 and sl_2 satisfy the Jacobi identity with exact zero leftovers.",
    )


def check_m2_ex3(he_mod2: object, hf_mod2: object, ef_mod2: object) -> GradeResult:
    """Check Module 2 Exercise 3: sl_2 brackets reduced modulo 2 (exact F_2 arithmetic)."""
    for name, val in (("he_mod2", he_mod2), ("hf_mod2", hf_mod2), ("ef_mod2", ef_mod2)):
        if not isinstance(val, IntMat) or val.shape != (2, 2):
            return GradeResult(
                False,
                f"{name} must be a 2x2 IntMat.",
                "Compute commutator(A, B).mod(2) for each pair in sl_2.",
            )
    z2 = zero_mat(2, 2)
    h_mod2 = SL2_H.mod(2)
    if he_mod2 != z2 or hf_mod2 != z2:
        return GradeResult(
            False,
            "Over F_2, both [H, E] = 2E and [H, F] = -2F reduce to the 2x2 zero matrix.",
            "Call .mod(2) on commutator(SL2_H, SL2_E) and commutator(SL2_H, SL2_F).",
        )
    if ef_mod2 != h_mod2:
        return GradeResult(
            False,
            "[E, F] mod 2 does not match H mod 2.",
            "Call commutator(SL2_E, SL2_F).mod(2); note -1 mod 2 == 1.",
        )
    return GradeResult(
        True,
        "Exact match! Over F_2, [H, E] = 0 and [H, F] = 0 while [E, F] = H — so sl_2(F_2) collapses into a Heisenberg-like table!",
    )


# ===========================================================================
# Module 3 Graders (Subalgebras, ideals, quotients, and the center)
# ===========================================================================


def _parse_basis_names(obj: object, label: str) -> set[str] | None:
    if not isinstance(obj, (list, tuple, set, frozenset)):
        return None
    if not all(isinstance(x, str) for x in obj):
        return None
    return set(obj)


def check_m3_ex1(center_k2: object, center_p3: object, center_sl2: object) -> GradeResult:
    """Check Module 3 Exercise 1: centers of K_2, P_3, and sl_2."""
    ck = _parse_basis_names(center_k2, "center_k2")
    cp = _parse_basis_names(center_p3, "center_p3")
    cs = _parse_basis_names(center_sl2, "center_sl2")
    if ck is None or cp is None or cs is None:
        return GradeResult(
            False,
            "Each center must be a tuple, list, or set of basis element names (strings).",
            "Use center_basis(ALG_K2), center_basis(ALG_P3), and center_basis(ALG_SL2).",
        )
    if ck != {"e_AB"}:
        return GradeResult(
            False,
            f"center_k2 = {sorted(ck)} is incorrect.",
            "In K_2, only the edge element e_AB commutes with every element.",
        )
    if cp != {"e_AB", "e_BC"}:
        return GradeResult(
            False,
            f"center_p3 = {sorted(cp)} is incorrect.",
            "In the path A-B-C (P_3), every vertex has an incident edge; which basis elements commute with all 5?",
        )
    if cs != set():
        return GradeResult(
            False,
            f"center_sl2 = {sorted(cs)} is incorrect.",
            "Does ANY basis element of sl_2 (over Z) commute with all of H, E, F?",
        )
    return GradeResult(
        True,
        "Exact match! z(K_2) = {e_AB}, z(P_3) = {e_AB, e_BC}, and z(sl_2) = {} (trivial center {0}).",
    )


def check_m3_ex2(p3_ideal_subset: object) -> GradeResult:
    """Check Module 3 Exercise 2: any proper, nonempty basis-spanned ideal of ALG_P3."""
    chosen = _parse_basis_names(p3_ideal_subset, "p3_ideal_subset")
    if chosen is None:
        return GradeResult(
            False,
            "Provide a list, tuple, or set of basis names from ALG_P3.",
            "Basis names of ALG_P3 are ('A', 'B', 'C', 'e_AB', 'e_BC').",
        )
    unknown = chosen - set(ALG_P3.basis)
    if unknown:
        return GradeResult(
            False,
            f"Unknown basis name(s) for P_3: {sorted(unknown)}.",
            "Choose from ('A', 'B', 'C', 'e_AB', 'e_BC').",
        )
    if len(chosen) == 0:
        return GradeResult(
            False,
            "The empty set ({0}) is a trivial ideal; build a NONEMPTY proper ideal.",
            "Try including an edge element like 'e_AB' or 'e_BC'.",
        )
    if len(chosen) == ALG_P3.dim:
        return GradeResult(
            False,
            "Selecting all 5 basis elements gives the whole algebra; build a PROPER ideal (fewer than 5 elements).",
            "Can you keep only the edge elements, or a vertex together with its incident edge?",
        )
    ok, leak = check_ideal_subset(ALG_P3, sorted(chosen))
    if not ok:
        return GradeResult(
            False,
            f"Not an ideal — bracket leaked outside your subset: {leak}.",
            "Whenever you include a vertex u, any edge touching u can be produced by [neighbor, u], so that edge must be inside your ideal too!",
        )
    return GradeResult(
        True,
        f"Exact match! span({sorted(chosen)}) is a valid proper nonzero ideal of P_3 (safe to collapse to 0 in a quotient).",
    )


def check_m3_ex3(is_subalg: object, is_ideal: object) -> GradeResult:
    """Check Module 3 Exercise 3: span(H, E) in sl_2 is a subalgebra (True) but NOT an ideal (False)."""
    if not isinstance(is_subalg, bool) or not isinstance(is_ideal, bool):
        return GradeResult(
            False,
            "Both arguments must be booleans (True or False).",
            "Call check_subalgebra_subset(ALG_SL2, ['H', 'E'])[0] and check_ideal_subset(ALG_SL2, ['H', 'E'])[0].",
        )
    ok_sub, _ = check_subalgebra_subset(ALG_SL2, ["H", "E"])
    ok_id, leak = check_ideal_subset(ALG_SL2, ["H", "E"])
    if is_subalg != ok_sub:
        return GradeResult(
            False,
            "is_subalg is incorrect for span(H, E) in sl_2.",
            "Check [H, E] = 2E: does it stay inside span(H, E)?",
        )
    if is_ideal != ok_id:
        return GradeResult(
            False,
            "is_ideal is incorrect for span(H, E) in sl_2.",
            f"Test bracketing with an outside element F: {leak}.",
        )
    return GradeResult(
        True,
        "Exact match! span(H, E) is closed on its own (subalgebra = True), but [F, H] = 2F escapes outside it (ideal = False).",
    )


# ===========================================================================
# Module 4 Graders (Derived and lower central series)
# ===========================================================================


def check_m4_ex1(k2_nilp: object, b2_solv: object, b2_nilp: object, sl2_solv: object) -> GradeResult:
    """Check Module 4 Exercise 1: classify K_2, B_2 = span(H, E), and sl_2."""
    for name, val in (
        ("k2_nilp", k2_nilp),
        ("b2_solv", b2_solv),
        ("b2_nilp", b2_nilp),
        ("sl2_solv", sl2_solv),
    ):
        if not isinstance(val, bool):
            return GradeResult(
                False,
                f"{name} must be a boolean (True or False).",
                "Use is_nilpotent(alg) and is_solvable(alg).",
            )
    if k2_nilp is not True:
        return GradeResult(False, "k2_nilp should be True.", "In K_2, g^2 = [g, [g, g]] = 0.")
    if b2_solv is not True or b2_nilp is not False:
        return GradeResult(
            False,
            "B_2 = span(H, E) is solvable (True) yet NOT nilpotent (False)!",
            "Compare derived_series(ALG_B2) (hits 0 at step 2) vs lower_central_series(ALG_B2) (stuck at {E}).",
        )
    if sl2_solv is not False:
        return GradeResult(False, "sl2_solv should be False.", "In sl_2, [g, g] = g forever.")
    return GradeResult(
        True,
        "Exact match! K_2 is nilpotent, B_2 = span(H, E) separates solvable from nilpotent, and sl_2 is neither.",
    )


def check_m4_ex2(e2_class: object, k2_class: object, p3_class: object, b2_class: object) -> GradeResult:
    """Check Module 4 Exercise 2: exact nilpotency classes (1, 2, 2, None)."""
    expected = (1, 2, 2, None)
    got = (e2_class, k2_class, p3_class, b2_class)
    if any(isinstance(v, bool) for v in got):
        return GradeResult(False, "Expected integers or None (not booleans).", "Call nilpotency_class(alg).")
    if got != expected:
        return GradeResult(
            False,
            f"Got nilpotency classes {got}; expected (1, 2, 2, None) for (E_2, K_2, P_3, B_2).",
            "Call nilpotency_class on ALG_E2, ALG_K2, ALG_P3, and ALG_B2.",
        )
    return GradeResult(
        True,
        "Exact match! Abelian E_2 has class 1, both K_2 and P_3 are 2-step nilpotent (class 2), and B_2 returns None.",
    )


# ===========================================================================
# Module 5 Graders (Graph Lie algebras n_G, 0-based 0..n-1)
# ===========================================================================


def check_m5_ex1(dim_k3: object, center_k3: object, tris_k3: object) -> GradeResult:
    """Check Module 5 Exercise 1: triangle graph K_3 on {0, 1, 2}."""
    if isinstance(dim_k3, bool) or dim_k3 != 6:
        return GradeResult(
            False,
            f"dim_k3 = {dim_k3!r} is incorrect.",
            "K_3 has 3 vertices (0, 1, 2) and 3 edges (0,1), (0,2), (1,2), so dim = |V| + |E| = 6.",
        )
    c_set = _parse_basis_names(center_k3, "center_k3")
    if c_set != {"e_0_1", "e_0_2", "e_1_2"}:
        return GradeResult(
            False,
            f"center_k3 = {center_k3!r} is incorrect.",
            "K_3 has no isolated vertices, so its center is all 3 edges: ('e_0_1', 'e_0_2', 'e_1_2').",
        )
    if not isinstance(tris_k3, (list, tuple)) or tuple(tuple(t) for t in tris_k3) != ((0, 1, 2),):
        return GradeResult(
            False,
            f"tris_k3 = {tris_k3!r} is incorrect.",
            "Call g_k3.triangles(): K_3 has the single triangle (0, 1, 2).",
        )
    return GradeResult(
        True,
        "Exact match! K_3 on {0, 1, 2} yields a 6-dim 2-step nilpotent algebra with 3-dim center and 1 triangle.",
    )


def check_m5_ex2(center_k2_iso: object, comps_2k2: object) -> GradeResult:
    """Check Module 5 Exercise 2: isolated vertex enters center; 2K_2 splits into 2 components."""
    c_set = _parse_basis_names(center_k2_iso, "center_k2_iso")
    if c_set != {"v_2", "e_0_1"}:
        return GradeResult(
            False,
            f"center_k2_iso = {center_k2_iso!r} is incorrect.",
            "For n=3 with single edge (0, 1), vertex 2 is isolated, so z(n_G) = {'v_2', 'e_0_1'}!",
        )
    if not isinstance(comps_2k2, (list, tuple)):
        return GradeResult(False, "comps_2k2 must be a tuple or list of component tuples.", "Call g_2k2.connected_components().")
    norm_comps = tuple(sorted(tuple(sorted(c)) for c in comps_2k2))
    if norm_comps != ((0, 1), (2, 3)):
        return GradeResult(
            False,
            f"comps_2k2 = {comps_2k2!r} is incorrect.",
            "For 2K_2 on {0,1,2,3} with edges (0,1) and (2,3), the components are ((0, 1), (2, 3)).",
        )
    return GradeResult(
        True,
        "Exact match! Isolated vertex v_2 joins the center alongside e_0_1, and 2K_2 splits cleanly into ((0, 1), (2, 3)).",
    )


def check_m5_ex3(user_graph: object) -> GradeResult:
    """Open-ended Module 5 Exercise 3: build any simple graph on 4 vertices (0..3) with >= 1 triangle and 1 isolated vertex."""
    if not isinstance(user_graph, SimpleGraph):
        return GradeResult(
            False,
            f"Expected a SimpleGraph built with make_graph(4, edges); got {type(user_graph).__name__}.",
            "Build a graph with make_graph(4, [...]).",
        )
    if user_graph.n != 4:
        return GradeResult(
            False,
            f"Graph has {user_graph.n} vertices; expected n = 4 (vertices 0, 1, 2, 3).",
            "Call make_graph(4, edges).",
        )
    if len(user_graph.triangles()) < 1:
        return GradeResult(
            False,
            "Your graph has no triangle yet.",
            "Connect 3 of the 4 vertices pairwise (3 edges) to form a triangle.",
        )
    if len(user_graph.isolated_vertices()) != 1:
        return GradeResult(
            False,
            f"Your graph has {len(user_graph.isolated_vertices())} isolated vertices; expected exactly 1.",
            "Leave one of the 4 vertices untouched by any edge!",
        )
    alg = from_graph(user_graph.n, user_graph.edges)
    return GradeResult(
        True,
        f"Exact match! Your 4-vertex graph (K_3 + isolated vertex {user_graph.isolated_vertices()[0]}) gives dim(n_G) = {alg.dim}, center = {graph_center_basis(user_graph)}, and nilpotency class {nilpotency_class(alg)}.",
    )


# ===========================================================================
# Module 6 Graders (Derivations & Vicinal Preorder)
# ===========================================================================


def check_m6_ex1(valid_ok: object, broken_ok: object) -> GradeResult:
    """Check Module 6 Exercise 1: derivation product-rule check on valid vs broken map on K_2."""
    if not isinstance(valid_ok, bool) or not isinstance(broken_ok, bool):
        return GradeResult(
            False,
            "Both valid_ok and broken_ok must be booleans (True or False).",
            "Call check_derivation(ALG_K2, mat)[0] for both matrices.",
        )
    if valid_ok is not True:
        return GradeResult(
            False,
            "valid_ok should be True.",
            "Scaling A -> 2A, B -> 3B, e_AB -> 5*e_AB satisfies D([A, B]) = 5*e_AB = [2A, B] + [A, 3B].",
        )
    if broken_ok is not False:
        return GradeResult(
            False,
            "broken_ok should be False.",
            "Scaling A -> 2A, B -> 3B, e_AB -> 6*e_AB breaks the product rule (6 != 2 + 3 = 5)!",
        )
    return GradeResult(
        True,
        "Exact match! Derivations obey the additive product rule D([A, B]) = (2 + 3)*e_AB = 5*e_AB, not 2*3 = 6.",
    )


def check_m6_ex2(
    p4_vic_count: object,
    p4_der_dim: object,
    k3_vic_count: object,
    k3_der_dim: object,
) -> GradeResult:
    """Check Module 6 Exercise 2: vicinal count and dim Der(n_G) = |<=_G| + n*m on P_4 and K_3."""
    for name, val in (
        ("p4_vic_count", p4_vic_count),
        ("p4_der_dim", p4_der_dim),
        ("k3_vic_count", k3_vic_count),
        ("k3_der_dim", k3_der_dim),
    ):
        if isinstance(val, bool) or not isinstance(val, int):
            return GradeResult(
                False,
                f"{name} must be an exact integer (got {type(val).__name__}).",
                "Use len(vicinal_relations(g)) and derivation_dim(g).",
            )
    if (p4_vic_count, p4_der_dim) != (8, 20):
        return GradeResult(
            False,
            f"For P_4 got (|<=|, dim Der) = ({p4_vic_count}, {p4_der_dim}); expected (8, 20).",
            "P_4 has 4 vertices, 3 edges, 8 vicinal pairs, so dim Der = 8 + 4*3 = 20.",
        )
    if (k3_vic_count, k3_der_dim) != (9, 18):
        return GradeResult(
            False,
            f"For K_3 got (|<=|, dim Der) = ({k3_vic_count}, {k3_der_dim}); expected (9, 18).",
            "In K_3 every vertex pair satisfies w <= u (9 pairs), and 3*3 = 9, so dim Der = 9 + 9 = 18.",
        )
    return GradeResult(
        True,
        "Exact match! P_4 gives 8 + 12 = 20 and K_3 gives 9 + 9 = 18 — vicinal neighborhoods predict dim Der(n_G) exactly.",
    )


def check_m6_ex3(user_graph: object) -> GradeResult:
    """Open-ended Module 6 Exercise 3: build any 4-vertex non-threshold graph (P_4, C_4, or 2K_2)."""
    from .research import is_threshold_graph, vicinal_relations

    if not isinstance(user_graph, SimpleGraph):
        return GradeResult(
            False,
            f"Expected a SimpleGraph built with make_graph(4, edges); got {type(user_graph).__name__}.",
            "Build a 4-vertex graph with make_graph(4, [...]).",
        )
    if user_graph.n != 4:
        return GradeResult(
            False,
            f"Graph has {user_graph.n} vertices; expected n = 4.",
            "Use make_graph(4, edges).",
        )
    if is_threshold_graph(user_graph):
        return GradeResult(
            False,
            "Your graph is a threshold graph (its vicinal preorder is total!).",
            "Build one of the three forbidden 4-vertex obstructions: P_4, C_4, or 2K_2.",
        )
    return GradeResult(
        True,
        f"Exact match! Your 4-vertex graph (|E|={user_graph.num_edges}, |<=_G|={len(vicinal_relations(user_graph))}) is a forbidden non-threshold obstruction (P_4, C_4, or 2K_2)!",
    )


# ===========================================================================
# Module 7 Graders (Cohomology H^2_CE & Modular Anomalies)
# ===========================================================================


def check_m7_ex1(coboundary_is_cocycle: object, broken_is_cocycle: object) -> GradeResult:
    """Check Module 7 Exercise 1: every coboundary d^1(f) passes d^2 = 0, while a broken tweak fails."""
    if not isinstance(coboundary_is_cocycle, bool) or not isinstance(broken_is_cocycle, bool):
        return GradeResult(
            False,
            "Both arguments must be booleans (True or False).",
            "Call check_cocycle(alg, phi)[0] on ce_coboundary(...) and on the broken tweak.",
        )
    if coboundary_is_cocycle is not True:
        return GradeResult(
            False,
            "coboundary_is_cocycle should be True.",
            "Every fake relabeling d^1(f) automatically satisfies linearized Jacobi: d^2(d^1(f)) = 0!",
        )
    if broken_is_cocycle is not False:
        return GradeResult(
            False,
            "broken_is_cocycle should be False.",
            "A tweak that violates linearized Jacobi on (A, B, C) must be rejected by check_cocycle.",
        )
    return GradeResult(
        True,
        "Exact match! Fake coordinate relabelings d^1(f) always sneak past d^2 = 0 (which is why H^2_CE divides them out), while Jacobi-breaking tweaks are caught.",
    )


def check_m7_ex2(h0_p4: object, h0_p4_comp: object, h0_c4: object, h0_2k2: object) -> GradeResult:
    """Check Module 7 Exercise 2: complement duality on P_4 and graded 2-step rigidity on C_4, 2K_2."""
    vals = (h0_p4, h0_p4_comp, h0_c4, h0_2k2)
    if any(isinstance(v, bool) or not isinstance(v, int) for v in vals):
        return GradeResult(
            False,
            "All four dimensions must be exact integers.",
            "Compute h2_weight0_dim(g) for P_4, graph_complement(P_4), C_4, and 2K_2.",
        )
    if (h0_p4, h0_p4_comp) != (1, 1):
        return GradeResult(
            False,
            f"For P_4 and its complement got ({h0_p4}, {h0_p4_comp}); expected (1, 1).",
            "P_4 is self-complementary with m=3, mbar=3, |<=|=8 -> 3*3 - 16 + 8 = 1.",
        )
    if (h0_c4, h0_2k2) != (0, 0):
        return GradeResult(
            False,
            f"For C_4 and 2K_2 got ({h0_c4}, {h0_2k2}); expected (0, 0).",
            "C_4 and 2K_2 are complementary graphs and both are graded 2-step rigid (H^2_0 = 0)!",
        )
    return GradeResult(
        True,
        "Exact match! Complement duality matches P_4 (1 = 1) and pairs the sporadic rigid graphs C_4 and 2K_2 (0 = 0).",
    )


def check_m7_ex3(
    k3_generic: object,
    k3_f3: object,
    s3_generic: object,
    s3_f2: object,
) -> GradeResult:
    """Check Module 7 Exercise 3: modular anomalies in weight -2 (K_3 char 3: 6->9; S_3 char 2: 12->18)."""
    vals = (k3_generic, k3_f3, s3_generic, s3_f2)
    if any(isinstance(v, bool) or not isinstance(v, int) for v in vals):
        return GradeResult(
            False,
            "All four cohomology dimensions must be exact integers.",
            "Call h2_weight_neg2_dim(g, p) with p=10007, p=3, and p=2.",
        )
    if (k3_generic, k3_f3) != (6, 9):
        return GradeResult(
            False,
            f"For K_3 weight -2 got (generic, F_3) = ({k3_generic}, {k3_f3}); expected (6, 9).",
            "Over F_3, K_3 gains +3 triangle-form cocycles: 6 -> 9!",
        )
    if (s3_generic, s3_f2) != (12, 18):
        return GradeResult(
            False,
            f"For S_3 = K_{{1,3}} weight -2 got (generic, F_2) = ({s3_generic}, {s3_f2}); expected (12, 18).",
            "Over F_2, the star S_3 gains +6 leaf-cherry cocycles: 3*4 = 12 -> 3*6 = 18!",
        )
    return GradeResult(
        True,
        "Exact match! You caught both flagship modular anomalies: K_3 jumps 6 -> 9 at p = 3 and S_3 jumps 12 -> 18 at p = 2.",
    )


# ===========================================================================
# Module 8 Graders (SNF, Integral Lattices, Rigidity, k = 3 Hypergraphs)
# ===========================================================================


def check_m8_ex1(
    bench_invs: object,
    k3_primes: object,
    s3_primes: object,
) -> GradeResult:
    """Check Module 8 Exercise 1: SNF invariants (2, 6, 12) and exact torsion primes on K_3 and S_3."""
    if not isinstance(bench_invs, (list, tuple)) or tuple(bench_invs) != (2, 6, 12):
        return GradeResult(
            False,
            f"bench_invs = {bench_invs!r}; expected (2, 6, 12).",
            "Run snf_invariants on IntMat([[2, 4, 4], [-6, 6, 12], [10, -4, -16]]).",
        )
    if any(isinstance(x, bool) for x in bench_invs):
        return GradeResult(False, "bench_invs must contain integers, not booleans.", "Call snf_invariants(mat).")
    if not isinstance(k3_primes, (list, tuple)) or tuple(k3_primes) != (3,):
        return GradeResult(
            False,
            f"k3_primes = {k3_primes!r}; expected (3,).",
            "Run torsion_primes(ce_d2_neg2_matrix(g_k3)) — the only torsion prime of K_3 is 3!",
        )
    if not isinstance(s3_primes, (list, tuple)) or tuple(s3_primes) != (2,):
        return GradeResult(
            False,
            f"s3_primes = {s3_primes!r}; expected (2,).",
            "Run torsion_primes(ce_d2_neg2_matrix(g_s3)) — the only torsion prime of S_3 is 2!",
        )
    return GradeResult(
        True,
        "Exact match! SNF over Z exposes (2, 6, 12) on the benchmark matrix, prime 3 on K_3, and prime 2 on S_3 — explaining Module 7's jumps from first principles.",
    )


def check_m8_ex2(
    k4_f3: object,
    c5_neg2: object,
    rigid_names: object,
) -> GradeResult:
    """Check Module 8 Exercise 2: reproduce Papers 1-3 verified table facts."""
    if isinstance(k4_f3, bool) or k4_f3 != 20:
        return GradeResult(
            False,
            f"k4_f3 = {k4_f3!r}; expected 20.",
            "In Paper 3, K_4 jumps from 10 to 10 + 10 = 20 in characteristic 3.",
        )
    if isinstance(c5_neg2, bool) or c5_neg2 != 0:
        return GradeResult(
            False,
            f"c5_neg2 = {c5_neg2!r}; expected 0.",
            "C_5 is a vicinal antichain (girth 5, delta >= 2), so H^2_{-2}(n_{C_5}) = 0 over every field!",
        )
    if not isinstance(rigid_names, (list, tuple, set)):
        return GradeResult(
            False,
            "rigid_names must be a list, tuple, or set of graph names from verified_research_table().",
            "Filter rows where row['rigid_w0'] is True.",
        )
    expected_rigid = {"K_2", "P_3", "K_3", "2K_2", "C_4", "K_4"}
    if set(rigid_names) != expected_rigid:
        return GradeResult(
            False,
            f"rigid_names = {sorted(set(rigid_names))}; expected {sorted(expected_rigid)}.",
            "In verified_research_table(), K_2, P_3, K_3, 2K_2, C_4, and K_4 are graded 2-step rigid (H^2_0 = 0), while P_4, S_3, and C_5 are not.",
        )
    return GradeResult(
        True,
        "Exact match! You reproduced Paper 3's K_4 char-3 jump (20), C_5 antichain vanishing (0), and exact rigid set {K_2, P_3, K_3, 2K_2, C_4, K_4}.",
    )


def check_m8_ex3(user_h3: object) -> GradeResult:
    """Open-ended Module 8 Exercise 3: build any 4-vertex 3-uniform hypergraph with >= 2 hyperedges."""
    from .research import Hypergraph3

    if not isinstance(user_h3, Hypergraph3):
        return GradeResult(
            False,
            f"Expected a Hypergraph3 built with make_hypergraph3(4, triples); got {type(user_h3).__name__}.",
            "Call make_hypergraph3(4, [(0, 1, 2), (0, 1, 3)]).",
        )
    if user_h3.n != 4:
        return GradeResult(
            False,
            f"Hypergraph has {user_h3.n} vertices; expected n = 4 (vertices 0, 1, 2, 3).",
            "Call make_hypergraph3(4, [...]).",
        )
    if user_h3.num_hyperedges < 2:
        return GradeResult(
            False,
            f"Your hypergraph has only {user_h3.num_hyperedges} hyperedge(s); include at least 2 triangular hyperedges.",
            "For example, make_hypergraph3(4, [(0, 1, 2), (0, 1, 3)]).",
        )
    return GradeResult(
        True,
        f"Exact match! Your 4-vertex 3-uniform hypergraph has |E_3| = {user_h3.num_hyperedges}, dim = {user_h3.dim}, center = {user_h3.center_basis()}, and obeys the 3-Lie Fundamental Identity automatically!",
    )

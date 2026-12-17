"""Auto-graders for Modules 0 and 1 exercises (MESHUGAH-1.1 Art. IV mutation-tested)."""

from __future__ import annotations

from dataclasses import dataclass

from .exact_mat import IntMat, _require_int, commutator, zero_mat
from .examples import K2_X, K2_Y, K2_Z, L_x, L_y, L_z, SL2_E, SL2_F, SL2_H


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

"""Exact-integer matrix engine for Lie Algebras from Zero (Convention C-01..C-03).

Zero floating-point arithmetic is permitted anywhere in this module.
"""

from __future__ import annotations

from typing import Iterable, Sequence


def _require_int(value: object, context: str = "entry") -> int:
    """Validate that value is an exact Python int (and not bool or float)."""
    if isinstance(value, bool) or not isinstance(value, int):
        raise TypeError(
            f"Exact integer required for {context}; got {type(value).__name__} ({value!r}). "
            "Floating-point numbers and booleans are rejected by Convention C-01."
        )
    return value


class IntMat:
    """Immutable rectangular matrix with exact Python integer entries."""

    __slots__ = ("_rows", "_nrows", "_ncols")

    def __init__(self, rows: Sequence[Sequence[int]]) -> None:
        if not isinstance(rows, (list, tuple)) or len(rows) == 0:
            raise ValueError("Matrix must be a non-empty sequence of rows.")
        parsed: list[tuple[int, ...]] = []
        ncols: int | None = None
        for r_idx, row in enumerate(rows):
            if not isinstance(row, (list, tuple)) or len(row) == 0:
                raise ValueError(f"Row {r_idx} must be a non-empty sequence of integers.")
            if ncols is None:
                ncols = len(row)
            elif len(row) != ncols:
                raise ValueError(
                    f"Ragged matrix: row 0 has {ncols} entries, row {r_idx} has {len(row)}."
                )
            parsed.append(
                tuple(_require_int(v, context=f"entry ({r_idx}, {c_idx})") for c_idx, v in enumerate(row))
            )
        self._rows: tuple[tuple[int, ...], ...] = tuple(parsed)
        self._nrows = len(parsed)
        self._ncols = ncols if ncols is not None else 0

    @property
    def shape(self) -> tuple[int, int]:
        return (self._nrows, self._ncols)

    @property
    def rows(self) -> tuple[tuple[int, ...], ...]:
        return self._rows

    def __getitem__(self, idx: tuple[int, int]) -> int:
        r, c = idx
        return self._rows[r][c]

    def __eq__(self, other: object) -> bool:
        if not isinstance(other, IntMat):
            return NotImplemented
        return self._rows == other._rows

    def __hash__(self) -> int:
        return hash(self._rows)

    def __neg__(self) -> IntMat:
        return IntMat([[-v for v in row] for row in self._rows])

    def __add__(self, other: IntMat) -> IntMat:
        if not isinstance(other, IntMat):
            return NotImplemented
        if self.shape != other.shape:
            raise ValueError(f"Shape mismatch for addition: {self.shape} vs {other.shape}.")
        return IntMat(
            [
                [self._rows[r][c] + other._rows[r][c] for c in range(self._ncols)]
                for r in range(self._nrows)
            ]
        )

    def __sub__(self, other: IntMat) -> IntMat:
        if not isinstance(other, IntMat):
            return NotImplemented
        if self.shape != other.shape:
            raise ValueError(f"Shape mismatch for subtraction: {self.shape} vs {other.shape}.")
        return IntMat(
            [
                [self._rows[r][c] - other._rows[r][c] for c in range(self._ncols)]
                for r in range(self._nrows)
            ]
        )

    def __mul__(self, scalar: int) -> IntMat:
        k = _require_int(scalar, context="scalar multiplier")
        return IntMat([[k * v for v in row] for row in self._rows])

    def __rmul__(self, scalar: int) -> IntMat:
        return self.__mul__(scalar)

    def __matmul__(self, other: IntMat) -> IntMat:
        if not isinstance(other, IntMat):
            return NotImplemented
        if self._ncols != other._nrows:
            raise ValueError(
                f"Shape mismatch for matrix multiplication: {self.shape} @ {other.shape}."
            )
        out = [
            [
                sum(self._rows[r][k] * other._rows[k][c] for k in range(self._ncols))
                for c in range(other._ncols)
            ]
            for r in range(self._nrows)
        ]
        return IntMat(out)

    def is_zero(self) -> bool:
        return all(v == 0 for row in self._rows for v in row)

    def is_square(self) -> bool:
        return self._nrows == self._ncols

    def is_strictly_upper_triangular(self) -> bool:
        if not self.is_square():
            return False
        for r in range(self._nrows):
            for c in range(r + 1):
                if self._rows[r][c] != 0:
                    return False
        return True

    def trace(self) -> int:
        if not self.is_square():
            raise ValueError(f"Trace requires a square matrix; got shape {self.shape}.")
        return sum(self._rows[i][i] for i in range(self._nrows))

    def transpose(self) -> IntMat:
        return IntMat(
            [[self._rows[r][c] for r in range(self._nrows)] for c in range(self._ncols)]
        )

    def mod(self, p: int) -> IntMat:
        modulus = _require_int(p, context="modulus")
        if modulus <= 1:
            raise ValueError(f"Modulus must be an integer >= 2; got {modulus}.")
        return IntMat([[v % modulus for v in row] for row in self._rows])

    def to_lists(self) -> list[list[int]]:
        return [list(row) for row in self._rows]

    def __repr__(self) -> str:
        return f"IntMat({self.to_lists()!r})"

    def __str__(self) -> str:
        widths = [
            max(len(str(self._rows[r][c])) for r in range(self._nrows))
            for c in range(self._ncols)
        ]
        lines = []
        for row in self._rows:
            cells = "  ".join(str(v).rjust(widths[c]) for c, v in enumerate(row))
            lines.append(f"[ {cells} ]")
        return "\n".join(lines)

    def _repr_html_(self) -> str:
        from .visuals import show_matrix

        return show_matrix(self)._repr_html_()


def zero_mat(nrows: int, ncols: int | None = None) -> IntMat:
    """Construct an exact nrows x ncols zero matrix (square if ncols is omitted)."""
    r = _require_int(nrows, context="nrows")
    c = r if ncols is None else _require_int(ncols, context="ncols")
    if r <= 0 or c <= 0:
        raise ValueError(f"Matrix dimensions must be positive; got ({r}, {c}).")
    return IntMat([[0] * c for _ in range(r)])


def identity_mat(n: int) -> IntMat:
    """Construct the exact n x n identity matrix."""
    size = _require_int(n, context="size")
    if size <= 0:
        raise ValueError(f"Identity matrix size must be positive; got {size}.")
    return IntMat([[1 if r == c else 0 for c in range(size)] for r in range(size)])


def is_zero(mat: IntMat) -> bool:
    """Return True iff mat is an IntMat whose entries are all 0."""
    if not isinstance(mat, IntMat):
        raise TypeError(f"Expected IntMat; got {type(mat).__name__}.")
    return mat.is_zero()


def commutator(a: IntMat, b: IntMat) -> IntMat:
    """Compute the exact matrix commutator [A, B] = A @ B - B @ A (Convention C-03)."""
    if not isinstance(a, IntMat) or not isinstance(b, IntMat):
        raise TypeError("commutator(A, B) requires two IntMat arguments.")
    if not (a.is_square() and b.is_square() and a.shape == b.shape):
        raise ValueError(
            f"commutator(A, B) requires square matrices of identical size; got {a.shape} and {b.shape}."
        )
    return (a @ b) - (b @ a)


def apply_move(mat: IntMat, state: Iterable[int]) -> tuple[int, ...]:
    """Apply an n x n IntMat to an integer state tuple (Convention C-02: left action)."""
    if not isinstance(mat, IntMat):
        raise TypeError(f"Expected IntMat; got {type(mat).__name__}.")
    if isinstance(state, (str, bytes)):
        raise TypeError("State must be a tuple or list of integers.")
    coords = tuple(_require_int(x, context="state coordinate") for x in state)
    nrows, ncols = mat.shape
    if len(coords) != ncols:
        raise ValueError(
            f"State length {len(coords)} does not match matrix column count {ncols}."
        )
    return tuple(
        sum(mat[r, c] * coords[c] for c in range(ncols))
        for r in range(nrows)
    )


def to_fmpz_mat(mat: IntMat):
    """Convert an IntMat to a python-flint fmpz_mat (optional dependency)."""
    import flint  # type: ignore[import-not-found]

    return flint.fmpz_mat(mat.to_lists())


def flint_smoke_test() -> dict[str, object]:
    """Run the Day-0 python-flint exact-arithmetic smoke test (SNF over Z and rank over F_p)."""
    import flint  # type: ignore[import-not-found]

    # Sample integer matrix with SNF diag(2, 6, 12) (gcd=2, gcd of 2x2 minors=12, |det|=144).
    # Over F_2 rank is 0; over F_3 rank is 1; over F_5 rank is 3.
    m = flint.fmpz_mat([[2, 4, 4], [-6, 6, 12], [10, -4, -16]])
    snf = m.snf()
    snf_diag = [int(snf[i, i]) for i in range(3)]

    r_f2 = flint.nmod_mat([[v % 2 for v in row] for row in m.tolist()], 2).rank()
    r_f3 = flint.nmod_mat([[v % 3 for v in row] for row in m.tolist()], 3).rank()
    r_f5 = flint.nmod_mat([[v % 5 for v in row] for row in m.tolist()], 5).rank()

    return {
        "flint_version": getattr(flint, "__version__", "unknown"),
        "snf_diagonal": snf_diag,
        "rank_F2": int(r_f2),
        "rank_F3": int(r_f3),
        "rank_F5": int(r_f5),
    }

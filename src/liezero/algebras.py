"""Exact-integer finite-dimensional bracket algebras for Modules 2 and 3.

Supports exact computations over Z and over finite fields F_p (exact mod-p
arithmetic, zero floats): strict alternation, skew-symmetry, Jacobi identity,
subalgebra/ideal leak detection, and center computation.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Mapping, Sequence

from .exact_mat import IntMat, _require_int, commutator


@dataclass(frozen=True)
class BasisAlgebra:
    """Exact bracket table on named basis elements over Z or F_p (modulus=None for Z)."""

    name: str
    basis: tuple[str, ...]
    # brackets[(i, j)] = tuple of exact integer coefficients in `basis`
    brackets: dict[tuple[int, int], tuple[int, ...]]
    modulus: int | None = None

    @property
    def dim(self) -> int:
        return len(self.basis)

    def _norm(self, x: int) -> int:
        val = _require_int(x, context="algebra coefficient")
        if self.modulus is not None:
            return val % self.modulus
        return val

    def zero_vec(self) -> tuple[int, ...]:
        return (0,) * self.dim

    def basis_vec(self, name: str) -> tuple[int, ...]:
        idx = self.basis.index(name)
        return tuple(1 if i == idx else 0 for i in range(self.dim))

    def add(self, u: Sequence[int], v: Sequence[int]) -> tuple[int, ...]:
        return tuple(self._norm(a + b) for a, b in zip(u, v))

    def neg(self, u: Sequence[int]) -> tuple[int, ...]:
        return tuple(self._norm(-a) for a in u)

    def bracket(self, u: Sequence[int], v: Sequence[int]) -> tuple[int, ...]:
        if len(u) != self.dim or len(v) != self.dim:
            raise ValueError(f"Expected vectors of length {self.dim}.")
        acc = [0] * self.dim
        for i, ui in enumerate(u):
            if ui == 0:
                continue
            for j, vj in enumerate(v):
                if vj == 0:
                    continue
                coeff = ui * vj
                b_ij = self.brackets.get((i, j))
                if b_ij is None:
                    continue
                for k, bk in enumerate(b_ij):
                    acc[k] += coeff * bk
        return tuple(self._norm(x) for x in acc)

    def mod(self, p: int) -> BasisAlgebra:
        m = _require_int(p, context="modulus")
        if m <= 1:
            raise ValueError(f"Modulus must be >= 2; got {m}.")
        new_brackets = {
            pair: tuple(v % m for v in vec)
            for pair, vec in self.brackets.items()
        }
        return BasisAlgebra(
            name=f"{self.name} (mod {m})",
            basis=self.basis,
            brackets=new_brackets,
            modulus=m,
        )

    def format_vec(self, v: Sequence[int]) -> str:
        terms = []
        for coeff, name in zip(v, self.basis):
            c = self._norm(coeff)
            if c == 0:
                continue
            if c == 1:
                terms.append(name)
            elif c == -1 and self.modulus is None:
                terms.append(f"-{name}")
            else:
                terms.append(f"{c}*{name}")
        return " + ".join(terms).replace("+ -", "- ") if terms else "0"


def _build_from_skew_pairs(
    name: str,
    basis: Sequence[str],
    pairs: Mapping[tuple[str, str], Mapping[str, int]],
    modulus: int | None = None,
) -> BasisAlgebra:
    b_tuple = tuple(basis)
    idx = {b: i for i, b in enumerate(b_tuple)}
    dim = len(b_tuple)
    table: dict[tuple[int, int], tuple[int, ...]] = {}
    for (a, b), rhs in pairs.items():
        ia, ib = idx[a], idx[b]
        vec = [0] * dim
        for target, coeff in rhs.items():
            vec[idx[target]] += _require_int(coeff, context="structure constant")
        if modulus is not None:
            vec = [v % modulus for v in vec]
        table[(ia, ib)] = tuple(vec)
        if ia != ib:
            neg_vec = [(-v) % modulus if modulus is not None else -v for v in vec]
            table[(ib, ia)] = tuple(neg_vec)
    return BasisAlgebra(name=name, basis=b_tuple, brackets=table, modulus=modulus)


# Canonical exact algebras matching Conventions C-07, C-09, C-10
ALG_K2 = _build_from_skew_pairs(
    "K_2 (Heisenberg)",
    ("A", "B", "e_AB"),
    {("A", "B"): {"e_AB": 1}},
)

# Path graph P_3: A --- B --- C (alphabetical order A < B < C, Convention C-07)
ALG_P3 = _build_from_skew_pairs(
    "P_3 (path A-B-C)",
    ("A", "B", "C", "e_AB", "e_BC"),
    {
        ("A", "B"): {"e_AB": 1},
        ("B", "C"): {"e_BC": 1},
    },
)

ALG_SL2 = _build_from_skew_pairs(
    "sl_2",
    ("H", "E", "F"),
    {
        ("H", "E"): {"E": 2},
        ("H", "F"): {"F": -2},
        ("E", "F"): {"H": 1},
    },
)

ALG_SL2_F2 = ALG_SL2.mod(2)
ALG_K2_F2 = ALG_K2.mod(2)

# Deliberate counterexample over F_2: satisfies skew-symmetry [x,y] = -[y,x]
# because 1 == -1 (mod 2), yet FAILS strict alternation because [x, x] = x != 0!
ALG_F2_TRAP = BasisAlgebra(
    name="F_2 skew-symmetry trap",
    basis=("x",),
    brackets={(0, 0): (1,)},
    modulus=2,
)


def jacobi_sum_mat(a: IntMat, b: IntMat, c: IntMat) -> IntMat:
    """Compute [A, [B, C]] + [B, [C, A]] + [C, [A, B]] for exact IntMat triples."""
    return (
        commutator(a, commutator(b, c))
        + commutator(b, commutator(c, a))
        + commutator(c, commutator(a, b))
    )


def check_strict_alternation(alg: BasisAlgebra) -> bool:
    """Verify [b_i, b_i] = 0 for every basis element and [b_i, b_j] + [b_j, b_i] = 0."""
    z = alg.zero_vec()
    for i in range(alg.dim):
        ei = tuple(1 if k == i else 0 for k in range(alg.dim))
        if alg.bracket(ei, ei) != z:
            return False
        for j in range(i + 1, alg.dim):
            ej = tuple(1 if k == j else 0 for k in range(alg.dim))
            if alg.add(alg.bracket(ei, ej), alg.bracket(ej, ei)) != z:
                return False
    return True


def check_skew_symmetry(alg: BasisAlgebra) -> bool:
    """Verify [b_i, b_j] + [b_j, b_i] = 0 (note: over F_2 this does NOT imply [x, x] = 0!)."""
    z = alg.zero_vec()
    for i in range(alg.dim):
        ei = tuple(1 if k == i else 0 for k in range(alg.dim))
        for j in range(alg.dim):
            ej = tuple(1 if k == j else 0 for k in range(alg.dim))
            if alg.add(alg.bracket(ei, ej), alg.bracket(ej, ei)) != z:
                return False
    return True


def check_jacobi(alg: BasisAlgebra) -> tuple[bool, tuple[str, str, str] | None]:
    """Exhaustively verify Jacobi identity on all dim^3 basis triples."""
    z = alg.zero_vec()
    basis_vecs = [tuple(1 if k == i else 0 for k in range(alg.dim)) for i in range(alg.dim)]
    for i in range(alg.dim):
        for j in range(alg.dim):
            for k in range(alg.dim):
                x, y, w = basis_vecs[i], basis_vecs[j], basis_vecs[k]
                t1 = alg.bracket(x, alg.bracket(y, w))
                t2 = alg.bracket(y, alg.bracket(w, x))
                t3 = alg.bracket(w, alg.bracket(x, y))
                total = alg.add(alg.add(t1, t2), t3)
                if total != z:
                    return (False, (alg.basis[i], alg.basis[j], alg.basis[k]))
    return (True, None)


def is_lie_algebra(alg: BasisAlgebra) -> bool:
    """Return True iff alg satisfies strict alternation and the Jacobi identity."""
    ok_alt = check_strict_alternation(alg)
    ok_jac, _ = check_jacobi(alg)
    return ok_alt and ok_jac


def center_basis(alg: BasisAlgebra) -> tuple[str, ...]:
    """Return all basis elements b_i that commute with every basis element b_j."""
    z = alg.zero_vec()
    basis_vecs = [tuple(1 if k == i else 0 for k in range(alg.dim)) for i in range(alg.dim)]
    central: list[str] = []
    for i, name in enumerate(alg.basis):
        if all(alg.bracket(basis_vecs[i], basis_vecs[j]) == z for j in range(alg.dim)):
            central.append(name)
    return tuple(central)


def check_subalgebra_subset(
    alg: BasisAlgebra, subset: Sequence[str]
) -> tuple[bool, str | None]:
    """Check whether span(subset) is closed under [s_1, s_2]. Returns (ok, leak_witness)."""
    chosen = set(subset)
    for name in chosen:
        if name not in alg.basis:
            raise ValueError(f"Unknown basis element {name!r} for {alg.name}.")
    chosen_idx = {alg.basis.index(name) for name in chosen}
    basis_vecs = [tuple(1 if k == i else 0 for k in range(alg.dim)) for i in range(alg.dim)]
    for i in sorted(chosen_idx):
        for j in sorted(chosen_idx):
            res = alg.bracket(basis_vecs[i], basis_vecs[j])
            for k, coeff in enumerate(res):
                if coeff != 0 and k not in chosen_idx:
                    return (
                        False,
                        f"[{alg.basis[i]}, {alg.basis[j]}] = {alg.format_vec(res)} leaks outside {sorted(chosen)}",
                    )
    return (True, None)


def check_ideal_subset(
    alg: BasisAlgebra, subset: Sequence[str]
) -> tuple[bool, str | None]:
    """Check whether span(subset) is an ideal: [x, y] stays in subset for ALL x in alg, y in subset."""
    chosen = set(subset)
    for name in chosen:
        if name not in alg.basis:
            raise ValueError(f"Unknown basis element {name!r} for {alg.name}.")
    chosen_idx = {alg.basis.index(name) for name in chosen}
    basis_vecs = [tuple(1 if k == i else 0 for k in range(alg.dim)) for i in range(alg.dim)]
    for i in range(alg.dim):
        for j in sorted(chosen_idx):
            res = alg.bracket(basis_vecs[i], basis_vecs[j])
            for k, coeff in enumerate(res):
                if coeff != 0 and k not in chosen_idx:
                    return (
                        False,
                        f"[{alg.basis[i]}, {alg.basis[j]}] = {alg.format_vec(res)} escapes outside {sorted(chosen)}",
                    )
    return (True, None)

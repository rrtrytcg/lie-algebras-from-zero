# Module 2: What a Lie algebra is

> **Opening question:** Which properties of the commutator must any "infinitesimal symmetry" structure keep?
> **Single idea to land:** Bilinearity, **strict alternation** (`[x, x] = 0`, which catches a subtle trap in mod-2 arithmetic), and the **Jacobi identity** are the minimal consistency rules of any bracket.
> **Prerequisites:** Modules 0–1.

---

## 1. The Failure: Arbitrary Bracket Tables Break Consistency

So far we built three concrete worlds from matrices: 3D rotational nudges (`L_x, L_y, L_z`), the two-dot graph $K_2$ (`K2_X, K2_Y, K2_Z`), and $\mathfrak{sl}_2$ (`SL2_H, SL2_E, SL2_F`).

What if you want to invent a bracket table directly **without** guessing matrices first — say, from a graph picture? If you write down arbitrary bracket rules, two hidden failures strike immediately:

1. **The mod-2 sign trap:** Suppose you work in clock arithmetic [mod 2](../../docs/glossary.md#mod-2) ($\mathbb{F}_2$, where only `0` and `1` exist and `1 + 1 = 0`, so `+1 = -1`). If your only sign rule is `[x, y] = -[y, x]`, then setting `[x, x] = x` **passes** `[x, x] = -[x, x]` because `1 = -1 (mod 2)`! Yet an element having a nonzero bracket with *itself* makes no sense for a commutator (`A A - A A = 0` always!).
2. **Three-move contradiction:** If you flip one sign in a multiplication table, combining three moves can violate the cyclic cancellation that every matrix commutator automatically obeys.

We need the exact three rules that filter out broken bracket tables — without forcing you to find matrices first.

---

## 2. The Three Rules of a Lie Algebra

A [Lie algebra](../../docs/glossary.md#lie-algebra) is a collection of vectors (over $\mathbb{Z}$ or over a field such as $\mathbb{F}_2$) equipped with a bracket `[x, y]` obeying three rules:

1. **[Bilinearity](../../docs/glossary.md#bilinearity):** You can pull out whole-number scalars and split sums in either slot:
   $$[a x + b y, z] = a [x, z] + b [y, z], \qquad [x, a y + b z] = a [x, y] + b [x, z].$$
2. **[Strict alternation](../../docs/glossary.md#strict-alternation):** Every element has zero bracket with itself:
   $$[x, x] = 0.$$
   Notice that applying strict alternation to $[x + y, x + y] = 0$ immediately forces $[x, y] = -[y, x]$ in every number system — **and** over $\mathbb{F}_2$ it still blocks the fake bracket `[x, x] = x`!
3. **[Jacobi identity](../../docs/glossary.md#jacobi-identity):** For every triple `x, y, z`, the three nested cyclic leftovers balance to exact zero:
   $$[x, [y, z]] + [y, [z, x]] + [z, [x, y]] = 0.$$

### Check the $\mathbb{F}_2$ trap in code
In Python, `ALG_F2_TRAP` is a 1-dimensional table over $\mathbb{F}_2$ with `[x, x] = x`. Test `check_skew_symmetry(ALG_F2_TRAP)` against `check_strict_alternation(ALG_F2_TRAP)` and verify with `check_m2_ex1`:

```python
from liezero import (
    ALG_F2_TRAP,
    check_skew_symmetry,
    check_strict_alternation,
    check_m2_ex1,
)

skew_ok = check_skew_symmetry(ALG_F2_TRAP)
strict_ok = check_strict_alternation(ALG_F2_TRAP)
print("Skew-symmetry fooled?", skew_ok)
print("Strict alternation passes?", strict_ok)
print(check_m2_ex1(skew_ok, strict_ok))
```

---

## 3. Verifying Jacobi for $K_2$ and $\mathfrak{sl}_2$ Over $\mathbb{Z}$ and $\mathbb{F}_2$

The helper `jacobi_sum_mat(A, B, C)` computes `[A, [B, C]] + [B, [C, A]] + [C, [A, B]]` directly on exact integer matrices, and `is_lie_algebra(alg)` / `check_jacobi(alg)` exhaustively check all basis triples of `ALG_K2`, `ALG_K2_F2`, `ALG_SL2`, and `ALG_SL2_F2`.

```python
from liezero import (
    K2_X, K2_Y, K2_Z, SL2_H, SL2_E, SL2_F,
    ALG_K2, ALG_K2_F2, ALG_SL2, ALG_SL2_F2,
    jacobi_sum_mat, check_jacobi, is_lie_algebra, check_m2_ex2,
)

j_k2 = jacobi_sum_mat(K2_X, K2_Y, K2_Z)
j_sl2 = jacobi_sum_mat(SL2_H, SL2_E, SL2_F)
print(check_m2_ex2(j_k2, j_sl2))
print("All four valid Lie algebras?", all(is_lie_algebra(a) for a in (ALG_K2, ALG_K2_F2, ALG_SL2, ALG_SL2_F2)))
```

Now watch what happens to $\mathfrak{sl}_2$ when we switch from whole numbers $\mathbb{Z}$ to $\mathbb{F}_2$ (`mod 2`):
- `[H, E] = 2E ≡ 0 (mod 2)`
- `[H, F] = -2F ≡ 0 (mod 2)`
- `[E, F] = H (mod 2)`

Over $\mathbb{F}_2$, $\mathfrak{sl}_2$ stops cycling forever and **collapses into a Heisenberg-style table** where `H` commutes with both `E` and `F`! That is why this course tracks exact arithmetic over $\mathbb{Z}$ and $\mathbb{F}_p$ from Day 1.

```python
from liezero import SL2_H, SL2_E, SL2_F, commutator, check_m2_ex3

he2 = commutator(SL2_H, SL2_E).mod(2)
hf2 = commutator(SL2_H, SL2_F).mod(2)
ef2 = commutator(SL2_E, SL2_F).mod(2)
print(check_m2_ex3(he2, hf2, ef2))
```

---

## 4. Motivation "Why" Check (Required Before Moving On)

Answer both questions in your own plain words:

1. **What broke or went missing without strict alternation and the Jacobi balance rule?**
2. **What job do the three Lie algebra axioms do when we turn them on?**

---

## 5. Guided Reading & What This Unlocked

- **Textbook anchor:** Karin Erdmann and Mark J. Wildon, *Introduction to Lie Algebras* (Springer, SUMS), **Chapter 1** (definition of a Lie algebra and examples). Exact section/theorem numbers logged under `Could Not Verify` until inspected from the primary text.
- **What this unlocked:** You can now define an algebra straight from its bracket table — no matrix guessing required — and verify its consistency over $\mathbb{Z}$ and $\mathbb{F}_2$. In **Module 3**, we ask which pieces of a Lie algebra are invisible to the bracket and which pieces can be safely collapsed to zero.

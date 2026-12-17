# Module 0: Why symmetry?

> **Opening question:** What is left over when you compose two rotations in different orders?
> **Single idea to land:** Order matters; the bracket is the exact leftover, so the rules of symmetry are about consistency, not decoration.
> **Prerequisites:** None. You only need a physical book (or phone) and whole numbers.

---

## 1. The Failure: Order Breaks What Arithmetic Promised

In ordinary arithmetic, order never matters: $3 + 5 = 5 + 3$ and $3 \times 5 = 5 \times 3$. You can swap the order of two steps and get the exact same answer every time.

Now pick up a closed book and lay it flat on the table in front of you, front cover facing **up**, spine on the **left**.
We will track three axes anchored to the table:
- **$x$-axis:** pointing to the **right** (from spine toward the open edge), recorded as `(1, 0, 0)`.
- **$y$-axis:** pointing **away** from you (toward the top of the book), recorded as `(0, 1, 0)`.
- **$z$-axis:** pointing **straight up** out of the cover, recorded as `(0, 0, 1)`.

A [symmetry](../../docs/glossary.md#symmetry) of the book's shape is a rigid turn that keeps the book intact without bending or tearing it. Let us name two $90^\circ$ right-hand turns (point your right thumb along the positive axis; your fingers curl in the turn direction):
- **$R_x$:** rotate $90^\circ$ around the $x$-axis (tilting the top of the book down and lifting the front cover toward you).
- **$R_y$:** rotate $90^\circ$ around the $y$-axis (rolling the right edge down and lifting the left spine up).

### Predict first
Start with the book flat, cover up, spine on the left.
1. Do **$R_x$ first, then $R_y$**. Where is the front cover facing now?
2. Reset the book to flat, cover up. Now reverse the order: do **$R_y$ first, then $R_x$**.

**Prediction check:** Do the two sequences end in the same orientation?

Try it physically right now!
- After **$R_x$ then $R_y$**, the arrow originally pointing right `(1, 0, 0)` first stays at `(1, 0, 0)` under $R_x$, and then rolls down to `(0, 0, -1)` under $R_y$.
- After **$R_y$ then $R_x$**, the arrow `(1, 0, 0)` first rolls down to `(0, 0, -1)` under $R_y$, and then swings away from you to `(0, 1, 0)` under $R_x$.

**They do not match!** Performing two moves one after another is called [composition](../../docs/glossary.md#composition). When two moves give the same result in either order, we say they [commute](../../docs/glossary.md#commute). Here, $R_x$ and $R_y$ **fail to commute**:

$$(R_y \text{ after } R_x)\text{ on }(1, 0, 0) = (0, 0, -1) \neq (0, 1, 0) = (R_x \text{ after } R_y)\text{ on }(1, 0, 0).$$

Notice what broke: you cannot summarize a pair of 3D turns by just listing which turns happened. You have to record the **difference between the two orders**.

---

## 2. Exact Computation: No Trigonometry, No Decimals

Why did we choose $90^\circ$ turns instead of $37^\circ$ turns? Because $90^\circ$ turns only ever swap and negate coordinates — every single number stays in $\{-1, 0, 1\}$.

Throughout this course we use [exact integer arithmetic](../../docs/glossary.md#exact-integer-arithmetic): whole numbers only, zero decimal approximations. Why? Because when we check whether a leftover is zero, we want an exact `0`, never `0.0000000000000001`.

In Python, we load the three $90^\circ$ turns `R_x`, `R_y`, `R_z` and the helper `apply_move(move, point)`, which applies a move to a 3-number direction `(x, y, z)`:

```python
from liezero import R_x, R_y, apply_move, check_m0_ex1

after_x_then_y = apply_move(R_y, apply_move(R_x, (1, 0, 0)))
after_y_then_x = apply_move(R_x, apply_move(R_y, (1, 0, 0)))
print("R_x then R_y:", after_x_then_y)
print("R_y then R_x:", after_y_then_x)
print(check_m0_ex1(after_x_then_y, after_y_then_x))
```

Notice the reading order: `apply_move(R_y, apply_move(R_x, start))` does `R_x` **first** (inner), then `R_y` **second** (outer).

---

## 3. From Big Flips to Tiny Nudges: The Leftover Bracket

Comparing two $90^\circ$ book flips told us *that* order matters, but subtracting two big flips does not give another rotation. Something remarkable happens when we look at **tiny rotational nudges** around the $x$-, $y$-, and $z$-axes instead.

We represent those three elementary rotational nudges by three $3 \times 3$ grids of exact integers — `L_x`, `L_y`, and `L_z` — whose entries are again only `-1`, `0`, and `1`:

$$L_x = \begin{pmatrix} 0 & 0 & 0 \\ 0 & 0 & -1 \\ 0 & 1 & 0 \end{pmatrix}, \qquad
L_y = \begin{pmatrix} 0 & 0 & 1 \\ 0 & 0 & 0 \\ -1 & 0 & 0 \end{pmatrix}, \qquad
L_z = \begin{pmatrix} 0 & -1 & 0 \\ 1 & 0 & 0 \\ 0 & 0 & 0 \end{pmatrix}.$$

(Do not worry yet about how multiplication of $3 \times 3$ grids works by hand — we will open that box completely in Module 1. For now, treat `L_x`, `L_y`, `L_z` as exact algebraic encodings of tiny nudges around the $x$-, $y$-, and $z$-axes.)

To measure the exact leftover when two nudges $A$ and $B$ are composed in opposite orders, we introduce the [bracket](../../docs/glossary.md#bracket):

$$[A, B] = A B - B A.$$

In Python, the helper `commutator(A, B)` computes this exact bracket `[A, B]`, and `check_m0_ex2` verifies your calculation.

### Predict before running
If you nudge slightly around the $x$-axis and then the $y$-axis, versus $y$-axis then $x$-axis, your book picks up a tiny twist around the **third** axis ($z$). Predict what `[L_x, L_y]`, `[L_y, L_z]`, and `[L_z, L_x]` will equal, then compute them:

```python
from liezero import L_x, L_y, L_z, commutator, check_m0_ex2

b_xy = commutator(L_x, L_y)
b_yz = commutator(L_y, L_z)
b_zx = commutator(L_z, L_x)
print("[L_x, L_y] == L_z:", b_xy == L_z)
print("[L_y, L_z] == L_x:", b_yz == L_x)
print("[L_z, L_x] == L_y:", b_zx == L_y)
print(check_m0_ex2(b_xy, b_yz, b_zx))
```

Look at what happened: the leftover of two rotational nudges is not random junk — it is **another rotational nudge**! Specifically:

$$[L_x, L_y] = L_z, \qquad [L_y, L_z] = L_x, \qquad [L_z, L_x] = L_y.$$

Now test what happens when you **swap the order** inside the bracket: compute `[L_y, L_x]` and add it to `[L_x, L_y]`. Check with `check_m0_ex3`:

```python
from liezero import L_x, L_y, commutator, check_m0_ex3

b_yx = commutator(L_y, L_x)
total = commutator(L_x, L_y) + b_yx
print(check_m0_ex3(b_yx, total))
```

Swapping the order simply flips the sign of the leftover:

$$[L_y, L_x] = -L_z, \qquad [L_x, L_y] + [L_y, L_x] = 0.$$

That is not an arbitrary rule someone invented for a textbook — it is a direct consequence of comparing "order 1 minus order 2" against "order 2 minus order 1."

---

## 4. Motivation "Why" Check (Required Before Moving On)

Close the code above and answer both questions in your own plain words (no formulas needed):

1. **What broke or went missing without this tool?**
2. **What job does the bracket do when we turn it on?**

*(Self-check: You should be able to explain why listing two 3D rotations is not enough because reversing their order changes the final state, and why the bracket captures that exact leftover difference as a new move.)*

---

## 5. Guided Reading & What This Unlocked

- **Textbook anchor:** Karin Erdmann and Mark J. Wildon, *Introduction to Lie Algebras* (Springer, SUMS), **Introduction** (provisional chapter anchor; exact page/section numbers logged as `Could Not Verify` until verified against the printed text). Optional geometric companion: Brian C. Hall, *Lie Groups, Lie Algebras, and Representations* (rotations motivation; exact section `Could Not Verify`).
- **What this unlocked:** You just saw that order-sensitivity produces a clean, exact leftover `[A, B]`. In **Module 1**, we open the box behind those number grids, compute `A B - B A` by hand and in code, and meet the single running example that drives the rest of the course: a two-dot picture called $K_2$.

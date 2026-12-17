# Module 1: Matrices as actions, commutators, and your first graph

> **Opening question:** What is a matrix *doing*, and how do we measure failure to commute?
> **Single idea to land:** $A B - B A$ measures failure to commute; $3 \times 3$ strictly upper-triangular integer matrices build our running graph example ($K_2$ = Heisenberg), while $\mathfrak{sl}_2$ shows an opposite world where brackets never die out.
> **Prerequisites:** Module 0. No prior linear algebra required — vectors and matrices are introduced right here.

---

## 1. The Failure: Checking One Point at a Time Is Too Slow

In Module 0, we tested whether two moves [commute](../../docs/glossary.md#commute) by feeding them one direction `(1, 0, 0)` and watching where it landed. What if two moves happen to agree on `(1, 0, 0)` but disagree on `(0, 1, 0)`? Checking individual states one by one misses hidden disagreements and never tells us the combined rule cleanly.

We need a way to package a state as a list of numbers, package an action as a grid of numbers, and compare two orders of actions **all at once**.

### Why a vector and a matrix exist (one-screen primer)
- A [vector](../../docs/glossary.md#vector) is an ordered list of whole numbers representing a state, written vertically as a column:
  $$v = \begin{pmatrix} a \\ b \\ c \end{pmatrix}.$$
- A [matrix](../../docs/glossary.md#matrix) is a rectangular grid of numbers that turns an input vector into an output vector: each row of the grid tells you how to build one entry of the output.
- [Matrix multiplication](../../docs/glossary.md#matrix-multiplication) $A B$ builds the single grid that has the exact same effect as doing $B$ first and then $A$:
  $$(A B) v = A(B v).$$

Now we can measure whether two square grids $A$ and $B$ fail to commute on *every* vector at once using their [commutator](../../docs/glossary.md#commutator):

$$[A, B] = A B - B A.$$

If $[A, B] = 0$ (the all-zero grid), then $A B = B A$, so $A$ and $B$ commute on every state. If $[A, B] \neq 0$, the nonzero entries show you the exact leftover difference.

---

## 2. Your First Graph: The Two-Dot Picture $K_2$ (Heisenberg)

Draw two dots labeled $A$ and $B$ connected by a single line:

```text
  A -------- B     (the graph K_2)
```

A picture of dots (vertices) and connecting lines (edges) is a [graph](../../docs/glossary.md#graph). Here we have the simplest graph with an edge, called $K_2$, with alphabetical order $A < B$.

Can we encode this two-dot picture as exact integer matrices? Look at three $3 \times 3$ grids whose entries on and below the diagonal are all $0$ — we call such grids [strictly upper-triangular](../../docs/glossary.md#strictly-upper-triangular):

$$X = \begin{pmatrix} 0 & 1 & 0 \\ 0 & 0 & 0 \\ 0 & 0 & 0 \end{pmatrix}, \qquad
Y = \begin{pmatrix} 0 & 0 & 0 \\ 0 & 0 & 1 \\ 0 & 0 & 0 \end{pmatrix}, \qquad
Z = \begin{pmatrix} 0 & 0 & 1 \\ 0 & 0 & 0 \\ 0 & 0 & 0 \end{pmatrix}.$$

Look at what each matrix **does** to a state vector $(a, b, c)^\top$:
- $Y$ copies slot 3 into slot 2 and clears everything else: $Y(a, b, c)^\top = (0, c, 0)^\top$.
- $X$ copies slot 2 into slot 1 and clears everything else: $X(a, b, c)^\top = (b, 0, 0)^\top$.
- $Z$ jumps straight from slot 3 into slot 1: $Z(a, b, c)^\top = (c, 0, 0)^\top$.

### Predict first (by hand!)
Watch the relay race on $(a, b, c)^\top$:
1. Do $Y$ first, then $X$ (that is $X Y$): slot 3 jumps to slot 2, then slot 2 jumps to slot 1. You land on $(c, 0, 0)^\top$, which is $Z$!
2. Do $X$ first, then $Y$ (that is $Y X$): $X$ wipes out slot 3, so $Y$ has nothing left to move. You get the all-zero output!

Therefore, by hand:

$$X Y = Z, \qquad Y X = 0, \qquad [X, Y] = X Y - Y X = Z.$$

Notice the graph dictionary ($A < B$):
- Dot $A \longleftrightarrow X$
- Dot $B \longleftrightarrow Y$
- Connecting edge $A B \longleftrightarrow Z = [X, Y]$

Now predict what happens when you take a **second** commutator with the leftover $Z$: what are $[X, Z]$ and $[Y, Z]$?
Because $Z$ already pushed everything all the way to slot 1, any further step forward falls off the top of the vector! Both products vanish:

$$[X, Z] = 0, \qquad [Y, Z] = 0.$$

Together, $X, Y, Z$ span the [Heisenberg algebra](../../docs/glossary.md#heisenberg-algebra) — our running benchmark for the entire course.

In Python, these three matrices are named `K2_X`, `K2_Y`, and `K2_Z`, and we can check whether a matrix is all zeros using `zero_mat(3, 3)` and `is_zero(M)`. Verify your hand predictions using `check_m1_ex1` and `check_m1_ex2`:

```python
from liezero import (
    K2_X, K2_Y, K2_Z,
    commutator, zero_mat, is_zero,
    check_m1_ex1, check_m1_ex2,
)

prod_xy = K2_X @ K2_Y
prod_yx = K2_Y @ K2_X
comm_xy = commutator(K2_X, K2_Y)
print(check_m1_ex1(prod_xy, prod_yx, comm_xy))

comm_xz = commutator(K2_X, K2_Z)
comm_yz = commutator(K2_Y, K2_Z)
print("Both zero?", is_zero(comm_xz) and is_zero(comm_yz))
print(check_m1_ex2(comm_xz, comm_yz))
```

---

## 3. The Opposite World: $\mathfrak{sl}_2$ Never Dies Out

You might wonder: *does taking repeated commutators always drop to zero after two steps?*

To break that assumption immediately, meet [sl_2](../../docs/glossary.md#sl2) — the $2 \times 2$ integer matrices whose diagonal entries add to zero, built from three basic grids `SL2_H`, `SL2_E`, `SL2_F`:

$$H = \begin{pmatrix} 1 & 0 \\ 0 & -1 \end{pmatrix}, \qquad
E = \begin{pmatrix} 0 & 1 \\ 0 & 0 \end{pmatrix}, \qquad
F = \begin{pmatrix} 0 & 0 \\ 1 & 0 \end{pmatrix}.$$

Let us compute $[H, E]$ by hand first:
- $H E = \begin{pmatrix} 1 & 0 \\ 0 & -1 \end{pmatrix}\begin{pmatrix} 0 & 1 \\ 0 & 0 \end{pmatrix} = \begin{pmatrix} 0 & 1 \\ 0 & 0 \end{pmatrix} = E$.
- $E H = \begin{pmatrix} 0 & 1 \\ 0 & 0 \end{pmatrix}\begin{pmatrix} 1 & 0 \\ 0 & -1 \end{pmatrix} = \begin{pmatrix} 0 & -1 \\ 0 & 0 \end{pmatrix} = -E$.
- Therefore $[H, E] = E - (-E) = 2 E$.

Predict $[H, F]$ and $[E, F]$ by hand, then check all three in Python with `check_m1_ex3`:

```python
from liezero import SL2_H, SL2_E, SL2_F, commutator, check_m1_ex3

he = commutator(SL2_H, SL2_E)
hf = commutator(SL2_H, SL2_F)
ef = commutator(SL2_E, SL2_F)
print("[H, E] == 2*E:", he == 2 * SL2_E)
print("[H, F] == -2*F:", hf == (-2) * SL2_F)
print("[E, F] == H:", ef == SL2_H)
print(check_m1_ex3(he, hf, ef))
```

Compare the two multiplication tables side by side:

| Algebra | Nonzero Brackets | What happens on repeated brackets? |
|---|---|---|
| **$K_2$ (Heisenberg)** | $[X, Y] = Z$, $[X, Z] = 0$, $[Y, Z] = 0$ | Dies to $0$ after one step: $X, Y \to Z \to 0$. |
| **$\mathfrak{sl}_2$** | $[H, E] = 2E$, $[H, F] = -2F$, $[E, F] = H$ | Feeds back into itself forever — never dies to $0$! |

---

## 4. Open-Ended Challenge: Find an Invisible Move in $K_2$

Construct **any** nonzero $3 \times 3$ strictly upper-triangular `IntMat` that commutes with **both** `K2_X` and `K2_Y`, and test it with `check_m1_ex4`:

```python
from liezero import IntMat, check_m1_ex4

my_mat = IntMat([
    [0, 0, 5],
    [0, 0, 0],
    [0, 0, 0],
])
print(check_m1_ex4(my_mat))
```

Notice what fails if you try putting a nonzero number on the diagonal (like the identity matrix): it commutes with `K2_X` and `K2_Y`, **but** it is not strictly upper-triangular, so it does not live inside $K_2$. And if you put a nonzero number in the `K2_X` or `K2_Y` slot, it fails to commute with the other move! Only multiples of `K2_Z` survive.

---

## 5. Motivation "Why" Check (Required Before Moving On)

Close the notebook and answer both questions in your own plain words:

1. **What broke or went missing without matrices, commutators, and our $K_2$ vs. $\mathfrak{sl}_2$ comparison?**
2. **What job does the commutator $A B - B A$ do when we turn it on?**

---

## 6. Guided Reading & What This Unlocked

- **Textbook anchor:** Karin Erdmann and Mark J. Wildon, *Introduction to Lie Algebras* (Springer, SUMS), **Chapter 1** (Ideals and Homomorphisms — matrix commutators and $\mathfrak{sl}_2$) and **Appendix A** (Linear Algebra refresher). Exact section/theorem numbers are logged under `Could Not Verify` until checked directly against the printed text.
- **What this unlocked:** You now have three concrete exact-integer worlds — 3D rotational nudges (`L_x, L_y, L_z`), the two-dot graph $K_2$ (`K2_X, K2_Y, K2_Z`), and $\mathfrak{sl}_2$ (`SL2_H, SL2_E, SL2_F`) — all obeying the commutator $[A, B] = A B - B A$. In **Module 2**, we ask which exact rules the bracket *must* satisfy even without matrices, and discover why whole numbers modulo $2$ expose a subtle trap in the textbook sign rule.

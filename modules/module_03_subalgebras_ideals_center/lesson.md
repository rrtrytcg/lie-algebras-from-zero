# Module 3: Subalgebras, ideals, quotients, and the center

> **Opening question:** What part of the algebra does symmetry not see, and which pieces can you safely collapse to zero?
> **Single idea to land:** An **ideal** absorbs brackets from the entire algebra so you can safely quotient by it; the **center** collects the invisible elements that commute with everything.
> **Prerequisites:** Modules 0–2.

---

## 1. The Failure: Collapsing a Piece to Zero Can Break the Bracket

Imagine you want to simplify a Lie algebra by declaring some subset $S$ to equal $0$ — turning the algebra into a smaller shadow where we ignore everything inside $S$.

Try that with `S = {H, E}` inside $\mathfrak{sl}_2$ (over $\mathbb{Z}$). At first glance `S` looks self-contained: `[H, E] = 2E` stays right inside `S`! A self-contained pocket closed under its own brackets is called a [subalgebra](../../docs/glossary.md#subalgebra).

Now watch what breaks when you try to set `H = 0` and `E = 0` while keeping `F`:
- Because `H = 0`, we must have `[F, H] = [F, 0] = 0`.
- **Contradiction!** In $\mathfrak{sl}_2$, `[F, H] = 2F`, which is **not** inside `S`!

Collapsing `S` to zero forces `2F = 0`, blowing up the outside element `F`! Being a subalgebra is **not strong enough** to collapse a piece cleanly.

---

## 2. Ideals, Quotients, and the Center

To declare a subset $I$ equal to $0$ without any contradiction, every bracket `[anything in g, anything in I]` must land back **inside $I$** (so `[x, 0] = 0` stays true!). Such a subset is called an [ideal](../../docs/glossary.md#ideal).

When $I$ is an ideal, collapsing $I$ to $0$ produces a clean smaller Lie algebra $\mathfrak{g}/I$, called the [quotient](../../docs/glossary.md#quotient).

One special ideal exists inside *every* Lie algebra: the [center](../../docs/glossary.md#center) $\mathfrak{z}(\mathfrak{g})$, consisting of all elements $z$ such that `[z, x] = 0` for **every** $x \in \mathfrak{g}$. These are the invisible elements that the bracket never sees!

### Meet a bigger graph: the 3-dot path $P_3$

Draw three dots in a line (`A < B < C`):

```text
  A -------- B -------- C     (the path graph P_3)
```

Following our edge convention (`[v_u, v_v] = +e_{uv}` for `u < v`), `ALG_P3` has 5 basis elements: three vertices `A, B, C` and two edges `e_AB, e_BC`, with:

$$[A, B] = e_{AB}, \qquad [B, C] = e_{BC}, \qquad [A, C] = 0,$$

and every bracket involving `e_AB` or `e_BC` is `0`.

### Compute centers and ideals in code
Use `center_basis(alg)` to find the center of `ALG_K2`, `ALG_P3`, and `ALG_SL2`, and verify with `check_m3_ex1`:

```python
from liezero import ALG_K2, ALG_P3, ALG_SL2, center_basis, check_m3_ex1

c_k2 = center_basis(ALG_K2)
c_p3 = center_basis(ALG_P3)
c_sl2 = center_basis(ALG_SL2)
print("Center of K_2:", c_k2)
print("Center of P_3:", c_p3)
print("Center of sl_2:", c_sl2)
print(check_m3_ex1(c_k2, c_p3, c_sl2))
```

Next, use `check_ideal_subset(ALG_P3, subset)` to build any proper, nonempty ideal of `ALG_P3` (checked by `check_m3_ex2`), and test `check_subalgebra_subset` vs `check_ideal_subset` on `['H', 'E']` inside `ALG_SL2` (checked by `check_m3_ex3`):

```python
from liezero import (
    ALG_P3, ALG_SL2,
    check_subalgebra_subset, check_ideal_subset,
    check_m3_ex2, check_m3_ex3,
)

my_ideal = ["A", "e_AB"]
print("Ideal check:", check_ideal_subset(ALG_P3, my_ideal))
print(check_m3_ex2(my_ideal))

is_sub, _ = check_subalgebra_subset(ALG_SL2, ["H", "E"])
is_id, leak = check_ideal_subset(ALG_SL2, ["H", "E"])
print("span(H, E) subalgebra?", is_sub, "| ideal?", is_id, "| leak:", leak)
print(check_m3_ex3(is_sub, is_id))
```

Notice the rule you just uncovered for $P_3$:
- Putting only `A` in your subset fails because `[B, A] = -e_AB` leaks out!
- Putting `{A, e_AB}` works! Every time a vertex enters an ideal, its incident edges must come along to catch the brackets!
- And in $\mathfrak{sl}_2$ (over $\mathbb{Z}$), `{H, E}` is a subalgebra, yet `[F, H] = 2F` leaks right out — in fact, over a field of characteristic $\neq 2$, $\mathfrak{sl}_2$ has **no** proper nonzero ideals at all!

---

## 3. Motivation "Why" Check (Required Before Moving On)

Answer both questions in your own plain words:

1. **What broke or went missing when we tried collapsing a plain subalgebra like `{H, E}` to zero?**
2. **What jobs do ideals and the center do when we turn them on?**

---

## 4. Guided Reading & What This Unlocked

- **Textbook anchor:** Karin Erdmann and Mark J. Wildon, *Introduction to Lie Algebras* (Springer, SUMS), **Chapter 1** (Ideals and Homomorphisms — subalgebras, ideals, quotients, center). Exact section/theorem numbers logged under `Could Not Verify` until inspected from the primary text.
- **What this unlocked:** You now know how to test which pieces of an algebra can be collapsed cleanly (ideals) and which elements commute with everything (the center). In **Module 4**, we turn repeated brackets into a **ruler** that measures how many steps it takes for an algebra to collapse to zero — separating $K_2$ and $P_3$ sharply from $\mathfrak{sl}_2$.

# Module 4: Derived and lower central series

> **Opening question:** How far from commutative is this algebra?
> **Single idea to land:** The **derived series** and **lower central series** act as two rulers for repeated brackets; when the lower central series hits zero in 2 steps (**2-step nilpotent**), the Jacobi identity becomes automatic (`0 + 0 + 0 = 0`).
> **Prerequisites:** Modules 0–3.

---

## 1. The Failure: "Commutes vs. Doesn't Commute" Is Too Coarse

By now you have met four non-commutative algebras: `K_2`, `P_3`, `B_2 = span(H, E)` (our subalgebra from Module 3 with `[H, E] = 2E`), and `sl_2`. Calling all four "non-commutative" hides a massive structural gulf:

- In `K_2` and `P_3`, taking one leftover lands on edges, and any further bracket drops straight to `0`.
- In `B_2 = span(H, E)`, `[B_2, B_2] = span(E)`. If you bracket `span(E)` **with itself**, `[E, E] = 0`! **Wait:** if you instead keep bracketing `span(E)` **with the whole algebra `B_2`**, `[H, E] = 2E` regenerates `span(E)` forever!
- In `sl_2`, `[sl_2, sl_2] = sl_2` — it never shrinks at all!

We need **two rulers** to tell these three worlds apart cleanly.

---

## 2. The Two Rulers: Derived Series vs. Lower Central Series

1. **[Derived series](../../docs/glossary.md#derived-series)** (bracket the leftover **with itself**):
   $$\mathfrak{g}^{(0)} = \mathfrak{g}, \qquad \mathfrak{g}^{(k+1)} = [\mathfrak{g}^{(k)}, \mathfrak{g}^{(k)}].$$
   If this ladder reaches `{0}` in finitely many steps, we call the algebra [solvable](../../docs/glossary.md#solvable).
2. **[Lower central series](../../docs/glossary.md#lower-central-series)** (keep bracketing with the **entire** algebra $\mathfrak{g}$):
   $$\mathfrak{g}^0 = \mathfrak{g}, \qquad \mathfrak{g}^{k+1} = [\mathfrak{g}, \mathfrak{g}^k].$$
   If this stricter ladder reaches `{0}` in finitely many steps, we call the algebra [nilpotent](../../docs/glossary.md#nilpotent). The smallest step $c$ where $\mathfrak{g}^c = \{0\}$ is its **nilpotency class**.

### Why 2-step nilpotent makes Jacobi automatic
Suppose $\mathfrak{g}^2 = [\mathfrak{g}, [\mathfrak{g}, \mathfrak{g}]] = \{0\}$ (2-step nilpotent, like `K_2` and `P_3`). Then for **any** triple `x, y, z`:
- `[x, [y, z]] = 0`
- `[y, [z, x]] = 0`
- `[z, [x, y]] = 0`

Every single term is individually `0`, so the Jacobi sum is `0 + 0 + 0 = 0` automatically! You never have to sweat over Jacobi again for any 2-step nilpotent algebra.

### Compute both rulers in code
Compare `ALG_E2` (2-dimensional abelian), `ALG_K2`, `ALG_P3`, `ALG_B2`, and `ALG_SL2` using `derived_series`, `lower_central_series`, `is_solvable`, `is_nilpotent`, and `nilpotency_class`, then check with `check_m4_ex1` and `check_m4_ex2`:

```python
from liezero import (
    ALG_E2, ALG_K2, ALG_P3, ALG_B2, ALG_SL2,
    derived_series, lower_central_series,
    is_solvable, is_nilpotent, nilpotency_class,
    check_m4_ex1, check_m4_ex2,
)

for alg in (ALG_E2, ALG_K2, ALG_P3, ALG_B2, ALG_SL2):
    print(alg.name, "| derived dims:", [s["dim"] for s in derived_series(alg)],
          "| lower central dims:", [s["dim"] for s in lower_central_series(alg)])

print(check_m4_ex1(is_nilpotent(ALG_K2), is_solvable(ALG_B2), is_nilpotent(ALG_B2), is_solvable(ALG_SL2)))
print(check_m4_ex2(nilpotency_class(ALG_E2), nilpotency_class(ALG_K2), nilpotency_class(ALG_P3), nilpotency_class(ALG_B2)))
```

| Algebra | Derived dims $\mathfrak{g}^{(k)}$ | Lower central dims $\mathfrak{g}^k$ | Solvable? | Nilpotent? (Class) |
|---|---|---|---|---|
| **E_2** (abelian) | `2 → 0` | `2 → 0` | Yes | Yes (class 1) |
| **K_2** | `3 → 1 → 0` | `3 → 1 → 0` | Yes | Yes (class 2) |
| **P_3** | `5 → 2 → 0` | `5 → 2 → 0` | Yes | Yes (class 2) |
| **B_2 = span(H, E)** | `2 → 1 → 0` | `2 → 1 → 1 → …` | **Yes** | **No!** |
| **sl_2** (over $\mathbb{Z}$) | `3 → 3 → …` | `3 → 3 → …` | No | No |

---

## 3. Motivation "Why" Check (Required Before Moving On)

Answer both questions in your own plain words:

1. **What broke or went missing when we only asked "does it commute or not?"**
2. **What jobs do the derived series and lower central series do — and why is 2-step nilpotency such a gift?**

---

## 4. Guided Reading & What This Unlocked

- **Textbook anchor:** Karin Erdmann and Mark J. Wildon, *Introduction to Lie Algebras* (Springer, SUMS), **Chapter 3** (Solvable Lie Algebras) and **Chapter 4** (Engel's Theorem and Lie's Theorem — nilpotent algebras). Exact section/theorem numbers logged under `Could Not Verify` until inspected from the primary text.
- **What this unlocked:** Because any 2-step nilpotent bracket makes Jacobi automatic, you can now turn **any picture of dots and lines** into a guaranteed valid Lie algebra over $\mathbb{Z}$! That is **Module 5**.

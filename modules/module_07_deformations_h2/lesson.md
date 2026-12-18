# Module 7: Nearby algebras and obstructions ($H^2_{\mathrm{CE}}$)

> **Opening question:** How do we tell a genuinely new nearby algebra from a mere change of coordinates?
> **Single idea to land:** Chevalley–Eilenberg [cohomology](../../docs/glossary.md#cohomology) $H^2_{\mathrm{CE}} = \ker d^2 / \operatorname{im} d^1$ is the exact filter that screens out Jacobi-breaking tweaks, throws away fake coordinate relabelings ([coboundaries](../../docs/glossary.md#coboundary)), and counts only genuine nearby [deformations](../../docs/glossary.md#deformation).
> **Prerequisites:** Modules 0–6.

---

## 1. The Failure: Fake Costumes and Broken Tweaks

Suppose you take a graph Lie algebra $\mathfrak{n}_G$ and nudge its multiplication table slightly:

$$\mu_t(x, y) = [x, y] + t\,\varphi(x, y).$$

Two completely different traps immediately ruin naive guesswork:

1. **Trap 1 — Breaking Jacobi:** Most alternating tweaks $\varphi$ shatter the Jacobi identity right away at first order in $t$! The tweaks that *survive* first-order Jacobi are called **[cocycles](../../docs/glossary.md#cocycle)** ($d^2\varphi = 0$).
2. **Trap 2 — Fake Coordinate Costumes:** Suppose you *don't* invent a new algebra at all — you simply rename your basis vectors via $x \mapsto x + t\,f(x)$! On paper, the multiplication table changes by a nonzero tweak:
   $$(d^1 f)(x, y) = [x, f(y)] + [f(x), y] - f([x, y]).$$
   This fake tweak $\varphi = d^1 f$ is called a **[coboundary](../../docs/glossary.md#coboundary)**. Because it came from a harmless relabeling, it **always sneaks past the Jacobi test** ($d^2(d^1 f) = 0$) — even though it did not create a new algebra!

Without a filter to divide out fake relabelings, we would drown in disguised copies of the exact same algebra.

---

## 2. The Filter: $H^2_{\mathrm{CE}}$ and Modular Anomalies

That is the entire job of second Chevalley–Eilenberg **[cohomology](../../docs/glossary.md#cohomology)**:

$$H^2_{\mathrm{CE}}(\mathfrak{g}, \mathfrak{g}) = \frac{\text{Valid first-order tweaks (cocycles }\ker d^2\text{)}}{\text{Fake coordinate relabelings (coboundaries }\operatorname{im} d^1\text{)}}.$$

*Remember the Why Contract:* You do **not** need to memorize the 6-term formula for $d^2$ to understand the job $H^2_{\mathrm{CE}}$ does — Python runs the exact linear algebra, and your job is to read what the filter detects!

Because every graph Lie algebra $\mathfrak{n}_G = V \oplus E$ has natural grading $\deg(V) = 1$ and $\deg(E) = 2$, the filter splits cleanly into **four weight slices** ($0, -1, -2, -3$), revealing three jaw-dropping theorems from **Papers 2 and 3**:

1. **Weight 0 (2-step graph-level tweaks) & Complement Duality:**
   $$\dim H^2_{\mathrm{CE}}(\mathfrak{n}_G, \mathfrak{n}_G)_0 = m\,\bar{m} - n^2 + |\preceq_G|, \qquad \bar{m} = \binom{n}{2} - m.$$
   Notice this expression is **100% symmetric under swapping edges and non-edges** ($G \leftrightarrow \overline{G}$)! Thus $G$ and its complement $\overline{G}$ always have the *exact same* weight-0 deformation count — for instance, $C_4$ and $2K_2$ are complements and both have $H^2_{\mathrm{CE}, 0} = 0$!
2. **Weight $-1$ and Weight $-3$:** Weight $-3$ vanishes universally ($H^2_{-3} = 0$), while weight $-1$ is governed by exact combinatorial counts $m\bigl(nm - \binom{n}{3} + i_3(G)\bigr) + |\preceq^\cup_G|$ over every field.
3. **Weight $-2$ & [Modular Anomalies](../../docs/glossary.md#modular-anomaly) ($\mathrm{char} = 2, 3$):** Over generic scalars ($\mathbb{Q}$ or $\mathbb{F}_{10007}$), $K_3$ has $\dim H^2_{-2} = 6$ and the star $S_3 = K_{1,3}$ has $\dim H^2_{-2} = 12$. Switch to **mod 3 ($\mathbb{F}_3$)** and $K_3$ suddenly jumps from **$6 \to 9$**! Switch to **mod 2 ($\mathbb{F}_2$)** and $S_3$ suddenly jumps from **$12 \to 18$** (and $P_4$ jumps $5 \to 6$)! Why do special small primes unlock extra hidden neighbors? Module 8 will X-ray the exact integer reason!

---

## 3. Run the $H^2_{\mathrm{CE}}$ Filter and Hunt Modular Anomalies in Code

- `ce_coboundary(alg, f_mat)` turns a basis relabeling $f$ into its fake tweak $d^1 f$.
- `check_cocycle(alg, phi)` checks exact strict alternation and linearized Jacobi $d^2\varphi = 0$.
- `graph_complement(g)` builds $\overline{G}$; `h2_weight0_dim(g, p)`, `h2_weight0_formula(g)`, `h2_weight_neg1_dim(g, p)`, `h2_weight_neg1_formula(g)`, `h2_weight_neg2_dim(g, p)`, and `h2_graded_spectrum(g, p)` compute exact cohomology across primes; `show_h2_filter(g)` renders the visual spectrum.

```python
from liezero import (
    ALG_P3, IntMat, make_graph, graph_complement,
    ce_coboundary, check_cocycle,
    h2_weight0_dim, h2_weight0_formula, h2_weight_neg1_dim, h2_weight_neg1_formula,
    h2_weight_neg2_dim, h2_graded_spectrum, show_h2_filter,
    check_m7_ex1, check_m7_ex2, check_m7_ex3,
)

# 1. Fake relabeling sneaks past d^2 = 0, while a broken tweak fails
f_relabel = IntMat([[1, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0]])
fake_phi = ce_coboundary(ALG_P3, f_relabel)
broken_phi = {(0, 1): (0, 1, 0, 0, 0), (1, 0): (0, -1, 0, 0, 0)}  # phi(A, B) = B -> breaks Jacobi on (A, B, C)!
print(check_m7_ex1(check_cocycle(ALG_P3, fake_phi)[0], check_cocycle(ALG_P3, broken_phi)[0]))

# 2. Complement duality on P_4 and zero weight-0 deformations on C_4 & 2K_2
g_p4 = make_graph(4, [(0, 1), (1, 2), (2, 3)])
g_c4 = make_graph(4, [(0, 1), (1, 2), (2, 3), (0, 3)])
g_2k2 = graph_complement(g_c4)
print(check_m7_ex2(h2_weight0_dim(g_p4), h2_weight0_dim(graph_complement(g_p4)),
                   h2_weight0_dim(g_c4), h2_weight0_dim(g_2k2)))

# 3. Modular anomalies: K_3 at p = 3 (6 -> 9) and S_3 at p = 2 (12 -> 18)
g_k3 = make_graph(3, [(0, 1), (0, 2), (1, 2)])
g_s3 = make_graph(4, [(0, 1), (0, 2), (0, 3)])
print(check_m7_ex3(h2_weight_neg2_dim(g_k3, 10007), h2_weight_neg2_dim(g_k3, 3),
                   h2_weight_neg2_dim(g_s3, 10007), h2_weight_neg2_dim(g_s3, 2)))
```

---

## 4. Motivation "Why" Check (Required Before Moving On)

Close the code and answer both questions in plain words:

1. **What broke or went wrong when we tried counting nearby algebras by just looking at every tweak to the bracket table?**
2. **What job does $H^2_{\mathrm{CE}}$ (cocycles modulo coboundaries) do when we turn it on?**

---

## 5. Guided Reading & What This Unlocked

- **Textbook & research anchor:** Erdmann–Wildon, *Introduction to Lie Algebras* (cohomology / representation preliminaries; exact section numbers logged under `Could Not Verify` until inspected from primary text); companion **Papers 2 & 3** (exact formulas for $H^2_{\mathrm{CE}, 0}$, $H^2_{\mathrm{CE}, -1}$, $H^2_{\mathrm{CE}, -3} = 0$, Grassmannian complement duality, and $\mathrm{char} = 2, 3$ anomalies; formally verified in Lean 4.36.0 `GraphLeibniz` [31] & `GraphDeformations` [39]).
- **What this unlocked:** You just caught genuine modular jumps at $p = 2$ and $p = 3$ — and saw graphs like $C_4$ and $2K_2$ with zero weight-0 deformations. In **Module 8**, we pull back the curtain with exact whole-number diagonalization to explain *why* integers see more than fractions, reproduce a verified research table, and step right up to the open $k = 3$ frontier!

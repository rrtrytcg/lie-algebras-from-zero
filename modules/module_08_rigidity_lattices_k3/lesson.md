# Module 8: Rigidity, integral lattices, and the $k = 3$ frontier

> **Opening question:** Which algebras cannot be deformed, why do whole numbers ($\mathbb{Z}$) see more than fractions ($\mathbb{Q}$), and what is still unknown?
> **Single idea to land:** Working on exact [integral lattices](../../docs/glossary.md#integral-lattice) with [Smith Normal Form](../../docs/glossary.md#smith-normal-form) (SNF) exposes the exact [torsion](../../docs/glossary.md#torsion) primes behind every modular jump, separates [rigidity](../../docs/glossary.md#rigidity) from deformability, and opens the $k = 3$ [hypergraph](../../docs/glossary.md#hypergraph) research frontier.
> **Prerequisites:** Modules 0–7 (Course Capstone!).

---

## 1. The Failure: Fractions Erase the Primes Behind Modular Jumps

At the end of Module 7, something mysterious happened:
- On the triangle graph $K_3$, $\dim H^2_{\mathrm{CE}}(\mathfrak{n}_{K_3})_{-2}$ stayed at `6` over $\mathbb{Q}$, $\mathbb{F}_2$, $\mathbb{F}_5$, $\mathbb{F}_7$ — then suddenly exploded to **`9` over $\mathbb{F}_3$**!
- On the star graph $S_3 = K_{1,3}$, $\dim H^2_{\mathrm{CE}}(\mathfrak{n}_{S_3})_{-2}$ stayed at `12` over $\mathbb{Q}$ and $\mathbb{F}_3$ — then suddenly exploded to **`18` over $\mathbb{F}_2$**!

If you run ordinary Gaussian elimination over fractions ($\mathbb{Q}$), you are allowed to divide by `2` and divide by `3`. The moment you divide by `3`, the equation $3x = 0$ collapses into $x = 0$, **erasing all memory that `3` was ever special!** You would have to test prime after prime by trial and error, never knowing if a hidden jump waits at $p = 101$!

We need a whole-number X-ray that diagonalizes any integer matrix **without ever dividing by fractions** — keeping every hidden prime factor in plain sight.

---

## 2. Exact Integral Lattices, Smith Normal Form, and Rigidity

Every graph Lie algebra $\mathfrak{n}_G$ we built since Module 1 is naturally an **[integral lattice](../../docs/glossary.md#integral-lattice)**: all structure constants are exact integers in $\{-1, 0, 1\}$. So the Chevalley–Eilenberg boundary operator $d^2_{\mathrm{CE}, -2}$ is an exact integer matrix $M \in M_{r \times c}(\mathbb{Z})$!

### Job of Smith Normal Form (SNF)
Using *only* invertible whole-number row and column operations ($U \in \mathrm{GL}_r(\mathbb{Z})$, $V \in \mathrm{GL}_c(\mathbb{Z})$ with $|\det U| = |\det V| = 1$ — zero fractions!), **[Smith Normal Form](../../docs/glossary.md#smith-normal-form)** transforms $M$ into a unique diagonal matrix:

$$U M V = D = \operatorname{diag}(d_1, d_2, \dots, d_k, 0, \dots), \qquad d_1 \mid d_2 \mid \cdots \mid d_k > 0.$$

Look what pops straight off the diagonal of $D$:
- Over $\mathbb{Q}$, every nonzero $d_i$ is invertible, so $\operatorname{rank}_{\mathbb{Q}}(M) = k$.
- Over $\mathbb{F}_p$, an entry $d_i$ turns into **`0`** if and only if **$p \mid d_i$**!
- Therefore, **the primes dividing $d_i > 1$ (the [torsion](../../docs/glossary.md#torsion) primes) are the EXACT primes where a modular jump happens — and the count of $d_i$ divisible by $p$ equals the EXACT jump size!**
  - Run SNF on $d^2_{\mathrm{CE}, -2}(K_3)$ (a $30 \times 36$ integer matrix): the diagonal entries $> 1$ are literally **`[3, 3, 3]`** — proving a $+3$ jump at $p = 3$ and **zero jumps at every other prime in the universe**!
  - Run SNF on $d^2_{\mathrm{CE}, -2}(S_3)$ (a $57 \times 57$ integer matrix): the diagonal entries $> 1$ are literally **`[2, 2, 2, 2, 2, 2]`** — proving a $+6$ jump at $p = 2$ and zero jumps at every odd prime!

### Rigidity & Verified Benchmark Census (Papers 1–3)
**[Rigidity](../../docs/glossary.md#rigidity)** means an algebra has *no* genuinely new neighbors ($H^2 = 0$). Paper 3 settles both rigidity questions completely for all graph Lie algebras:
- **Graded 2-step rigidity ($H^2_{\mathrm{CE}, 0} = 0$):** Holds if and only if $G$ is complete ($K_n$), empty ($\overline{K_n}$), or one of **four sporadic graphs** (forming two complement pairs): $K_2 \sqcup K_1$, $P_3$, $2K_2$, and $C_4$!
- **Full rigidity ($H^2_{\mathrm{CE}} = 0$):** Impossible for every graph with $|V| \ge 2$ ($\dim H^2_{\mathrm{CE}}(\mathfrak{n}_G) \ge 2m^2 + 2\bar{m} \ge 2$).

### Stepping to the $k = 3$ Frontier (3-Uniform Hypergraphs)
In a graph ($k = 2$), each edge connects **2 dots** and gives a 2-slot bracket $[v_a, v_b] = +e_{a,b}$. What if each building block is a **3-dot triangular face** $\{a, b, c\}$ in a $3$-uniform **[hypergraph](../../docs/glossary.md#hypergraph)** $\mathcal{H} = (V, \mathcal{E})$?
Define $\mathfrak{n}_{\mathcal{H}}^{(3)} = V \oplus \mathcal{E}$ with totally alternating **3-bracket**:

$$[v_a, v_b, v_c] = +e_{a,b,c} \quad (a < b < c, \; \{a, b, c\} \in \mathcal{E}),$$

and `0` whenever any argument is in $\mathcal{E}$. Just like Module 4's 2-step gift, every nested 3-bracket vanishes, so the 3-Lie (Filippov) Fundamental Identity holds **automatically**! Yet almost everything we proved for $k = 2$ — derivations, the right vicinal preorder analog, cohomology, rigidity, and modular torsion primes — is **wide open at $k = 3$**!

---

## 3. Compute SNF Torsion, Reproduce Papers 1–3, and Probe $k = 3$ in Code

- `smith_normal_form(mat)` returns exact `(D, U, V)` with $U M V = D$; `snf_invariants(mat)` and `torsion_primes(mat)` extract the invariant factors and torsion primes; `ce_d2_neg2_matrix(g)` builds the exact integer boundary matrix; `show_snf_torsion(mat)` displays the X-ray.
- `is_graded_2step_rigid(g)` and `verified_research_table()` reproduce the verified Papers 1–3 benchmark census live.
- `Hypergraph3`, `make_hypergraph3(n, triples)`, `hypergraph3_summary(h)`, and `show_hypergraph3(h)` let you explore the $k = 3$ frontier directly.

```python
from liezero import (
    IntMat, make_graph, ce_d2_neg2_matrix,
    smith_normal_form, snf_invariants, torsion_primes,
    is_graded_2step_rigid, verified_research_table,
    Hypergraph3, make_hypergraph3, hypergraph3_summary,
    show_snf_torsion, show_hypergraph3,
    check_m8_ex1, check_m8_ex2, check_m8_ex3,
)

# 1. Exact SNF & torsion primes on benchmark matrix, K_3, and S_3
bench = IntMat([[2, 4, 4], [-6, 6, 12], [10, -4, -16]])
D, U, V = smith_normal_form(bench)
assert U @ bench @ V == D
g_k3 = make_graph(3, [(0, 1), (0, 2), (1, 2)])
g_s3 = make_graph(4, [(0, 1), (0, 2), (0, 3)])
print(check_m8_ex1(snf_invariants(bench),
                   torsion_primes(ce_d2_neg2_matrix(g_k3)),
                   torsion_primes(ce_d2_neg2_matrix(g_s3))))

# 2. Reproduce verified Papers 1-3 census table live
rows = verified_research_table()
by_name = {r["name"]: r for r in rows}
rigid_names = [r["name"] for r in rows if r["rigid_w0"]]
print(check_m8_ex2(by_name["K_4"]["h2_neg2_F3"], by_name["C_5"]["h2_neg2_generic"], rigid_names))

# 3. Build a 4-vertex 3-uniform hypergraph
h = make_hypergraph3(4, [(0, 1, 2), (0, 1, 3)])
print(hypergraph3_summary(h))
print(check_m8_ex3(h))
```

---

> ### Boxed Live Frontier Prompt *(Explicitly Outside the Answer-Key Gate)*
>
> **Open Research Challenge — No Answer Key Exists Yet!**  
> Pick one of these two live frontiers and run your own exact-integer experiments:
> 1. **The $|V| = 7$ non-threshold frontier ($k = 2$):** Papers 1–3 exhausted all 208 graphs on $|V| \le 6$ and found `0` modular anomalies at $p = 5$ or $p = 7$. Test a 7-vertex non-threshold graph (such as a $C_7$ with chords or a 7-vertex wheel/prism) using `h2_weight_neg2_dim(g, p)` across $p = 2, 3, 5, 7$: can you find the *first* graph Lie algebra with $p = 5$ torsion, or does $H^2_{-2}$ remain $\{2, 3\}$-torsion-only at $|V| = 7$?
> 2. **The $4$-vertex $3$-uniform hypergraph frontier ($k = 3$):** Compare `hypergraph3_summary(h)["link_vicinal_count"]` across all 4-vertex 3-uniform hypergraphs (1, 2, 3, or 4 faces). Does the link-vicinal preorder predict $\dim \operatorname{Der}_0(\mathfrak{n}_{\mathcal{H}}^{(3)})$ exactly, or do new face-overlap relations appear when three faces share a vertex?

---

## 4. Motivation "Why" Check (Course Capstone)

Close the code and answer both questions in plain words:

1. **What broke or went invisible when we worked only with fractions ($\mathbb{Q}$) instead of exact integers ($\mathbb{Z}$)?**
2. **What jobs do integral lattices, Smith Normal Form (SNF), and rigidity play — and how does the graph dictionary open the $k = 3$ frontier?**

---

## 5. Guided Reading & What This Unlocked

- **Research & Lean 4 anchor:** **Papers 1–3** (*Dani–Mainkar Graph Lie Algebras*, 105 zero-`sorry` Lean 4.36.0 declarations across `GraphLie`, `GraphLeibniz`, and `GraphDeformations`, verified directly in the companion research repository; exact textbook section numbers in Erdmann–Wildon / Humphreys logged under `Could Not Verify` until primary-text inspection).
- **What this unlocked:** You started in Module 0 by flipping a hardcover book by 90° with zero prerequisites — and you have now crossed the full bridge to active 2026 research in Lie algebra cohomology, integral torsion, Lean 4 formalization, and the open $k = 3$ hypergraph frontier!

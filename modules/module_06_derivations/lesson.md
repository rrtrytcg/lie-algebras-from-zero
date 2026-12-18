# Module 6: Derivations (symmetries of the bracket)

> **Opening question:** What does it mean to relabel an algebra without breaking its multiplication table?
> **Single idea to land:** [Derivations](../../docs/glossary.md#derivation) $\operatorname{Der}(\mathfrak{n}_G)$ are the infinitesimal symmetries of the bracket itself — and on a graph Lie algebra $\mathfrak{n}_G$, the [vicinal preorder](../../docs/glossary.md#vicinal-preorder) $\preceq_G$ lets you read them straight off the vertex neighborhoods.
> **Prerequisites:** Modules 0–5 (Welcome to Part II: the Research Bridge!).

---

## 1. The Failure: Random Coordinate Mixings Smash the Bracket

In Module 5, we turned any simple graph $G$ into an exact Lie algebra $\mathfrak{n}_G$. Now suppose you want to **relabel** or **nudge** the basis elements of $\mathfrak{n}_G$ (say, scaling `A` by 2 and `B` by 3 in `K_2`, or mixing vertex `v_0` into vertex `v_1`).

Try naively scaling `A -> 2A`, `B -> 3B`, and `e_AB -> 6*e_AB` as an *infinitesimal* nudge $x \mapsto x + \varepsilon D(x)$. Expand the bracket to first order in $\varepsilon$:

$$[x + \varepsilon D(x),\, y + \varepsilon D(y)] = [x, y] + \varepsilon\bigl([D(x), y] + [x, D(y)]\bigr) + O(\varepsilon^2).$$

Look at the coefficient of $\varepsilon$: for the bracket table to stay intact, $D([x, y])$ must equal **$[D(x), y] + [x, D(y)]$**, NOT a product of scalings!
- With `D(A) = 2A` and `D(B) = 3B`, the right-hand side is `[2A, B] + [A, 3B] = (2 + 3) e_AB = 5 e_AB`.
- Setting `D(e_AB) = 6 e_AB` **breaks the bracket** (`6 != 5`)!

We need a clean filter that separates linear maps that *preserve* the bracket table from maps that shatter it.

---

## 2. Derivations and the Vicinal Preorder Dictionary

A linear map $D : \mathfrak{g} \to \mathfrak{g}$ is a **[derivation](../../docs/glossary.md#derivation)** when it obeys the product rule:

$$D([x, y]) = [D(x), y] + [x, D(y)] \qquad \text{for all } x, y \in \mathfrak{g}.$$

Solving this system by hand for a 10-vertex graph would mean solving hundreds of linear equations. Yet for every graph Lie algebra $\mathfrak{n}_G$, **Paper 1 proves an astonishing visual shortcut**:

> **The Vicinal Preorder ($\preceq_G$):** For two vertices $w, u \in V$, write $w \preceq_G u$ if every neighbor of $w$ is either $u$ itself or a neighbor of $u$:
> $$w \preceq_G u \iff N_G(w) \subseteq N_G[u], \qquad N_G[u] = N_G(u) \cup \{u\}.$$

Why does this single neighborhood check control vertex mixing?
Suppose a degree-0 derivation tries to send $v_w \mapsto v_u$ (plus other terms). If $w$ has a neighbor $z \notin N_G[u]$, then $[v_w, v_z] = e_{wz}$ is a real edge, yet $[v_u, v_z] = 0$ — the bracket breaks! Conversely, whenever $N_G(w) \subseteq N_G[u]$, every edge touching $w$ lands safely on an edge touching $u$ (or vanishes if $z = u$), so the mixing is 100% legal!

This produces **three headline laws** (holding over *every* field $k$, including $\mathbb{F}_2$ and $\mathbb{F}_3$):

1. **Exact Derivation Dimension (Paper 1):** Every derivation splits into a degree-0 vertex part controlled by $\preceq_G$ plus any linear map $V \to E$ (which is automatically a derivation because edges are central!):
   $$\dim \operatorname{Der}(\mathfrak{n}_G) = |\preceq_G| + |V| \cdot |E|.$$
2. **[Threshold graphs](../../docs/glossary.md#threshold-graph):** When is $\preceq_G$ a *total* preorder (every two vertices comparable, making $\operatorname{Der}_0(\mathfrak{n}_G)$ as large and triangular as possible)? **If and only if $G$ contains no induced copy of $P_4$, $C_4$, or $2K_2$!**
3. **Vicinal [antichains](../../docs/glossary.md#antichain):** At the opposite extreme, when is $|\preceq_G| = |V|$ (so *no* two distinct vertices can mix, leaving only diagonal scalings)? On high-symmetry sparse graphs like $C_5$ (girth 5, minimum degree 2) or the 10-vertex Petersen graph!

---

## 3. Compute Derivations and Vicinal Preorders in Code

Python handles the full linear algebra so you can watch the combinatorial formula match the direct solver on every graph!
- `check_derivation(alg, mat)` tests the product rule on every basis pair and reports the exact pair that breaks.
- `vicinal_relations(g)` lists all ordered pairs `(w, u)` with $w \preceq_G u$, and `vicinal_matrix(g)` builds the $n \times n$ 0/1 mask of allowed entries in $\operatorname{Der}_0(\mathfrak{n}_G)$ (`show_vicinal_matrix(g)` draws it beside the graph).
- `derivation_dim(g)` solves the full linear system $D([x, y]) = [D(x), y] + [x, D(y)]$ directly, while `derivation_formula_dim(g)` computes $|\preceq_G| + |V||E|$.
- `is_threshold_graph(g)` checks for forbidden $P_4, C_4, 2K_2$ subgraphs, and `is_vicinal_antichain(g)` checks $|\preceq_G| = |V|$.

```python
from liezero import (
    ALG_K2, IntMat, make_graph,
    check_derivation, vicinal_relations, vicinal_matrix,
    derivation_dim, derivation_formula_dim,
    is_threshold_graph, is_vicinal_antichain,
    show_vicinal_matrix,
    check_m6_ex1, check_m6_ex2, check_m6_ex3,
)

# 1. Valid vs broken scaling on K_2
d_good = IntMat([[2, 0, 0], [0, 3, 0], [0, 0, 5]])
d_bad  = IntMat([[2, 0, 0], [0, 3, 0], [0, 0, 6]])
print(check_m6_ex1(check_derivation(ALG_K2, d_good)[0], check_derivation(ALG_K2, d_bad)[0]))

# 2. Direct solver vs vicinal formula on P_4 and K_3
g_p4 = make_graph(4, [(0, 1), (1, 2), (2, 3)])
g_k3 = make_graph(3, [(0, 1), (0, 2), (1, 2)])
print("P_4 direct == formula?", derivation_dim(g_p4) == derivation_formula_dim(g_p4))
print("K_3 direct == formula?", derivation_dim(g_k3) == derivation_formula_dim(g_k3))
print(check_m6_ex2(len(vicinal_relations(g_p4)), derivation_dim(g_p4),
                   len(vicinal_relations(g_k3)), derivation_dim(g_k3)))

# 3. Open-ended: build any 4-vertex non-threshold obstruction (P_4, C_4, or 2K_2)
print(check_m6_ex3(g_p4))
```

---

## 4. Motivation "Why" Check (Required Before Moving On)

Close the code and answer both questions in plain words:

1. **What broke or went missing when we tried arbitrary linear mixings of a Lie algebra's basis?**
2. **What jobs do derivations and the vicinal preorder $\preceq_G$ do when we turn them on?**

---

## 5. Guided Reading & What This Unlocked

- **Textbook & research anchor:** Erdmann–Wildon, *Introduction to Lie Algebras* (chapter on derivations and ideals; exact section numbers logged under `Could Not Verify` until inspected from primary text); companion **Paper 1** (*The Vicinal Preorder Dictionary for Dani–Mainkar Graph Lie Algebras*, Theorems on $\operatorname{Der}(\mathfrak{n}_G)$ and threshold parabolicity; formally verified in Lean 4.36.0 `GraphLie`, 35 zero-`sorry` declarations).
- **What this unlocked:** You now know which linear maps leave a bracket table *unchanged* (derivations = symmetries of the bracket). In **Module 7**, we flip the question around: what happens when you *deliberately tweak* the bracket — and how do you tell a genuinely new nearby algebra from a mere change of coordinates?

# Module 5: Graph Lie algebras

> **Opening question:** Can a picture be an algebra?
> **Single idea to land:** Any simple graph $G$ defines an exact 2-step nilpotent [graph Lie algebra](../../docs/glossary.md#graph-lie-algebra) $\mathfrak{n}_G$ over $\mathbb{Z}$, and algebraic properties (dimension, center, splitting, and hidden structure) can be read straight off the graph.
> **Prerequisites:** Modules 0–4.

---

## 1. The Failure: Hand-Crafting Matrices Does Not Scale

In Modules 1–3, we built `K_2` from $3 \times 3$ matrices and wrote `P_3` by hand. What if you want to explore a 5-vertex cycle $C_5$, a 6-vertex graph, or compare all 208 graphs on at most 6 vertices? Guessing matrices by hand for every new graph is impossible — and checking Jacobi by hand on dozens of triples would take all afternoon.

Module 4 just handed us the shortcut: **any 2-step nilpotent bracket obeys Jacobi automatically!** So we can turn *any* simple graph directly into a guaranteed valid Lie algebra over $\mathbb{Z}$.

---

## 2. One-Time Indexing Switch: `A, B, C` $\to$ `0, 1, ..., n-1`

In Modules 1–4 we labeled dots with letters `A, B, C`. Starting right here in Module 5 (and throughout the rest of the course, Python `nilplie`, and the Lean 4 libraries), we switch **once and for all** to **0-based numbering**:

$$V = \{0, 1, \dots, n - 1\}.$$

Why? Because Python lists and Lean 4's `Fin n` both count from `0`, so vertex `0`, vertex `1`, and oriented edge `(0, 1)` match across prose, Python, and formal proofs with zero off-by-one translation!

### The Dani–Mainkar Rule (`G -> n_G`)
Given any simple undirected graph $G = (V, E)$ with $V = \{0, \dots, n-1\}$:
1. Create one **vertex basis element** $v_u$ for each vertex $u \in V$.
2. Create one **edge basis element** $e_{u,v}$ for each edge $\{u, v\} \in E$, oriented strictly by $u < v$.
3. Define exact integer brackets:
   $$[v_u, v_v] = +e_{u,v} \quad (u < v, \{u, v\} \in E), \qquad [v_u, v_v] = 0 \quad (\{u, v\} \notin E),$$
   and set every bracket involving an edge element $e_{u,v}$ to `0`.

Immediately we read four algebraic facts directly off the picture:
- **Dimension:** $\dim(\mathfrak{n}_G) = |V| + |E|$.
- **Nilpotency & Jacobi:** Every double bracket vanishes (`[g, [g, g]] = 0`), so $\mathfrak{n}_G$ is **2-step nilpotent** (whenever $|E| \ge 1$) and obeys Jacobi automatically!
- **Center from [isolated vertices](../../docs/glossary.md#isolated-vertex):** Every edge element $e_{u,v}$ commutes with everything, AND any vertex $u$ with **no touching edges** commutes with everything too! Therefore:
  $$\mathfrak{z}(\mathfrak{n}_G) = V^{\mathrm{iso}} \oplus E.$$
- **[Connected components](../../docs/glossary.md#connected-component) & [triangles](../../docs/glossary.md#triangle):** Separate connected components never bracket with one another (the algebra splits into independent non-interacting summands), while triangles (3 pairwise connected vertices like $K_3$) are the smallest closed cycles whose algebraic role returns in Modules 6–8!

---

## 3. Build and Inspect Graph Lie Algebras in Code

In Python, `make_graph(n, edges)` builds a canonical `SimpleGraph` on `0..n-1`, `from_graph(n, edges)` constructs the exact algebra $\mathfrak{n}_G$, and `graph_center_basis(g)` reads $\mathfrak{z}(\mathfrak{n}_G) = V^{\mathrm{iso}} \oplus E$ directly off the graph!

Test the triangle $K_3$, the isolated-vertex graph $K_2 \sqcup \{2\}$, and the disconnected graph $2K_2$ with `check_m5_ex1`, `check_m5_ex2`, and `check_m5_ex3`:

```python
from liezero import (
    SimpleGraph, make_graph, from_graph, graph_center_basis,
    center_basis, is_lie_algebra, nilpotency_class,
    check_m5_ex1, check_m5_ex2, check_m5_ex3,
)

# 1. Triangle K_3 on {0, 1, 2}
g_k3 = make_graph(3, [(0, 1), (0, 2), (1, 2)])
alg_k3 = from_graph(3, g_k3.edges, name="K_3")
print("K_3 valid Lie algebra?", is_lie_algebra(alg_k3), "| class:", nilpotency_class(alg_k3))
print(check_m5_ex1(alg_k3.dim, center_basis(alg_k3), g_k3.triangles()))

# 2. Isolated vertex (K_2 + vertex 2) & disconnected 2K_2
g_iso = make_graph(3, [(0, 1)])
g_2k2 = make_graph(4, [(0, 1), (2, 3)])
print("Graph center matches algebra center?", graph_center_basis(g_iso) == center_basis(from_graph(3, g_iso.edges)))
print(check_m5_ex2(center_basis(from_graph(3, g_iso.edges)), g_2k2.connected_components()))

# 3. Open-ended: 4-vertex graph with a triangle and 1 isolated vertex
my_graph = make_graph(4, [(0, 1), (0, 2), (1, 2)])
print(check_m5_ex3(my_graph))
```

---

## 4. Motivation "Why" Check (Required Before Moving On)

Answer both questions in your own plain words:

1. **What broke or went missing when we tried building algebras one matrix family at a time?**
2. **What job does the graph-to-algebra dictionary $G \mapsto \mathfrak{n}_G$ do when we turn it on?**

---

## 5. Guided Reading & What This Unlocked

- **Textbook & research anchor:** S. G. Dani and M. G. Mainkar, *Anosov automorphisms on compact nilmanifolds associated with graphs* (Trans. AMS, 2005; exact section/theorem numbers logged under `Could Not Verify` until inspected from primary text); companion Paper 1 (`arXiv:2612.26226`, Def. 2.1 & Prop. 2.2).
- **What this unlocked:** You have completed **Part I (Zero-Prerequisites Core, Modules 0–5)**! You now have an infinite playground of exact-integer Lie algebras built straight from graphs — and in **Part II (Modules 6–8, the Research Bridge)**, we ask how the graph controls symmetries of the bracket, nearby bracket tweaks, and open frontiers.

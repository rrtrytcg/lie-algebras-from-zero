# Convention Map (Inherited from Papers 1–4 & Lean 4)

> **MESHUGAH-1.1 Article IV Compliance:** Every mathematical convention in *Lie Algebras from Zero* is declared once in this document, inherited verbatim from the Dani–Mainkar graph Lie algebra research series (Papers 1–4 and `GraphLie` / `GraphLeibniz` / `GraphDeformations` in Lean 4.36.0), with an explicit rationale. Any deviation in a lesson, notebook, grader, or script is a `P0`/`P1` defect.

---

## 1. Core Algebraic & Computational Conventions

| ID | Concept | Course Convention | Research / Lean 4 Counterpart | Rationale |
|---|---|---|---|---|
| **C-01** | **Scalar domain** | Exact integers $\mathbb{Z}$ (and exact finite fields $\mathbb{F}_p$ from Module 2 onward). **Zero floating-point numbers.** | `Int` / `fmpz` / `nmod` (`python-flint`) and `[CommField K]` in Lean 4 | Exact arithmetic prevents rounding drift, catches characteristic-$p$ anomalies cleanly, and connects directly to integral lattices (Module 8 / Paper 4). |
| **C-02** | **Matrix action** | Left action on column vectors: $v \mapsto A v$. Composition $(A B) v = A(B v)$ reads right-to-left ("do $B$ first, then $A$"). | Standard matrix multiplication `A @ B` in Python and `Matrix.mul` in Lean 4 | Matches standard mathematical and Python `@` notation without hidden transposes. |
| **C-03** | **Matrix commutator** | $[A, B] = A B - B A$. | Standard commutator; matches `ad_x(y) = [x, y]` | Universal in Erdmann–Wildon and `nilplie`; directly measures the difference between "do $B$ then $A$" and "do $A$ then $B$". |
| **C-04** | **Adjoint action** | Left adjoint: $\operatorname{ad}_x(y) = [x, y]$. | `ad_x(y) = [x, y]` across Papers 1–4 and `GraphLie` / `GraphLeibniz` | Keeps sign conventions uniform from Module 1 through Chevalley–Eilenberg cohomology (Module 7). |
| **C-05** | **Strict alternation** | $[x, x] = 0$ (introduced formally in Module 2), rather than only $[x, y] = -[y, x]$. | `bracket_self : bracket x x = 0` over `[CommField K]` (Papers 1–3) | Over $\mathbb{F}_2$, $[x, y] = -[y, x]$ degenerates to $[x, y] = [y, x]$ and fails to force $[x, x] = 0$. Strict alternation works uniformly in every characteristic. |
| **C-06** | **3D rotation generators (Module 0)** | Right-handed $90^\circ$ rotations $R_x, R_y, R_z \in \mathrm{SO}_3(\mathbb{Z})$ and skew-symmetric generators $L_x, L_y, L_z \in M_3(\mathbb{Z})$ with $L_i v = e_i \times v$, satisfying $[L_x, L_y] = L_z$, $[L_y, L_z] = L_x$, $[L_z, L_x] = L_y$. | Standard $\mathfrak{so}_3(\mathbb{Z})$ basis | All entries lie in $\{-1, 0, 1\}$ (zero trig, zero floats), and cyclic signs match the physical right-hand rule for book flips. |
| **C-07** | **Graph Lie algebra orientation** | For an undirected simple graph $G = (V, E)$ with ordered vertices, $[v_u, v_v] = +e_{uv}$ whenever $u < v$ and $\{u, v\} \in E$, and $[v_u, v_v] = 0$ if $\{u, v\} \notin E$; all brackets involving an edge basis element $e_{uv}$ are $0$. | `Edge G := { p : Fin n × Fin n // p.1 < p.2 ∧ G.adj p.1 p.2 }`, `bracket` in `GraphLie/LieAlgebra.lean` (Paper 1 Eq. (1)) | Exact one-to-one match with Papers 1–4 and Lean 4; avoids any sign flip when moving from Core Track to Research Bridge. |
| **C-08** | **Vertex labeling & indexing** | Visual letters $A, B, C, \dots$ (with alphabetical order $A < B < C$) in Modules 1–4; $0$-based integer indices `0, 1, ..., n-1` introduced once in Module 5. | `Fin n` (`0..n-1`) in Lean 4 and Python 0-based indexing | Keeps early modules human-friendly while introducing a single, explicit transition in Module 5 so Python and Lean indices match identically thereafter. |
| **C-09** | **Canonical $K_2$ (Heisenberg) representation** | $X = E_{12}$, $Y = E_{23}$, $Z = E_{13}$ in $M_3(\mathbb{Z})$, satisfying $[X, Y] = Z$, $[X, Z] = 0$, $[Y, Z] = 0$. Matches $K_2$ via $X \leftrightarrow v_A$, $Y \leftrightarrow v_B$, $Z \leftrightarrow e_{AB}$ ($A < B$). | $\mathfrak{n}_{K_2}$ (3-dimensional integral Heisenberg lattice $\mathfrak{h}_3(\mathbb{Z})$) | Minimal exact-integer matrix realization of a graph Lie algebra; every entry is $0$ or $1$. |
| **C-10** | **Canonical $\mathfrak{sl}_2(\mathbb{Z})$ basis** | $H = \begin{pmatrix}1 & 0 \\ 0 & -1\end{pmatrix}$, $E = \begin{pmatrix}0 & 1 \\ 0 & 0\end{pmatrix}$, $F = \begin{pmatrix}0 & 0 \\ 1 & 0\end{pmatrix}$, satisfying $[H, E] = 2E$, $[H, F] = -2F$, $[E, F] = H$. | Standard Chevalley basis of $\mathfrak{sl}_2(\mathbb{Z})$ | Standard in Erdmann–Wildon; provides an immediate non-nilpotent contrast to $K_2$ with small integer entries. |

---

## 2. Explicit Auditor Judgment Calls (LaTeX $\leftrightarrow$ Code Mapping)

Per MESHUGAH-1.1 Article IV.2, the following representation mappings between prose/LaTeX and Python code are declared explicitly and open to challenge:

1. **Matrix row/column indexing (`IntMat`):** In mathematical prose (Modules 0–1), $3 \times 3$ and $2 \times 2$ matrices are displayed visually as grids (and $E_{12}$ means row 1, column 2 in 1-based notation inside this convention map only). In `liezero.IntMat`, `M.rows` is a tuple of tuples stored in Python's standard 0-based row-major order (`M[0, 1]` is top-row, second-column). Learners construct matrices from literal nested lists of integers (e.g., `IntMat([[0, 1, 0], [0, 0, 0], [0, 0, 0]])`), so 0-based matrix indices are never required in Modules 0–1.
2. **Column vectors in Module 0–1:** A 3D state vector $(x, y, z)^\top \in \mathbb{Z}^3$ is represented as a $3 \times 1$ `IntMat([[x], [y], [z]])` (or returned via `apply(M, (x, y, z))` on plain integer tuples `(x, y, z)` in Module 0 so beginners do not have to write nested column brackets before matrices are introduced in Module 1).
3. **Strict integer guard:** `IntMat` explicitly rejects `bool` and `float` inputs (raising `TypeError`) because in Python `isinstance(True, int)` is `True` and `float` violates **C-01**.

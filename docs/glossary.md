# Course Glossary

Every mathematical term introduced in *Lie Algebras from Zero* is listed below alongside the module where it first appears, **why it exists** (the Motivation "Why"), and a plain-English definition. First uses in lessons link directly to the anchor IDs below.

---

## Module 0: Why symmetry?

### <a id="symmetry"></a>symmetry
- **Why it exists:** Lets us study transformations that preserve an object's shape or structure without changing what the object is.
- **Definition:** A move or transformation that leaves an object's essential shape or structure intact (for example, turning a book by $90^\circ$ without bending or tearing it).

### <a id="composition"></a>composition
- **Why it exists:** Lets us combine two moves one after another into a single combined move.
- **Definition:** Doing one transformation and then immediately doing a second transformation. Order matters: doing $B$ then $A$ can give a different result from doing $A$ then $B$.

### <a id="commute"></a>commute
- **Why it exists:** Tells us whether the order in which we apply two moves changes the final outcome.
- **Definition:** Two moves *commute* when doing $A$ then $B$ ends in the exact same state as doing $B$ then $A$. If the two orders disagree, they fail to commute.

### <a id="bracket"></a>bracket
- **Why it exists:** Captures the exact leftover created when two infinitesimal moves fail to commute, turning order-sensitivity into a concrete calculation.
- **Definition:** Written $[A, B]$, the operation that measures the leftover difference between composing $A$ and $B$ in the two possible orders: $[A, B] = A B - B A$.

### <a id="exact-integer-arithmetic"></a>exact integer arithmetic
- **Why it exists:** Eliminates floating-point rounding errors so a zero leftover is genuinely zero, never `1e-16`.
- **Definition:** Computing exclusively with whole numbers ($\dots, -2, -1, 0, 1, 2, \dots$) without decimal approximations.

---

## Module 1: Matrices as actions, commutators, and your first graph

### <a id="vector"></a>vector
- **Why it exists:** Packages a list of numbers (like a point's $x, y, z$ coordinates) into one object that an action can move.
- **Definition:** An ordered list of numbers representing a state or position, such as $(x, y, z)$, written as a column when a matrix acts on it.

### <a id="matrix"></a>matrix
- **Why it exists:** Turns a linear action (like a rotation, shear, or shift) into a concrete grid of numbers we can multiply and subtract.
- **Definition:** A rectangular grid of numbers that encodes a rule for transforming one vector into another.

### <a id="matrix-multiplication"></a>matrix multiplication
- **Why it exists:** Computes the single matrix representing two actions done one after another.
- **Definition:** The operation $A B$ whose action on any vector $v$ equals applying $B$ first and then $A$: $(A B) v = A(B v)$.

### <a id="commutator"></a>commutator
- **Why it exists:** Measures exactly how badly two matrices fail to commute: it is zero if and only if $A B = B A$.
- **Definition:** For two square matrices $A$ and $B$ of the same size, the matrix $[A, B] = A B - B A$.

### <a id="strictly-upper-triangular"></a>strictly upper-triangular
- **Why it exists:** Produces actions that always step forward and eventually die out to zero, giving our simplest non-commutative algebra.
- **Definition:** A square matrix whose entries on and below the main diagonal are all $0$; only entries strictly above the diagonal can be nonzero.

### <a id="graph"></a>graph
- **Why it exists:** Gives a visual blueprint (dots and connecting lines) whose connections encode which basis moves have a nonzero commutator.
- **Definition:** A collection of dots (vertices) together with lines (edges) connecting pairs of distinct vertices.

### <a id="heisenberg-algebra"></a>Heisenberg algebra
- **Why it exists:** Our running benchmark example: the simplest non-commutative algebra where the leftover $[X, Y] = Z$ commutes with everything.
- **Definition:** The 3-dimensional algebra spanned by $3 \times 3$ strictly upper-triangular matrices $X, Y, Z$ with $[X, Y] = Z$ and $[X, Z] = [Y, Z] = 0$; also the graph Lie algebra of a single edge $K_2$.

### <a id="sl2"></a>$\mathfrak{sl}_2$ (`sl_2`)
- **Why it exists:** Provides an immediate contrast to Heisenberg: taking repeated commutators here never dies out to zero.
- **Definition:** The 3-dimensional algebra of $2 \times 2$ matrices with diagonal entries summing to zero (trace $0$), spanned by $H, E, F$ with $[H, E] = 2E$, $[H, F] = -2F$, and $[E, F] = H$.

---

## Module 2: What a Lie algebra is

### <a id="lie-algebra"></a>Lie algebra
- **Why it exists:** Extracts the three minimal rules (bilinearity, strict alternation, Jacobi) that any consistent commutator system must obey.
- **Definition:** A collection of vectors (over $\mathbb{Z}$ or a field such as $\mathbb{F}_2$) equipped with a bilinear bracket satisfying $[x, x] = 0$ and the Jacobi identity.

### <a id="bilinearity"></a>bilinearity
- **Why it exists:** Lets you break any bracket of combined moves into brackets of the basic building blocks.
- **Definition:** The bracket respects addition and integer scaling in both slots: $[a x + b y, z] = a [x, z] + b [y, z]$ and similarly in the second slot.

### <a id="strict-alternation"></a>strict alternation
- **Why it exists:** Forces every element to have zero bracket with itself even in mod-2 arithmetic where $+1$ and $-1$ are identical.
- **Definition:** The axiom $[x, x] = 0$ for every element $x$ (which automatically implies $[x, y] = -[y, x]$).

### <a id="jacobi-identity"></a>Jacobi identity
- **Why it exists:** Guarantees that bracket leftovers remain consistent when combining three moves, preventing contradictory multiplication tables.
- **Definition:** The cyclic balance rule $[x, [y, z]] + [y, [z, x]] + [z, [x, y]] = 0$ for all elements $x, y, z$.

### <a id="mod-2"></a>$\mathbb{F}_2$ (`mod 2`)
- **Why it exists:** Exposes hidden sign traps (because $1 + 1 = 0$ means $+1 = -1$) and reveals where even factors like $2E$ suddenly vanish.
- **Definition:** Exact clock arithmetic with only two numbers, $0$ and $1$, where $1 + 1 = 0$.

---

## Module 3: Subalgebras, ideals, quotients, and the center

### <a id="subalgebra"></a>subalgebra
- **Why it exists:** Captures a self-contained smaller pocket of moves inside a larger algebra whose brackets never leave that pocket.
- **Definition:** A linear subset $S$ such that $[x, y] \in S$ whenever both $x, y \in S$.

### <a id="ideal"></a>ideal
- **Why it exists:** Identifies the exact sub-parts you can safely collapse to zero without breaking the bracket table.
- **Definition:** A linear subset $I$ that absorbs brackets from the entire algebra: $[x, y] \in I$ whenever $x$ is anywhere in the algebra and $y \in I$.

### <a id="quotient"></a>quotient
- **Why it exists:** Simplifies a big algebra into a smaller shadow algebra by declaring every element of an ideal to be $0$.
- **Definition:** The new algebra $\mathfrak{g}/I$ obtained by collapsing an ideal $I$ to $0$; well-defined precisely because $I$ absorbs all external brackets.

### <a id="center"></a>center
- **Why it exists:** Collects the invisible elements that commute with every single move in the algebra.
- **Definition:** Written $\mathfrak{z}(\mathfrak{g})$, the set of all elements $z$ such that $[z, x] = 0$ for every $x \in \mathfrak{g}$. Always an ideal.

---

## Module 4: Derived and lower central series

### <a id="derived-series"></a>derived series
- **Why it exists:** Measures whether taking brackets of brackets (shrinking both inputs together) eventually collapses an algebra to zero.
- **Definition:** The descending chain $\mathfrak{g}^{(0)} = \mathfrak{g}$, $\mathfrak{g}^{(k+1)} = [\mathfrak{g}^{(k)}, \mathfrak{g}^{(k)}]$.

### <a id="lower-central-series"></a>lower central series
- **Why it exists:** A stricter ruler than the derived series: keeps bracketing with the entire algebra $\mathfrak{g}$ at every step to count how many steps until every nested bracket vanishes.
- **Definition:** The descending chain $\mathfrak{g}^0 = \mathfrak{g}$, $\mathfrak{g}^{k+1} = [\mathfrak{g}, \mathfrak{g}^k]$.

### <a id="solvable"></a>solvable
- **Why it exists:** Captures algebras (like `span(H, E)`) that die to zero under the derived series even when the stricter lower central series stays stuck.
- **Definition:** A Lie algebra whose derived series reaches $\{0\}$ after finitely many steps.

### <a id="nilpotent"></a>nilpotent
- **Why it exists:** Measures whether repeated brackets with the entire algebra eventually collapse to zero — and at 2 steps makes the Jacobi identity automatic.
- **Definition:** A Lie algebra whose lower central series reaches $\{0\}$ after finitely many steps. When $[\mathfrak{g}, [\mathfrak{g}, \mathfrak{g}]] = 0$ (and $[\mathfrak{g}, \mathfrak{g}] \neq 0$), it is 2-step nilpotent.

---

## Module 5: Graph Lie algebras

### <a id="graph-lie-algebra"></a>graph Lie algebra
- **Why it exists:** Turns any simple graph $G$ into a 2-step nilpotent Lie algebra $\mathfrak{n}_G$ over $\mathbb{Z}$ whose algebraic invariants mirror the graph's combinatorics.
- **Definition:** The 2-step nilpotent Lie algebra $\mathfrak{n}_G$ on 0-based vertices $\{v_0, \dots, v_{n-1}\}$ and oriented edges $\{e_{u,v} : u < v\}$ with $[v_u, v_v] = +e_{u,v}$.

### <a id="isolated-vertex"></a>isolated vertex
- **Why it exists:** Shows up directly in the algebra as an extra central vertex direction commuting with everything.
- **Definition:** A vertex with no edges touching it (degree 0).

### <a id="connected-component"></a>connected component
- **Why it exists:** Splits $\mathfrak{n}_G$ cleanly into independent non-interacting direct summands whose brackets never mix.
- **Definition:** A maximal piece of a graph in which every pair of vertices is joined by a path of edges.

### <a id="triangle"></a>triangle
- **Why it exists:** The smallest closed cycle (3 pairwise connected vertices); in later modules, triangles drive extra algebraic structure and obstructions.
- **Definition:** Three distinct vertices $(a, b, c)$ with all three edges $\{a, b\}, \{a, c\}, \{b, c\}$ present.

---

## Upcoming Modules (Modules 6–8, reserved anchors)

- **Module 6:** <a id="derivation"></a>derivation, <a id="vicinal-preorder"></a>vicinal preorder
- **Module 7:** <a id="cohomology"></a>cohomology
- **Module 8:** <a id="smith-normal-form"></a>Smith Normal Form

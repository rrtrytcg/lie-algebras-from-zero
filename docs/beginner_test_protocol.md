# Beginner Testing Protocol & Observation Sheet (Section 9)

This sheet implements Section 9 of the Course Design Spec (v0.2) and MESHUGAH-1.1-PED. A prototype module stays in `INCOMPLETE AUDIT (NO P0 FOUND)` until at least one **no-background learner** completes it and passes the two-part Motivation "Why" rubric below.

---

## 1. Tester Profile (Record Before Starting)

- **Tester ID:** `T-___` (pseudonym / anonymous code)
- **Date & Runtime:** `YYYY-MM-DD` / `[JupyterLite browser | local notebook]`
- **Math Background Bucket:**
  - [ ] **No-background** (no university linear algebra or abstract algebra — decisive for Core Track gate)
  - [ ] **Some mathematics** (STEM undergrad / linear algebra — secondary calibration)
- **Prior Python Experience:** `[none | basic | comfortable]`

---

## 2. Live Observation Rules (For the Facilitator)

1. **Observe, do not coach.** Do not answer conceptual questions while the tester is working unless a pure technical UI snag blocks progress.
2. **Log friction timestamps:** Note the exact section/cell where the tester stalls, re-reads a paragraph, scrolls back, or gets a green auto-grader check for the wrong reason.
3. **Separate the two outcomes:** Record exercise completion and the Motivation "Why" check independently. Passing every exercise while failing the Motivation "Why" rubric is a **module failure**.

### Friction Log

| Timestamp | Module & Cell/Section | Observed Event (stall / re-read / wrong guess / lucky guess) | Notes |
|---|---|---|---|
| | | | |
| | | | |

---

## 3. Two-Part Motivation "Why" Rubric (Pass Requires BOTH Parts in Plain Language)

Ask the tester to close the notebook and answer in their own words (no formulas required):

### Module 0: Why symmetry?
- **(a) What broke or went missing without this tool?**
  - *Pass criterion:* Recognizes that reversing the order of two 3D rotations gives a different orientation (order matters / rotations do not commute), so simply listing the moves is not enough.
  - *Verbatim learner response:* `...`
- **(b) What job does this tool do when we turn it on?**
  - *Pass criterion:* Explains that the bracket $[A, B]$ captures the exact leftover difference between the two orders (and gives a concrete third move measuring how they fail to commute).
  - *Verbatim learner response:* `...`
- **Module 0 Verdict:** `[ ] PASS  [ ] FAIL (rebuild required)`

### Module 1: Matrices as actions, commutators, and your first graph
- **(a) What broke or went missing without this tool?**
  - *Pass criterion:* Recognizes that checking whether two actions commute on individual states is piecemeal and that two non-commuting algebras (like Heisenberg/$K_2$ vs. $\mathfrak{sl}_2$) behave completely differently when you keep taking leftovers.
  - *Verbatim learner response:* `...`
- **(b) What job does this tool do when we turn it on?**
  - *Pass criterion:* Explains that matrices encode actions as grids we can multiply in either order, the commutator $AB - BA$ turns "failure to commute" into one exact calculation, and a graph picture ($K_2$) encodes which moves interact to produce a new leftover.
  - *Verbatim learner response:* `...`
- **Module 1 Verdict:** `[ ] PASS  [ ] FAIL (rebuild required)`

### Module 2: What a Lie algebra is
- **(a) What broke or went missing without this tool?**
  - *Pass criterion:* Recognizes that arbitrary bracket tables can contradict themselves (and that `[x, y] = -[y, x]` fails to stop `[x, x] != 0` in mod-2 arithmetic).
  - *Verbatim learner response:* `...`
- **(b) What job does this tool do when we turn it on?**
  - *Pass criterion:* Explains that bilinearity, strict alternation `[x, x] = 0`, and the Jacobi balance rule are the exact minimal consistency filter separating valid symmetry brackets from broken tables.
  - *Verbatim learner response:* `...`
- **Module 2 Verdict:** `[ ] PASS  [ ] FAIL (rebuild required)`

### Module 3: Subalgebras, ideals, quotients, and the center
- **(a) What broke or went missing without this tool?**
  - *Pass criterion:* Recognizes that trying to collapse an ordinary subalgebra (like `{H, E}` in `sl_2`) to zero breaks the multiplication table when outside elements bracket into it and leak back out.
  - *Verbatim learner response:* `...`
- **(b) What job does this tool do when we turn it on?**
  - *Pass criterion:* Explains that ideals absorb outside brackets so collapsing them produces a clean smaller quotient algebra, and the center isolates the invisible elements that commute with everything.
  - *Verbatim learner response:* `...`
- **Module 3 Verdict:** `[ ] PASS  [ ] FAIL (rebuild required)`

### Module 4: Derived and lower central series
- **(a) What broke or went missing without this tool?**
  - *Pass criterion:* Recognizes that "commutes vs. doesn't commute" is too coarse — algebras like `K_2`, `B_2 = span(H, E)`, and `sl_2` all fail to commute yet behave completely differently when you take repeated brackets.
  - *Verbatim learner response:* `...`
- **(b) What job does this tool do when we turn it on?**
  - *Pass criterion:* Explains that the derived series and lower central series act as two rulers measuring how fast repeated brackets collapse to zero (separating nilpotent `K_2` from merely solvable `B_2` and forever-alive `sl_2`), and why 2-step nilpotent algebras make Jacobi automatic (`0 + 0 + 0 = 0`).
  - *Verbatim learner response:* `...`
- **Module 4 Verdict:** `[ ] PASS  [ ] FAIL (rebuild required)`

### Module 5: Graph Lie algebras
- **(a) What broke or went missing without this tool?**
  - *Pass criterion:* Recognizes that hand-crafting big matrix families and checking Jacobi for every new example does not scale.
  - *Verbatim learner response:* `...`
- **(b) What job does this tool do when we turn it on?**
  - *Pass criterion:* Explains that the graph-to-algebra rule `G -> n_G` turns any simple graph (using 0-based `0..n-1` labels) into a guaranteed valid 2-step nilpotent Lie algebra where isolated vertices, connected components, and triangles can be read directly off the picture.
  - *Verbatim learner response:* `...`
- **Module 5 Verdict:** `[ ] PASS  [ ] FAIL (rebuild required)`

### Module 6: Derivations (symmetries of the bracket)
- **(a) What broke or went missing without this tool?**
  - *Pass criterion:* Recognizes that arbitrary linear transformations / coordinate mixings smash the multiplication table of an algebra (breaking `[x, y]` into wrong outputs), so we need a test for which infinitesimal moves preserve the bracket.
  - *Verbatim learner response:* `...`
- **(b) What job does this tool do when we turn it on?**
  - *Pass criterion:* Explains that derivations capture the exact infinitesimal symmetries that respect the bracket table, and for a graph Lie algebra `n_G`, the vicinal preorder (`N(w) subseteq N[u]`) lets us read the vertex symmetries straight off the graph's neighborhoods.
  - *Verbatim learner response:* `...`
- **Module 6 Verdict:** `[ ] PASS  [ ] FAIL (rebuild required)`

### Module 7: Nearby algebras and obstructions ($H^2_{\mathrm{CE}}$)
- **(a) What broke or went missing without this tool?**
  - *Pass criterion:* Recognizes that when you tweak a multiplication table, most valid-looking tweaks are just fake coordinate relabelings (costumes of the exact same algebra), while other tweaks break the Jacobi identity.
  - *Verbatim learner response:* `...`
- **(b) What job does this tool do when we turn it on?**
  - *Pass criterion:* Explains that `H^2_CE` (cocycles modulo coboundaries) filters out both Jacobi-breaking tweaks and fake coordinate relabelings to count only genuinely new nearby algebras — and exposes special primes (`p = 2, 3`) where extra nearby algebras suddenly appear.
  - *Verbatim learner response:* `...`
- **Module 7 Verdict:** `[ ] PASS  [ ] FAIL (rebuild required)`

### Module 8: Rigidity, integral lattices, and the $k = 3$ frontier
- **(a) What broke or went missing without this tool?**
  - *Pass criterion:* Recognizes that working only over fractions (`Q`) erases whole-number divisibility factors (`2`, `3`), hiding why modular jumps happen at `p = 2` and `p = 3` — and that 2-dot graphs only capture pairwise brackets.
  - *Verbatim learner response:* `...`
- **(b) What job does this tool do when we turn it on?**
  - *Pass criterion:* Explains that exact integral lattices and Smith Normal Form (SNF) expose torsion primes directly on the diagonal without fractions, identify which algebras are rigid, and generalize naturally from 2-dot edges to 3-dot hyperedges at the open `k = 3` frontier.
  - *Verbatim learner response:* `...`
- **Module 8 Verdict:** `[ ] PASS  [ ] FAIL (rebuild required)`

---

## 4. Recording Results Back Into `certificate.yaml`

After the session, record the honest sampled count in each module's `certificate.yaml`:

```yaml
learner_tests: "1 learner (no-background), completed: 1/1, motivation_why_passed: 1/1"
```

If a no-background tester fails the Motivation "Why" rubric, **do not patch around it** — redesign the motivating failure in the module and re-test with a fresh learner.

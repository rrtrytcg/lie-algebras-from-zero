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

---

## 4. Recording Results Back Into `certificate.yaml`

After the session, record the honest sampled count in each module's `certificate.yaml`:

```yaml
learner_tests: "1 learner (no-background), completed: 1/1, motivation_why_passed: 1/1"
```

If a no-background tester fails the Motivation "Why" rubric, **do not patch around it** — redesign the motivating failure in the module and re-test with a fresh learner.

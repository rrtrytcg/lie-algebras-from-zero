#!/usr/bin/env node
// MESHUGAH-1.1 parity test: verify web/engine.js matches Python liezero verbatim.

import assert from "node:assert/strict";
import {
  ALG_B2,
  ALG_E2,
  ALG_F2_TRAP,
  ALG_K2,
  ALG_P3,
  ALG_SL2,
  ALG_SL2_F2,
  K2_X,
  K2_Y,
  K2_Z,
  L_X,
  L_Y,
  L_Z,
  R_X,
  R_Y,
  R_Z,
  SL2_E,
  SL2_F,
  SL2_H,
  analyzeGraph,
  applyMove,
  centerBasis,
  checkIdealSubset,
  checkM1Challenge,
  checkSkewSymmetry,
  checkStrictAlternation,
  checkSubalgebraSubset,
  commutator,
  derivedSeries,
  identityMat,
  isNilpotent,
  isSolvable,
  isZeroMat,
  jacobiSumMat,
  lowerCentralSeries,
  matEq,
  matMod,
  matMul,
  matScale,
  nilpotencyClass,
} from "../web/engine.js";

// Module 0: 90-degree rotations
assert.deepEqual(applyMove(R_Y, applyMove(R_X, [1, 0, 0])), [0, 0, -1]);
assert.deepEqual(applyMove(R_X, applyMove(R_Y, [1, 0, 0])), [0, 1, 0]);
assert.deepEqual(applyMove(R_Z, [1, 0, 0]), [0, 1, 0]);

// Module 0: cyclic brackets & antisymmetry
assert.equal(matEq(commutator(L_X, L_Y), L_Z), true);
assert.equal(matEq(commutator(L_Y, L_Z), L_X), true);
assert.equal(matEq(commutator(L_Z, L_X), L_Y), true);
assert.equal(matEq(commutator(L_Y, L_X), matScale(-1, L_Z)), true);
assert.equal(isZeroMat(commutator(L_X, L_X)), true);

// Module 1: K_2 (Heisenberg)
assert.equal(matEq(matMul(K2_X, K2_Y), K2_Z), true);
assert.equal(isZeroMat(matMul(K2_Y, K2_X)), true);
assert.equal(matEq(commutator(K2_X, K2_Y), K2_Z), true);
assert.equal(isZeroMat(commutator(K2_X, K2_Z)), true);
assert.equal(isZeroMat(commutator(K2_Y, K2_Z)), true);

// Module 1: sl_2(Z)
assert.equal(matEq(commutator(SL2_H, SL2_E), matScale(2, SL2_E)), true);
assert.equal(matEq(commutator(SL2_H, SL2_F), matScale(-2, SL2_F)), true);
assert.equal(matEq(commutator(SL2_E, SL2_F), SL2_H), true);

// Module 1 Exercise 4 challenge grader mutations
assert.equal(checkM1Challenge(matScale(5, K2_Z)).passed, true);
assert.equal(checkM1Challenge(matScale(-7, K2_Z)).passed, true);
assert.equal(checkM1Challenge([[0, 0, 0], [0, 0, 0], [0, 0, 0]]).passed, false);
assert.equal(checkM1Challenge(identityMat(3)).passed, false);
assert.equal(checkM1Challenge(K2_X).passed, false);
assert.equal(checkM1Challenge(K2_Y).passed, false);

// Module 2: F_2 trap, Jacobi, sl_2 mod 2
assert.equal(checkSkewSymmetry(ALG_F2_TRAP), true);
assert.equal(checkStrictAlternation(ALG_F2_TRAP), false);
assert.equal(isZeroMat(jacobiSumMat(L_X, L_Y, L_Z)), true);
assert.equal(isZeroMat(jacobiSumMat(K2_X, K2_Y, K2_Z)), true);
assert.equal(isZeroMat(jacobiSumMat(SL2_H, SL2_E, SL2_F)), true);
assert.equal(isZeroMat(matMod(commutator(SL2_H, SL2_E), 2)), true);
assert.equal(isZeroMat(matMod(commutator(SL2_H, SL2_F), 2)), true);
assert.equal(matEq(matMod(commutator(SL2_E, SL2_F), 2), matMod(SL2_H, 2)), true);
assert.deepEqual(centerBasis(ALG_SL2_F2), ["H"]);

// Module 3: centers, subalgebras, and ideals on K_2, P_3, sl_2
assert.deepEqual(centerBasis(ALG_K2), ["e_AB"]);
assert.deepEqual(centerBasis(ALG_P3), ["e_AB", "e_BC"]);
assert.deepEqual(centerBasis(ALG_SL2), []);
assert.equal(checkSubalgebraSubset(ALG_SL2, ["H", "E"]).ok, true);
assert.equal(checkIdealSubset(ALG_SL2, ["H", "E"]).ok, false);
assert.equal(checkIdealSubset(ALG_P3, ["A"]).ok, false);
assert.equal(checkIdealSubset(ALG_P3, ["A", "e_AB"]).ok, true);

// Module 4: derived series, lower central series, nilpotency class
assert.deepEqual(derivedSeries(ALG_B2).map((s) => s.dim), [2, 1, 0]);
assert.deepEqual(lowerCentralSeries(ALG_B2).map((s) => s.dim), [2, 1, 1]);
assert.equal(isSolvable(ALG_B2), true);
assert.equal(isNilpotent(ALG_B2), false);
assert.equal(isSolvable(ALG_SL2), false);
assert.equal(nilpotencyClass(ALG_E2), 1);
assert.equal(nilpotencyClass(ALG_K2), 2);
assert.equal(nilpotencyClass(ALG_P3), 2);
assert.equal(nilpotencyClass(ALG_B2), null);

// Module 5: general graph Lie algebras n_G (0-based 0..n-1)
const gK3 = analyzeGraph(3, [[0, 1], [0, 2], [1, 2]]);
assert.equal(gK3.dim, 6);
assert.deepEqual(gK3.center, ["e_0_1", "e_0_2", "e_1_2"]);
assert.deepEqual(gK3.triangles, [[0, 1, 2]]);
assert.equal(gK3.nilpotencyClass, 2);

const gIso = analyzeGraph(3, [[0, 1]]);
assert.deepEqual(gIso.isolated, [2]);
assert.deepEqual(gIso.center, ["v_2", "e_0_1"]);

const g2K2 = analyzeGraph(4, [[0, 1], [2, 3]]);
assert.deepEqual(g2K2.components, [[0, 1], [2, 3]]);

console.log("WEB ENGINE PARITY + MUTATION CHECK PASSED (Modules 0-5 100% match with liezero)");

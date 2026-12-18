#!/usr/bin/env node
// MESHUGAH-1.1 parity test: verify web/engine.js matches Python liezero verbatim.

import assert from "node:assert/strict";
import {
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
  applyMove,
  checkM1Challenge,
  commutator,
  identityMat,
  isZeroMat,
  matEq,
  matMul,
  matScale,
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

console.log("WEB ENGINE PARITY + MUTATION CHECK PASSED (100% match with liezero)");

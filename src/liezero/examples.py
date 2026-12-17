"""Canonical exact-integer examples for Modules 0 and 1 (Conventions C-06, C-09, C-10)."""

from __future__ import annotations

from .exact_mat import IntMat

# ---------------------------------------------------------------------------
# Module 0: 90-degree right-handed rotations in SO_3(Z) and infinitesimal
# rotation generators L_x, L_y, L_z in so_3(Z) (Convention C-06).
# ---------------------------------------------------------------------------

R_x = IntMat([
    [1, 0, 0],
    [0, 0, -1],
    [0, 1, 0],
])

R_y = IntMat([
    [0, 0, 1],
    [0, 1, 0],
    [-1, 0, 0],
])

R_z = IntMat([
    [0, -1, 0],
    [1, 0, 0],
    [0, 0, 1],
])

L_x = IntMat([
    [0, 0, 0],
    [0, 0, -1],
    [0, 1, 0],
])

L_y = IntMat([
    [0, 0, 1],
    [0, 0, 0],
    [-1, 0, 0],
])

L_z = IntMat([
    [0, -1, 0],
    [1, 0, 0],
    [0, 0, 0],
])

# ---------------------------------------------------------------------------
# Module 1: Heisenberg algebra = graph Lie algebra of K_2 (Convention C-09).
# Vertices A < B map to K2_X, K2_Y; oriented edge AB maps to K2_Z.
# ---------------------------------------------------------------------------

K2_X = IntMat([
    [0, 1, 0],
    [0, 0, 0],
    [0, 0, 0],
])

K2_Y = IntMat([
    [0, 0, 0],
    [0, 0, 1],
    [0, 0, 0],
])

K2_Z = IntMat([
    [0, 0, 1],
    [0, 0, 0],
    [0, 0, 0],
])

# ---------------------------------------------------------------------------
# Module 1: sl_2(Z) contrast (Convention C-10).
# ---------------------------------------------------------------------------

SL2_H = IntMat([
    [1, 0],
    [0, -1],
])

SL2_E = IntMat([
    [0, 1],
    [0, 0],
])

SL2_F = IntMat([
    [0, 0],
    [1, 0],
])

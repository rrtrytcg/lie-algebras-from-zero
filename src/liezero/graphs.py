"""General Dani-Mainkar graph Lie algebras n_G over Z (0-based Fin n indexing).

Follows Convention C-07 and C-08 verbatim (matching Papers 1-4 and Lean 4
`GraphLie/LieAlgebra.lean`):
  - Vertices are 0, 1, ..., n-1.
  - Oriented edges are pairs (u, v) with 0 <= u < v < n.
  - Basis of n_G is (v_0, ..., v_{n-1}, e_{u1,v1}, ...).
  - [v_u, v_v] = +e_{u,v} for u < v and {u, v} in E; all other brackets are 0.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Iterable, Sequence

from .algebras import BasisAlgebra, _build_from_skew_pairs
from .exact_mat import _require_int


@dataclass(frozen=True)
class SimpleGraph:
    """Simple undirected graph on 0-based vertices {0, ..., n-1}."""

    n: int
    edges: tuple[tuple[int, int], ...]

    @property
    def num_edges(self) -> int:
        return len(self.edges)

    def neighbors(self, u: int) -> tuple[int, ...]:
        u_int = _require_int(u, context="vertex")
        if not (0 <= u_int < self.n):
            raise ValueError(f"Vertex {u_int} out of range 0..{self.n - 1}.")
        out: list[int] = []
        for a, b in self.edges:
            if a == u_int:
                out.append(b)
            elif b == u_int:
                out.append(a)
        return tuple(sorted(out))

    def isolated_vertices(self) -> tuple[int, ...]:
        touched = {v for e in self.edges for v in e}
        return tuple(u for u in range(self.n) if u not in touched)

    def connected_components(self) -> tuple[tuple[int, ...], ...]:
        adj: dict[int, set[int]] = {u: set() for u in range(self.n)}
        for a, b in self.edges:
            adj[a].add(b)
            adj[b].add(a)
        seen: set[int] = set()
        comps: list[tuple[int, ...]] = []
        for start in range(self.n):
            if start in seen:
                continue
            stack = [start]
            comp: list[int] = []
            seen.add(start)
            while stack:
                cur = stack.pop()
                comp.append(cur)
                for nxt in adj[cur]:
                    if nxt not in seen:
                        seen.add(nxt)
                        stack.append(nxt)
            comps.append(tuple(sorted(comp)))
        return tuple(comps)

    def triangles(self) -> tuple[tuple[int, int, int], ...]:
        edge_set = set(self.edges)
        tris: list[tuple[int, int, int]] = []
        for a in range(self.n):
            for b in range(a + 1, self.n):
                if (a, b) not in edge_set:
                    continue
                for c in range(b + 1, self.n):
                    if (a, c) in edge_set and (b, c) in edge_set:
                        tris.append((a, b, c))
        return tuple(tris)


def make_graph(n: int, edges: Iterable[Sequence[int]]) -> SimpleGraph:
    """Build a canonical SimpleGraph on {0, ..., n-1}, orienting edges u < v."""
    n_int = _require_int(n, context="vertex count n")
    if n_int < 0:
        raise ValueError(f"Vertex count n must be >= 0; got {n_int}.")
    canonical: set[tuple[int, int]] = set()
    for pair in edges:
        if len(pair) != 2:
            raise ValueError(f"Each edge must be a pair (u, v); got {pair!r}.")
        u = _require_int(pair[0], context="edge endpoint u")
        v = _require_int(pair[1], context="edge endpoint v")
        if not (0 <= u < n_int and 0 <= v < n_int):
            raise ValueError(f"Edge ({u}, {v}) out of range 0..{n_int - 1}.")
        if u == v:
            raise ValueError(f"Self-loop ({u}, {u}) not allowed in a simple graph.")
        canonical.add((u, v) if u < v else (v, u))
    return SimpleGraph(n=n_int, edges=tuple(sorted(canonical)))


def from_graph(
    n: int,
    edges: Iterable[Sequence[int]],
    name: str | None = None,
) -> BasisAlgebra:
    """Construct the Dani-Mainkar graph Lie algebra n_G over Z (0-based 0..n-1)."""
    g = make_graph(n, edges)
    v_names = [f"v_{u}" for u in range(g.n)]
    e_names = [f"e_{u}_{v}" for u, v in g.edges]
    pairs = {
        (f"v_{u}", f"v_{v}"): {f"e_{u}_{v}": 1}
        for u, v in g.edges
    }
    label = name or f"n_G (|V|={g.n}, |E|={g.num_edges})"
    return _build_from_skew_pairs(label, [*v_names, *e_names], pairs)


def graph_center_basis(g: SimpleGraph) -> tuple[str, ...]:
    """Read the center z(n_G) = V^iso (+) E directly off the graph (Paper 1 Prop. 2.2)."""
    iso = [f"v_{u}" for u in g.isolated_vertices()]
    ed = [f"e_{u}_{v}" for u, v in g.edges]
    return tuple(iso + ed)

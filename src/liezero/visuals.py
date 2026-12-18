"""Zero-dependency inline SVG/HTML visualizers for Lie Algebras from Zero.

Designed for instant rendering inside JupyterLite (Pyodide) with zero external
plotting libraries. All 3D book orientations are computed directly from the
exact integer rotation matrices R_x, R_y, R_z via painter's-algorithm face sorting.
"""

from __future__ import annotations

from html import escape
from typing import Sequence

from .exact_mat import IntMat, apply_move, identity_mat
from .examples import K2_X, K2_Y, K2_Z, R_x, R_y, R_z

_MOVE_MAP: dict[str, IntMat] = {
    "R_x": R_x,
    "R_y": R_y,
    "R_z": R_z,
}


class VisualHTML:
    """Rich HTML/SVG display object for Jupyter / JupyterLite notebooks."""

    def __init__(self, html: str, summary: str = "") -> None:
        self._html = html
        self._summary = summary

    def _repr_html_(self) -> str:
        return self._html

    def __str__(self) -> str:
        return self._summary or "<VisualHTML>"

    def __repr__(self) -> str:
        return f"VisualHTML({self._summary!r})"


# ---------------------------------------------------------------------------
# Exact-geometry 3D isometric book renderer (Module 0)
# ---------------------------------------------------------------------------

# Isometric projection: +x goes right-down, +y goes right-up (away), +z goes straight up.
def _project_iso(pt: tuple[float, float, float], cx: float, cy: float, scale: float) -> tuple[float, float]:
    x, y, z = pt
    sx = cx + scale * (0.866 * x + 0.55 * y)
    sy = cy + scale * (0.38 * x - 0.52 * y - 0.92 * z)
    return (sx, sy)


def _view_depth(pt: tuple[float, float, float]) -> float:
    """Depth along viewer sightline (larger = closer to viewer)."""
    x, y, z = pt
    # Viewer sits in (+x, -y, +z) octant looking toward origin
    return 0.45 * x - 0.80 * y + 0.39 * z


def _transform_float(mat: IntMat, pt: tuple[float, float, float]) -> tuple[float, float, float]:
    x, y, z = pt
    return (
        mat[0, 0] * x + mat[0, 1] * y + mat[0, 2] * z,
        mat[1, 0] * x + mat[1, 1] * y + mat[1, 2] * z,
        mat[2, 0] * x + mat[2, 1] * y + mat[2, 2] * z,
    )


def _book_panel_svg(
    orientation: IntMat,
    title: str,
    subtitle: str,
    width: int = 230,
    height: int = 220,
) -> str:
    """Render one exact-orientation 3D book panel as an SVG string."""
    cx, cy, scale = width * 0.48, height * 0.54, 42.0

    # Book half-extents: wider in x (right), taller in y (away), thin in z (up)
    hx, hy, hz = 0.85, 1.10, 0.24
    corners_local = [
        (-hx, -hy, -hz),  # 0
        (hx, -hy, -hz),   # 1
        (hx, hy, -hz),    # 2
        (-hx, hy, -hz),   # 3
        (-hx, -hy, hz),   # 4
        (hx, -hy, hz),    # 5
        (hx, hy, hz),     # 6
        (-hx, hy, hz),    # 7
    ]
    corners = [_transform_float(orientation, c) for c in corners_local]

    # 6 faces: (indices, fill, stroke, label, label_color)
    faces = [
        ((4, 5, 6, 7), "#0f766e", "#115e59", "COVER", "#ffffff"),      # +z front cover
        ((0, 3, 2, 1), "#475569", "#334155", "BACK", "#f8fafc"),       # -z back cover
        ((0, 4, 7, 3), "#d97706", "#92400e", "SPINE", "#ffffff"),      # -x spine (left)
        ((1, 2, 6, 5), "#fef3c7", "#b45309", "PAGES", "#78350f"),      # +x open edge (right)
        ((3, 7, 6, 2), "#e2e8f0", "#64748b", "TOP", "#334155"),        # +y top edge (away)
        ((0, 1, 5, 4), "#cbd5e1", "#64748b", "BTM", "#334155"),        # -y bottom edge (near)
    ]

    # Painter's sort back-to-front by centroid depth
    face_records = []
    for idxs, fill, stroke, label, label_color in faces:
        pts = [corners[i] for i in idxs]
        centroid = (
            sum(p[0] for p in pts) / 4.0,
            sum(p[1] for p in pts) / 4.0,
            sum(p[2] for p in pts) / 4.0,
        )
        face_records.append((_view_depth(centroid), pts, centroid, fill, stroke, label, label_color))
    face_records.sort(key=lambda r: r[0])

    parts: list[str] = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" '
        f'viewBox="0 0 {width} {height}" style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;">',
        f'<text x="{width/2:.1f}" y="20" text-anchor="middle" font-family="system-ui,sans-serif" '
        f'font-size="13" font-weight="700" fill="#0f172a">{escape(title)}</text>',
        f'<text x="{width/2:.1f}" y="36" text-anchor="middle" font-family="ui-monospace,monospace" '
        f'font-size="11" fill="#475569">{escape(subtitle)}</text>',
    ]

    # Faint table reference axes (+x, +y, +z) in bottom-left corner
    ax_cx, ax_cy = 34.0, height - 30.0
    for vec, col, name in (((1, 0, 0), "#dc2626", "x"), ((0, 1, 0), "#2563eb", "y"), ((0, 0, 1), "#16a34a", "z")):
        ex, ey = _project_iso(vec, ax_cx, ax_cy, 19.0)
        parts.append(
            f'<line x1="{ax_cx:.1f}" y1="{ax_cy:.1f}" x2="{ex:.1f}" y2="{ey:.1f}" '
            f'stroke="{col}" stroke-width="1.8" stroke-linecap="round"/>'
        )
        lx, ly = _project_iso((vec[0] * 1.35, vec[1] * 1.35, vec[2] * 1.35), ax_cx, ax_cy, 19.0)
        parts.append(
            f'<text x="{lx:.1f}" y="{ly + 3:.1f}" text-anchor="middle" font-family="system-ui,sans-serif" '
            f'font-size="10" font-weight="700" fill="{col}">{name}</text>'
        )

    # Draw faces back-to-front
    for _depth, pts, centroid, fill, stroke, label, label_color in face_records:
        poly = " ".join(f"{_project_iso(p, cx, cy, scale)[0]:.1f},{_project_iso(p, cx, cy, scale)[1]:.1f}" for p in pts)
        parts.append(
            f'<polygon points="{poly}" fill="{fill}" stroke="{stroke}" stroke-width="1.6" stroke-linejoin="round"/>'
        )
        # Label the 3 most front-facing polygons cleanly
        if _depth > 0.05:
            lx, ly = _project_iso(centroid, cx, cy, scale)
            parts.append(
                f'<text x="{lx:.1f}" y="{ly + 3.5:.1f}" text-anchor="middle" font-family="system-ui,sans-serif" '
                f'font-size="9.5" font-weight="700" fill="{label_color}">{label}</text>'
            )

    # Draw the tracked arrow originally pointing along +x = (1, 0, 0)
    tracked_int = apply_move(orientation, (1, 0, 0))
    tip = (tracked_int[0] * 1.55, tracked_int[1] * 1.55, tracked_int[2] * 1.55)
    ox, oy = _project_iso((0.0, 0.0, 0.0), cx, cy, scale)
    tx, ty = _project_iso(tip, cx, cy, scale)
    parts.append(
        f'<defs><marker id="arr-{abs(hash((title, subtitle))) % 100000}" viewBox="0 0 10 10" refX="8" refY="5" '
        f'markerWidth="6" markerHeight="6" orient="auto-start-reverse">'
        f'<path d="M 0 1 L 10 5 L 0 9 z" fill="#e11d48"/></marker></defs>'
    )
    mid = abs(hash((title, subtitle))) % 100000
    parts.append(
        f'<line x1="{ox:.1f}" y1="{oy:.1f}" x2="{tx:.1f}" y2="{ty:.1f}" stroke="#e11d48" '
        f'stroke-width="3.2" stroke-linecap="round" marker-end="url(#arr-{mid})"/>'
    )
    parts.append(
        f'<circle cx="{ox:.1f}" cy="{oy:.1f}" r="3.2" fill="#e11d48"/>'
    )
    parts.append(
        f'<text x="{width - 10}" y="{height - 10}" text-anchor="end" font-family="ui-monospace,monospace" '
        f'font-size="11" font-weight="700" fill="#be123c">arrow: {tracked_int}</text>'
    )
    parts.append("</svg>")
    return "\n".join(parts)


def _resolve_moves(moves: Sequence[str | IntMat]) -> list[tuple[str, IntMat]]:
    out: list[tuple[str, IntMat]] = []
    for item in moves:
        if isinstance(item, str):
            if item not in _MOVE_MAP:
                raise ValueError(f"Unknown move name {item!r}; choose from 'R_x', 'R_y', 'R_z'.")
            out.append((item, _MOVE_MAP[item]))
        elif isinstance(item, IntMat):
            if item == R_x:
                out.append(("R_x", R_x))
            elif item == R_y:
                out.append(("R_y", R_y))
            elif item == R_z:
                out.append(("R_z", R_z))
            else:
                out.append(("M", item))
        else:
            raise TypeError(f"Move must be 'R_x', 'R_y', 'R_z', or IntMat; got {type(item).__name__}.")
    return out


def show_book_moves(moves: Sequence[str | IntMat]) -> VisualHTML:
    """Visualize a sequence of 90-degree book rotations step by step as inline SVGs."""
    parsed = _resolve_moves(moves)
    cur = identity_mat(3)
    panels = [_book_panel_svg(cur, "Start", "arrow at (1, 0, 0)")]
    history = ["Start"]
    for idx, (label, mat) in enumerate(parsed, start=1):
        cur = mat @ cur
        history.append(label)
        panels.append(
            _book_panel_svg(
                cur,
                f"Step {idx}: after {label}",
                " -> ".join(history[1:]),
            )
        )
    arrow_html = '<div style="font-size:22px;font-weight:700;color:#64748b;align-self:center;">&rarr;</div>'
    row = arrow_html.join(panels)
    final_vec = apply_move(cur, (1, 0, 0))
    html = (
        '<div style="font-family:system-ui,sans-serif;margin:8px 0;">'
        '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">'
        f"{row}"
        "</div>"
        '<div style="margin-top:6px;font-size:12px;color:#475569;">'
        '<span style="color:#0f766e;font-weight:700;">Teal</span> = front cover &nbsp;|&nbsp; '
        '<span style="color:#d97706;font-weight:700;">Amber</span> = spine &nbsp;|&nbsp; '
        '<span style="color:#e11d48;font-weight:700;">Red arrow</span> = original right-edge direction (1, 0, 0)'
        "</div></div>"
    )
    return VisualHTML(html, summary=f"Book moves {history[1:]} -> final arrow {final_vec}")


def show_book_comparison() -> VisualHTML:
    """Side-by-side 3D book flip comparison: (R_x then R_y) vs (R_y then R_x)."""
    top = show_book_moves(["R_x", "R_y"])._html
    bot = show_book_moves(["R_y", "R_x"])._html
    html = (
        '<div style="font-family:system-ui,sans-serif;border:1px solid #e2e8f0;border-radius:12px;padding:12px;background:#ffffff;">'
        '<div style="font-weight:700;font-size:14px;color:#0f172a;margin-bottom:4px;">'
        "Order 1: do R_x first (around x), then R_y (around y) &rarr; ends at (0, 0, -1)"
        "</div>"
        f"{top}"
        '<hr style="border:none;border-top:1px dashed #cbd5e1;margin:12px 0;"/>'
        '<div style="font-weight:700;font-size:14px;color:#0f172a;margin-bottom:4px;">'
        "Order 2: do R_y first (around y), then R_x (around x) &rarr; ends at (0, 1, 0)"
        "</div>"
        f"{bot}"
        '<div style="margin-top:10px;padding:8px 12px;border-radius:8px;background:#fff1f2;color:#9f1239;font-size:13px;font-weight:600;">'
        "Same two turns, opposite order &rArr; completely different ending orientation! (0, 0, -1) &ne; (0, 1, 0)."
        "</div></div>"
    )
    return VisualHTML(html, summary="Comparison: R_x then R_y -> (0,0,-1) vs R_y then R_x -> (0,1,0)")


def show_cyclic_wheel() -> VisualHTML:
    """Visual cyclic wheel for [L_x, L_y] = L_z, [L_y, L_z] = L_x, [L_z, L_x] = L_y."""
    svg = """
<svg xmlns="http://www.w3.org/2000/svg" width="460" height="220" viewBox="0 0 460 220"
     style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;font-family:system-ui,sans-serif;">
  <defs>
    <marker id="cw" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#0f766e"/>
    </marker>
  </defs>
  <text x="230" y="24" text-anchor="middle" font-size="14" font-weight="700" fill="#0f172a">
    Cyclic Bracket Wheel for Tiny Rotations
  </text>
  <!-- Cycle arrows -->
  <path d="M 135 72 Q 160 112 195 142" fill="none" stroke="#0f766e" stroke-width="2.6" marker-end="url(#cw)"/>
  <path d="M 245 142 Q 285 112 308 72" fill="none" stroke="#0f766e" stroke-width="2.6" marker-end="url(#cw)"/>
  <path d="M 290 55 Q 220 35 152 55" fill="none" stroke="#0f766e" stroke-width="2.6" marker-end="url(#cw)"/>
  <!-- Nodes -->
  <circle cx="122" cy="60" r="24" fill="#fee2e2" stroke="#dc2626" stroke-width="2.2"/>
  <text x="122" y="65" text-anchor="middle" font-size="15" font-weight="700" fill="#991b1b">L_x</text>

  <circle cx="220" cy="156" r="24" fill="#dbeafe" stroke="#2563eb" stroke-width="2.2"/>
  <text x="220" y="161" text-anchor="middle" font-size="15" font-weight="700" fill="#1e40af">L_y</text>

  <circle cx="318" cy="60" r="24" fill="#dcfce7" stroke="#16a34a" stroke-width="2.2"/>
  <text x="318" y="65" text-anchor="middle" font-size="15" font-weight="700" fill="#166534">L_z</text>

  <!-- Legend -->
  <text x="230" y="198" text-anchor="middle" font-size="12" fill="#0f766e" font-weight="600">
    Follow green arrows: [L_x, L_y] = +L_z, [L_y, L_z] = +L_x, [L_z, L_x] = +L_y
  </text>
  <text x="230" y="213" text-anchor="middle" font-size="11.5" fill="#be123c" font-weight="600">
    Go backwards: sign flips! [L_y, L_x] = -L_z
  </text>
</svg>
"""
    return VisualHTML(svg.strip(), summary="Cyclic wheel: L_x -> L_y -> L_z -> L_x")


# ---------------------------------------------------------------------------
# Matrix & Graph visualizers (Module 1)
# ---------------------------------------------------------------------------


def show_matrix(mat: IntMat, title: str = "", highlight_upper: bool = False) -> VisualHTML:
    """Render an exact integer IntMat as a color-coded HTML grid."""
    if not isinstance(mat, IntMat):
        raise TypeError(f"Expected IntMat; got {type(mat).__name__}.")
    nrows, ncols = mat.shape
    rows_html = []
    for r in range(nrows):
        cells = []
        for c in range(ncols):
            val = mat[r, c]
            if val > 0:
                bg, fg, fw = "#ccfbf1", "#115e59", "700"
            elif val < 0:
                bg, fg, fw = "#ffe4e6", "#9f1239", "700"
            elif highlight_upper and c > r:
                bg, fg, fw = "#f0fdfa", "#64748b", "500"
            elif highlight_upper and c <= r:
                bg, fg, fw = "#e2e8f0", "#94a3b8", "400"
            else:
                bg, fg, fw = "#f8fafc", "#94a3b8", "400"
            cells.append(
                f'<td style="width:36px;height:34px;text-align:center;font-family:ui-monospace,monospace;'
                f'font-size:14px;font-weight:{fw};background:{bg};color:{fg};border:1px solid #cbd5e1;'
                f'border-radius:4px;">{val}</td>'
            )
        rows_html.append("<tr>" + "".join(cells) + "</tr>")

    header = (
        f'<div style="font-family:system-ui,sans-serif;font-size:13px;font-weight:700;color:#0f172a;margin-bottom:4px;">'
        f"{escape(title)}</div>"
        if title
        else ""
    )
    html = (
        '<div style="display:inline-block;padding:8px 10px;background:#ffffff;border:1px solid #cbd5e1;border-radius:10px;margin:4px;">'
        f"{header}"
        '<table style="border-collapse:separate;border-spacing:3px;border-left:3px solid #334155;border-right:3px solid #334155;padding:0 4px;">'
        + "".join(rows_html)
        + "</table></div>"
    )
    return VisualHTML(html, summary=f"{title or 'IntMat'} {mat.shape}")


def show_k2_relay() -> VisualHTML:
    """Visual relay race explaining why K2_X @ K2_Y = K2_Z while K2_Y @ K2_X = 0, plus the K_2 graph."""
    svg = """
<svg xmlns="http://www.w3.org/2000/svg" width="680" height="280" viewBox="0 0 680 280"
     style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;font-family:system-ui,sans-serif;">
  <defs>
    <marker id="ar-teal" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#0f766e"/>
    </marker>
    <marker id="ar-rose" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#e11d48"/>
    </marker>
  </defs>

  <!-- Title -->
  <text x="340" y="24" text-anchor="middle" font-size="14.5" font-weight="700" fill="#0f172a">
    The K_2 Graph &amp; the 3-Slot Relay Race on (a, b, c)
  </text>

  <!-- Graph K_2 box (left) -->
  <rect x="18" y="42" width="185" height="218" rx="10" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.4"/>
  <text x="110" y="64" text-anchor="middle" font-size="13" font-weight="700" fill="#0f172a">Graph K_2 (A &lt; B)</text>
  <line x1="58" y1="125" x2="162" y2="125" stroke="#0f766e" stroke-width="4"/>
  <circle cx="58" cy="125" r="20" fill="#dbeafe" stroke="#2563eb" stroke-width="2.2"/>
  <text x="58" y="130" text-anchor="middle" font-size="14" font-weight="700" fill="#1e40af">A</text>
  <circle cx="162" cy="125" r="20" fill="#fef3c7" stroke="#d97706" stroke-width="2.2"/>
  <text x="162" y="130" text-anchor="middle" font-size="14" font-weight="700" fill="#92400e">B</text>
  <text x="58" y="162" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1e40af">K2_X</text>
  <text x="162" y="162" text-anchor="middle" font-size="11.5" font-weight="700" fill="#92400e">K2_Y</text>
  <rect x="70" y="88" width="80" height="22" rx="6" fill="#ccfbf1" stroke="#0f766e"/>
  <text x="110" y="103" text-anchor="middle" font-size="11" font-weight="700" fill="#115e59">edge = K2_Z</text>
  <text x="110" y="196" text-anchor="middle" font-size="11" fill="#475569">Dot A &harr; slot 2 &rarr; 1</text>
  <text x="110" y="214" text-anchor="middle" font-size="11" fill="#475569">Dot B &harr; slot 3 &rarr; 2</text>
  <text x="110" y="232" text-anchor="middle" font-size="11" font-weight="700" fill="#0f766e">[X, Y] = Z (3 &rarr; 1)</text>

  <!-- Order 1: X @ Y (top right) -->
  <rect x="220" y="42" width="442" height="102" rx="10" fill="#ffffff" stroke="#0f766e" stroke-width="1.6"/>
  <text x="236" y="63" font-size="12.5" font-weight="700" fill="#0f766e">
    Order 1: X @ Y (do Y first, then X) &rArr; baton survives as Z!
  </text>
  <!-- Start vector -->
  <rect x="236" y="74" width="76" height="56" rx="6" fill="#f1f5f9" stroke="#94a3b8"/>
  <text x="274" y="92" text-anchor="middle" font-size="11" fill="#334155">1: a</text>
  <text x="274" y="107" text-anchor="middle" font-size="11" fill="#334155">2: b</text>
  <text x="274" y="122" text-anchor="middle" font-size="11" font-weight="700" fill="#0f766e">3: c</text>
  <line x1="316" y1="102" x2="366" y2="102" stroke="#0f766e" stroke-width="2.2" marker-end="url(#ar-teal)"/>
  <text x="341" y="94" text-anchor="middle" font-size="11" font-weight="700" fill="#92400e">Y</text>
  <!-- Mid vector -->
  <rect x="372" y="74" width="84" height="56" rx="6" fill="#fef9c3" stroke="#d97706"/>
  <text x="414" y="92" text-anchor="middle" font-size="11" fill="#94a3b8">1: 0</text>
  <text x="414" y="107" text-anchor="middle" font-size="11" font-weight="700" fill="#0f766e">2: c</text>
  <text x="414" y="122" text-anchor="middle" font-size="11" fill="#94a3b8">3: 0</text>
  <line x1="460" y1="102" x2="510" y2="102" stroke="#0f766e" stroke-width="2.2" marker-end="url(#ar-teal)"/>
  <text x="485" y="94" text-anchor="middle" font-size="11" font-weight="700" fill="#1e40af">X</text>
  <!-- End vector -->
  <rect x="516" y="74" width="130" height="56" rx="6" fill="#ccfbf1" stroke="#0f766e"/>
  <text x="581" y="92" text-anchor="middle" font-size="11.5" font-weight="700" fill="#115e59">1: c  (= Z!)</text>
  <text x="581" y="107" text-anchor="middle" font-size="11" fill="#64748b">2: 0</text>
  <text x="581" y="122" text-anchor="middle" font-size="11" fill="#64748b">3: 0</text>

  <!-- Order 2: Y @ X (bottom right) -->
  <rect x="220" y="158" width="442" height="102" rx="10" fill="#ffffff" stroke="#e11d48" stroke-width="1.6"/>
  <text x="236" y="179" font-size="12.5" font-weight="700" fill="#be123c">
    Order 2: Y @ X (do X first, then Y) &rArr; slot 3 wiped out, dies to 0!
  </text>
  <rect x="236" y="190" width="76" height="56" rx="6" fill="#f1f5f9" stroke="#94a3b8"/>
  <text x="274" y="208" text-anchor="middle" font-size="11" fill="#334155">1: a</text>
  <text x="274" y="223" text-anchor="middle" font-size="11" fill="#334155">2: b</text>
  <text x="274" y="238" text-anchor="middle" font-size="11" fill="#334155">3: c</text>
  <line x1="316" y1="218" x2="366" y2="218" stroke="#e11d48" stroke-width="2.2" marker-end="url(#ar-rose)"/>
  <text x="341" y="210" text-anchor="middle" font-size="11" font-weight="700" fill="#1e40af">X</text>
  <rect x="372" y="190" width="84" height="56" rx="6" fill="#dbeafe" stroke="#2563eb"/>
  <text x="414" y="208" text-anchor="middle" font-size="11" font-weight="700" fill="#1e40af">1: b</text>
  <text x="414" y="223" text-anchor="middle" font-size="11" fill="#94a3b8">2: 0</text>
  <text x="414" y="238" text-anchor="middle" font-size="11" font-weight="700" fill="#be123c">3: 0 (gone!)</text>
  <line x1="460" y1="218" x2="510" y2="218" stroke="#e11d48" stroke-width="2.2" marker-end="url(#ar-rose)"/>
  <text x="485" y="210" text-anchor="middle" font-size="11" font-weight="700" fill="#92400e">Y</text>
  <rect x="516" y="190" width="130" height="56" rx="6" fill="#ffe4e6" stroke="#e11d48"/>
  <text x="581" y="208" text-anchor="middle" font-size="11" fill="#9f1239">1: 0</text>
  <text x="581" y="223" text-anchor="middle" font-size="11.5" font-weight="700" fill="#9f1239">2: 0  (= 0!)</text>
  <text x="581" y="238" text-anchor="middle" font-size="11" fill="#9f1239">3: 0</text>
</svg>
"""
    mats_row = (
        '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;">'
        + show_matrix(K2_X, "K2_X (dot A)", highlight_upper=True)._html
        + show_matrix(K2_Y, "K2_Y (dot B)", highlight_upper=True)._html
        + show_matrix(K2_Z, "K2_Z (edge AB)", highlight_upper=True)._html
        + "</div>"
    )
    return VisualHTML(svg.strip() + mats_row, summary="K_2 graph, 3-slot relay race, and strictly upper-triangular grids")


def show_k2_vs_sl2() -> VisualHTML:
    """Side-by-side visual contrast: K_2 brackets die out to 0 vs sl_2 brackets cycle forever."""
    svg = """
<svg xmlns="http://www.w3.org/2000/svg" width="660" height="205" viewBox="0 0 660 205"
     style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;font-family:system-ui,sans-serif;">
  <defs>
    <marker id="flow-t" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#0f766e"/>
    </marker>
    <marker id="flow-p" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#7c3aed"/>
    </marker>
  </defs>

  <!-- Left panel: K_2 dies out -->
  <rect x="16" y="16" width="305" height="173" rx="10" fill="#ffffff" stroke="#0f766e" stroke-width="1.6"/>
  <text x="168" y="39" text-anchor="middle" font-size="13.5" font-weight="700" fill="#0f766e">
    K_2 (Heisenberg): Brackets Die Out
  </text>
  <rect x="34" y="64" width="68" height="44" rx="8" fill="#dbeafe" stroke="#2563eb" stroke-width="1.8"/>
  <text x="68" y="91" text-anchor="middle" font-size="13" font-weight="700" fill="#1e40af">X, Y</text>

  <line x1="104" y1="86" x2="138" y2="86" stroke="#0f766e" stroke-width="2.2" marker-end="url(#flow-t)"/>
  <text x="121" y="78" text-anchor="middle" font-size="10" fill="#0f766e">[ , ]</text>

  <rect x="142" y="64" width="60" height="44" rx="8" fill="#ccfbf1" stroke="#0f766e" stroke-width="1.8"/>
  <text x="172" y="91" text-anchor="middle" font-size="13" font-weight="700" fill="#115e59">Z</text>

  <line x1="204" y1="86" x2="238" y2="86" stroke="#0f766e" stroke-width="2.2" marker-end="url(#flow-t)"/>
  <text x="221" y="78" text-anchor="middle" font-size="10" fill="#0f766e">[ , ]</text>

  <rect x="242" y="64" width="60" height="44" rx="8" fill="#e2e8f0" stroke="#64748b" stroke-width="1.8"/>
  <text x="272" y="91" text-anchor="middle" font-size="14" font-weight="700" fill="#334155">0</text>

  <text x="168" y="142" text-anchor="middle" font-size="11.5" fill="#475569">[X, Y] = Z, then [X, Z] = [Y, Z] = 0</text>
  <text x="168" y="164" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0f766e">Stops completely after 1 leftover!</text>

  <!-- Right panel: sl_2 cycles forever -->
  <rect x="339" y="16" width="305" height="173" rx="10" fill="#ffffff" stroke="#7c3aed" stroke-width="1.6"/>
  <text x="491" y="39" text-anchor="middle" font-size="13.5" font-weight="700" fill="#6d28d9">
    sl_2: Brackets Feed Back Forever
  </text>

  <circle cx="491" cy="74" r="20" fill="#ede9fe" stroke="#7c3aed" stroke-width="2"/>
  <text x="491" y="79" text-anchor="middle" font-size="13.5" font-weight="700" fill="#5b21b6">H</text>

  <circle cx="412" cy="134" r="20" fill="#fce7f3" stroke="#db2777" stroke-width="2"/>
  <text x="412" y="139" text-anchor="middle" font-size="13.5" font-weight="700" fill="#9d174d">E</text>

  <circle cx="570" cy="134" r="20" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
  <text x="570" y="139" text-anchor="middle" font-size="13.5" font-weight="700" fill="#92400e">F</text>

  <path d="M 472 82 Q 442 94 426 116" fill="none" stroke="#7c3aed" stroke-width="2" marker-end="url(#flow-p)"/>
  <text x="424" y="92" font-size="10.5" font-weight="700" fill="#6d28d9">2E</text>

  <path d="M 510 82 Q 540 94 556 116" fill="none" stroke="#7c3aed" stroke-width="2" marker-end="url(#flow-p)"/>
  <text x="556" y="92" font-size="10.5" font-weight="700" fill="#6d28d9">-2F</text>

  <path d="M 434 138 Q 491 158 548 138" fill="none" stroke="#7c3aed" stroke-width="2" marker-end="url(#flow-p)"/>
  <text x="491" y="168" text-anchor="middle" font-size="11" font-weight="700" fill="#6d28d9">[E, F] = H (never reaches 0!)</text>
</svg>
"""
    return VisualHTML(svg.strip(), summary="Contrast diagram: K_2 dies out (X,Y -> Z -> 0) vs sl_2 cycles forever")


# ---------------------------------------------------------------------------
# Modules 2-5 exact-math SVG visualizers
# ---------------------------------------------------------------------------


def show_mod2_trap() -> VisualHTML:
    """Module 2 visual: why [x, y] = -[y, x] is fooled over F_2 while [x, x] = 0 catches it."""
    from .algebras import ALG_F2_TRAP, ALG_SL2, ALG_SL2_F2, check_skew_symmetry, check_strict_alternation

    skew_ok = check_skew_symmetry(ALG_F2_TRAP)
    strict_ok = check_strict_alternation(ALG_F2_TRAP)
    html = f"""
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:12px;font-family:system-ui,sans-serif;">
  <div style="border:1.5px solid #fda4af;border-radius:10px;padding:12px 14px;background:#fff1f2;">
    <div style="font-weight:800;color:#9f1239;margin-bottom:6px;">The Mod-2 Sign Trap ([x, x] = x in F_2)</div>
    <div style="font-size:12.5px;color:#334155;line-height:1.5;">
      Over <b>F_2</b>, <code>1 + 1 = 0</code> so <code>+1 = -1</code>.<br/>
      <code>check_skew_symmetry(ALG_F2_TRAP)</code> &rarr; <b style="color:#b91c1c;">{skew_ok} (FOOLED!)</b><br/>
      <code>check_strict_alternation(ALG_F2_TRAP)</code> &rarr; <b style="color:#0f766e;">{strict_ok} (CAUGHT!)</b>
    </div>
  </div>
  <div style="border:1.5px solid #99f6e4;border-radius:10px;padding:12px 14px;background:#f0fdfa;">
    <div style="font-weight:800;color:#115e59;margin-bottom:6px;">sl_2 Collapse: Z vs. F_2</div>
    <div style="font-size:12.5px;color:#334155;line-height:1.5;">
      <b>Over Z ({ALG_SL2.name}):</b> <code>[H,E]=2E, [H,F]=-2F, [E,F]=H</code><br/>
      <b>Over F_2 ({ALG_SL2_F2.name}):</b> <code>[H,E]=0, [H,F]=0, [E,F]=H</code><br/>
      <span style="color:#0f766e;font-weight:700;">H becomes central mod 2 — sl_2 turns Heisenberg-like!</span>
    </div>
  </div>
</div>
"""
    return VisualHTML(html.strip(), summary="Mod-2 sign trap (skew vs strict alternation) and sl_2 collapse over F_2")


def show_ideal_leak() -> VisualHTML:
    """Module 3 visual: subalgebra leak in sl_2 ({H, E}) vs valid ideal trap in P_3 ({A, e_AB})."""
    from .algebras import ALG_P3, ALG_SL2, check_ideal_subset, check_subalgebra_subset

    sl2_sub, _ = check_subalgebra_subset(ALG_SL2, ["H", "E"])
    sl2_id, sl2_leak = check_ideal_subset(ALG_SL2, ["H", "E"])
    p3_id, _ = check_ideal_subset(ALG_P3, ["A", "e_AB"])
    html = f"""
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:12px;font-family:system-ui,sans-serif;">
  <div style="border:1.5px solid #fda4af;border-radius:10px;padding:12px 14px;background:#fff1f2;">
    <div style="font-weight:800;color:#9f1239;margin-bottom:6px;">Subalgebra Trap: span(H, E) in sl_2</div>
    <div style="font-size:12.5px;color:#334155;line-height:1.5;">
      Closed on its own (subalgebra)? <b>{sl2_sub}</b><br/>
      Absorbs external brackets (ideal)? <b style="color:#b91c1c;">{sl2_id}</b><br/>
      <code style="color:#9f1239;">{escape(sl2_leak or '')}</code>
    </div>
  </div>
  <div style="border:1.5px solid #99f6e4;border-radius:10px;padding:12px 14px;background:#f0fdfa;">
    <div style="font-weight:800;color:#115e59;margin-bottom:6px;">Safe to Quotient: span(A, e_AB) in P_3</div>
    <div style="font-size:12.5px;color:#334155;line-height:1.5;">
      Absorbs external brackets (ideal)? <b style="color:#0f766e;">{p3_id}</b><br/>
      <code>[B, A] = -e_AB</code> lands back inside <code>{{A, e_AB}}</code>!<br/>
      <span style="color:#0f766e;font-weight:700;">Zero leak &rarr; quotient P_3 / span(A, e_AB) is well-defined.</span>
    </div>
  </div>
</div>
"""
    return VisualHTML(html.strip(), summary="Subalgebra leak in sl_2 vs valid ideal in P_3")


def show_series_rulers() -> VisualHTML:
    """Module 4 visual: exact derived series vs lower central series ladders on K_2, B_2, sl_2."""
    from .algebras import ALG_B2, ALG_K2, ALG_SL2, derived_series, lower_central_series

    rows = []
    for alg, tag in (
        (ALG_K2, "Nilpotent (class 2) & Solvable"),
        (ALG_B2, "Solvable, NOT Nilpotent (The Split!)"),
        (ALG_SL2, "Neither (Never shrinks)"),
    ):
        ds = " &rarr; ".join(str(s["dim"]) for s in derived_series(alg))
        lcs = " &rarr; ".join(str(s["dim"]) for s in lower_central_series(alg))
        bg = "#f0fdfa" if alg is ALG_K2 else ("#fef3c7" if alg is ALG_B2 else "#fff1f2")
        rows.append(
            f'<tr style="background:{bg};">'
            f'<td style="padding:7px 10px;font-weight:700;border:1px solid #cbd5e1;">{escape(alg.name)}</td>'
            f'<td style="padding:7px 10px;font-family:ui-monospace,monospace;border:1px solid #cbd5e1;">{ds}</td>'
            f'<td style="padding:7px 10px;font-family:ui-monospace,monospace;border:1px solid #cbd5e1;">{lcs}</td>'
            f'<td style="padding:7px 10px;font-size:12px;border:1px solid #cbd5e1;">{tag}</td>'
            f"</tr>"
        )
    html = (
        '<table style="border-collapse:collapse;width:100%;font-family:system-ui,sans-serif;font-size:13px;">'
        '<thead><tr style="background:#0f172a;color:#fff;">'
        '<th style="padding:8px 10px;text-align:left;">Algebra</th>'
        '<th style="padding:8px 10px;text-align:left;">Derived Series (dim)</th>'
        '<th style="padding:8px 10px;text-align:left;">Lower Central Series (dim)</th>'
        '<th style="padding:8px 10px;text-align:left;">Verdict</th>'
        "</tr></thead><tbody>"
        + "".join(rows)
        + "</tbody></table>"
    )
    return VisualHTML(html, summary="Derived vs lower central series comparison on K_2, B_2, and sl_2")


def _circle_graph_svg(
    n: int,
    edges: Sequence[tuple[int, int]],
    triangles: Sequence[tuple[int, int, int]] = (),
    isolated: Sequence[int] = (),
    arrows: Sequence[tuple[int, int]] = (),
    width: int = 260,
    height: int = 210,
    title: str = "",
) -> str:
    """Render a clean exact-topology SVG of a 0-based simple graph on a circle."""
    import math as _math

    cx, cy = width / 2.0, height / 2.0 + (10.0 if title else 0.0)
    rad = min(width, height) * 0.34 if n > 1 else 0.0
    coords: list[tuple[float, float]] = []
    for u in range(n):
        ang = -_math.pi / 2.0 + (2.0 * _math.pi * u) / max(n, 1)
        coords.append((cx + rad * _math.cos(ang), cy + rad * _math.sin(ang)))

    iso_set = set(isolated)
    parts: list[str] = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}" '
        f'style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;font-family:system-ui,sans-serif;">'
    ]
    if title:
        parts.append(
            f'<text x="{width/2:.1f}" y="19" text-anchor="middle" font-size="12.5" font-weight="700" fill="#0f172a">{escape(title)}</text>'
        )
    if arrows:
        parts.append(
            '<defs><marker id="vic-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">'
            '<path d="M 0 1 L 10 5 L 0 9 z" fill="#7c3aed"/></marker></defs>'
        )
    for a, b, c in triangles:
        pts = f"{coords[a][0]:.1f},{coords[a][1]:.1f} {coords[b][0]:.1f},{coords[b][1]:.1f} {coords[c][0]:.1f},{coords[c][1]:.1f}"
        parts.append(f'<polygon points="{pts}" fill="rgba(15,118,110,0.13)" stroke="none"/>')
    for u, v in edges:
        x1, y1 = coords[u]
        x2, y2 = coords[v]
        parts.append(
            f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="#0f766e" stroke-width="2.6" stroke-linecap="round"/>'
        )
    for w, u in arrows:
        if w == u:
            continue
        x1, y1 = coords[w]
        x2, y2 = coords[u]
        dx, dy = x2 - x1, y2 - y1
        dist = max(_math.hypot(dx, dy), 1.0)
        sx, sy = x1 + (dx / dist) * 18.0, y1 + (dy / dist) * 18.0
        ex, ey = x2 - (dx / dist) * 20.0, y2 - (dy / dist) * 20.0
        parts.append(
            f'<line x1="{sx:.1f}" y1="{sy:.1f}" x2="{ex:.1f}" y2="{ey:.1f}" stroke="#7c3aed" '
            f'stroke-width="1.6" stroke-dasharray="4 3" marker-end="url(#vic-arr)"/>'
        )
    for u in range(n):
        x, y = coords[u]
        fill = "#fef3c7" if u in iso_set else "#dbeafe"
        stroke = "#d97706" if u in iso_set else "#2563eb"
        tcol = "#92400e" if u in iso_set else "#1e40af"
        parts.append(
            f'<circle cx="{x:.1f}" cy="{y:.1f}" r="16" fill="{fill}" stroke="{stroke}" stroke-width="2.2"/>'
        )
        parts.append(
            f'<text x="{x:.1f}" y="{y + 4.5:.1f}" text-anchor="middle" font-size="12.5" font-weight="800" fill="{tcol}">{u}</text>'
        )
    parts.append("</svg>")
    return "\n".join(parts)


def show_graph_algebra(g, title: str = "") -> VisualHTML:
    """Module 5 visual: render a 0-based SimpleGraph alongside its exact n_G invariants."""
    from .graphs import graph_center_basis

    svg = _circle_graph_svg(
        g.n,
        g.edges,
        triangles=g.triangles(),
        isolated=g.isolated_vertices(),
        title=title or f"G (|V|={g.n}, |E|={g.num_edges})",
    )
    center = graph_center_basis(g)
    info = f"""
<div style="display:flex;flex-wrap:wrap;gap:14px;align-items:center;font-family:system-ui,sans-serif;">
  {svg}
  <div style="border:1px solid #cbd5e1;border-radius:10px;padding:12px 14px;background:#ffffff;font-size:12.5px;min-width:240px;">
    <div style="font-weight:800;color:#0f172a;margin-bottom:6px;">Exact Graph Lie Algebra n_G</div>
    <div><b>dim(n_G):</b> <code>{g.n} + {g.num_edges} = {g.n + g.num_edges}</code></div>
    <div><b>Center ({len(center)}):</b> <code>{escape(', '.join(center) or '0')}</code></div>
    <div><b>Components:</b> <code>{g.connected_components()}</code></div>
    <div><b>Triangles:</b> <code>{g.triangles() or 'None'}</code></div>
  </div>
</div>
"""
    return VisualHTML(info.strip(), summary=f"Graph Lie algebra diagram for |V|={g.n}, |E|={g.num_edges}")


# ---------------------------------------------------------------------------
# Modules 6-8 exact-math Research Bridge SVG visualizers
# ---------------------------------------------------------------------------


def show_vicinal_matrix(g, title: str = "") -> VisualHTML:
    """Module 6 visual: graph + n x n vicinal preorder Der_0 sparsity mask + exact Der dimension."""
    from .research import derivation_formula_dim, is_threshold_graph, vicinal_matrix, vicinal_relations

    rels = vicinal_relations(g)
    vm = vicinal_matrix(g)
    non_diag = [(w, u) for w, u in rels if w != u]
    svg = _circle_graph_svg(
        g.n,
        g.edges,
        isolated=g.isolated_vertices(),
        arrows=non_diag if len(non_diag) <= 12 else (),
        title=title or f"Vicinal Preorder (|<=_G| = {len(rels)})",
    )
    cells_html = []
    hdr = "<tr><th></th>" + "".join(
        f'<th style="padding:3px 6px;font-size:11px;color:#475569;">w={w}</th>' for w in range(g.n)
    ) + "</tr>"
    for u in range(g.n):
        tds = [f'<th style="padding:3px 6px;font-size:11px;color:#475569;">u={u}</th>']
        for w in range(g.n):
            v = vm[u, w]
            bg = "#ccfbf1" if (v == 1 and u != w) else ("#dbeafe" if v == 1 else "#f8fafc")
            fg = "#115e59" if (v == 1 and u != w) else ("#1e40af" if v == 1 else "#94a3b8")
            tds.append(
                f'<td style="width:26px;height:24px;text-align:center;font-family:ui-monospace,monospace;'
                f'font-weight:700;background:{bg};color:{fg};border:1px solid #cbd5e1;border-radius:4px;">{v}</td>'
            )
        cells_html.append("<tr>" + "".join(tds) + "</tr>")
    thresh = is_threshold_graph(g)
    der_dim = derivation_formula_dim(g)
    html = f"""
<div style="display:flex;flex-wrap:wrap;gap:14px;align-items:center;font-family:system-ui,sans-serif;">
  {svg}
  <div style="border:1px solid #cbd5e1;border-radius:10px;padding:12px 14px;background:#ffffff;font-size:12.5px;">
    <div style="font-weight:800;color:#0f172a;margin-bottom:6px;">Der_0(n_G) Allowed Entries (1 iff w &le;_G u)</div>
    <table style="border-collapse:separate;border-spacing:3px;"><thead>{hdr}</thead><tbody>{''.join(cells_html)}</tbody></table>
    <div style="margin-top:8px;">
      <b>dim Der(n_G):</b> <code>{len(rels)} + {g.n}&times;{g.num_edges} = {der_dim}</code> &middot;
      <b>Threshold graph?</b> <b style="color:{'#0f766e' if thresh else '#b91c1c'};">{thresh}</b>
    </div>
  </div>
</div>
"""
    return VisualHTML(html.strip(), summary=f"Vicinal matrix and Der_0 diagram (|<=_G|={len(rels)}, dim Der={der_dim})")


def show_h2_filter(g, title: str = "") -> VisualHTML:
    """Module 7 visual: H^2_CE graded spectrum over generic Q/F_10007 vs F_2 and F_3 (anomalies highlighted)."""
    from .research import graph_complement, h2_graded_spectrum

    sp_q = h2_graded_spectrum(g, p=10007)
    sp_2 = h2_graded_spectrum(g, p=2)
    sp_3 = h2_graded_spectrum(g, p=3)
    gbar = graph_complement(g)
    sp_bar = h2_graded_spectrum(gbar, p=10007)

    jump2 = sp_2["w_neg2"] - sp_q["w_neg2"]
    jump3 = sp_3["w_neg2"] - sp_q["w_neg2"]
    j2_badge = f'<span style="color:#be123c;font-weight:800;">+{jump2} JUMP!</span>' if jump2 > 0 else '<span style="color:#475569;">no jump</span>'
    j3_badge = f'<span style="color:#be123c;font-weight:800;">+{jump3} JUMP!</span>' if jump3 > 0 else '<span style="color:#475569;">no jump</span>'

    html = f"""
<div style="border:1.5px solid #cbd5e1;border-radius:10px;padding:14px 16px;background:#ffffff;font-family:system-ui,sans-serif;font-size:13px;">
  <div style="font-weight:800;color:#0f172a;margin-bottom:8px;">{escape(title or f'H^2_CE Filter & Modular Spectrum (|V|={g.n}, |E|={g.num_edges})')}</div>
  <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
    <div style="padding:8px 12px;border-radius:8px;background:#f0fdfa;border:1px solid #99f6e4;">
      <b>Weight 0 (2-step):</b> <code>{sp_q['w0']}</code>
      <span style="font-size:11.5px;color:#0f766e;">(Complement G_bar: {sp_bar['w0']} &checkmark;)</span>
    </div>
    <div style="padding:8px 12px;border-radius:8px;background:#eff6ff;border:1px solid #bfdbfe;">
      <b>Weight -1:</b> <code>{sp_q['w_neg1']}</code>
    </div>
    <div style="padding:8px 12px;border-radius:8px;background:#faf5ff;border:1px solid #ddd6fe;">
      <b>Weight -2 (Q / F_10007):</b> <code>{sp_q['w_neg2']}</code>
    </div>
    <div style="padding:8px 12px;border-radius:8px;background:#f1f5f9;border:1px solid #cbd5e1;">
      <b>Weight -3:</b> <code>0</code>
    </div>
  </div>
  <div style="font-size:12.5px;color:#334155;">
    <b>Modular check in Weight -2:</b>
    over <b>F_2</b> = <code>{sp_2['w_neg2']}</code> ({j2_badge}) &middot;
    over <b>F_3</b> = <code>{sp_3['w_neg2']}</code> ({j3_badge})
  </div>
</div>
"""
    return VisualHTML(html.strip(), summary=f"H^2_CE graded spectrum (w0={sp_q['w0']}, w-1={sp_q['w_neg1']}, w-2={sp_q['w_neg2']})")


def show_snf_torsion(mat: IntMat, title: str = "Smith Normal Form Torsion X-Ray") -> VisualHTML:
    """Module 8 visual: display exact SNF invariant factors with torsion primes (>1) highlighted."""
    from .research import snf_invariants, torsion_primes

    invs = snf_invariants(mat)
    primes = torsion_primes(mat)
    ones = sum(1 for d in invs if d == 1)
    torsion_vals = [d for d in invs if d > 1]
    pills = []
    if ones:
        pills.append(
            f'<span style="padding:4px 9px;border-radius:999px;background:#e2e8f0;color:#334155;font-weight:700;font-family:ui-monospace,monospace;">1 (&times;{ones})</span>'
        )
    for d in torsion_vals:
        pills.append(
            f'<span style="padding:4px 9px;border-radius:999px;background:#ffe4e6;color:#9f1239;border:1px solid #fda4af;font-weight:800;font-family:ui-monospace,monospace;">{d}</span>'
        )
    if not pills:
        pills.append('<span style="color:#64748b;">All zeros</span>')
    p_str = ", ".join(str(p) for p in primes) if primes else "None (torsion-free!)"
    html = f"""
<div style="border:1.5px solid #cbd5e1;border-radius:10px;padding:14px 16px;background:#ffffff;font-family:system-ui,sans-serif;font-size:13px;">
  <div style="font-weight:800;color:#0f172a;margin-bottom:6px;">{escape(title)} ({mat.shape[0]}&times;{mat.shape[1]} integer matrix)</div>
  <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:8px 0;">
    <span style="font-weight:700;color:#475569;">SNF diagonal:</span> {''.join(pills)}
  </div>
  <div style="font-size:12.5px;color:#334155;">
    <b>Rank over Q:</b> <code>{len(invs)}</code> &middot;
    <b>Torsion primes (rank drops mod p):</b> <b style="color:{'#be123c' if primes else '#0f766e'};">{p_str}</b>
  </div>
</div>
"""
    return VisualHTML(html.strip(), summary=f"SNF torsion summary: rank={len(invs)}, torsion primes={primes}")


def show_hypergraph3(h, title: str = "") -> VisualHTML:
    """Module 8 frontier visual: render a 3-uniform hypergraph with shaded triangular hyperedges."""
    import math as _math

    from .research import hypergraph3_summary

    info = hypergraph3_summary(h)
    width, height = 270, 220
    cx, cy, rad = width / 2.0, height / 2.0 + 10.0, 72.0
    coords = [
        (
            cx + rad * _math.cos(-_math.pi / 2.0 + 2.0 * _math.pi * u / max(h.n, 1)),
            cy + rad * _math.sin(-_math.pi / 2.0 + 2.0 * _math.pi * u / max(h.n, 1)),
        )
        for u in range(h.n)
    ]
    palette = [
        ("rgba(15,118,110,0.22)", "#0f766e"),
        ("rgba(124,58,237,0.20)", "#7c3aed"),
        ("rgba(217,119,6,0.20)", "#d97706"),
        ("rgba(225,29,72,0.18)", "#e11d48"),
    ]
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}" '
        f'style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;font-family:system-ui,sans-serif;">',
        f'<text x="{width/2:.1f}" y="19" text-anchor="middle" font-size="12.5" font-weight="700" fill="#0f172a">'
        f'{escape(title or f"3-Uniform Hypergraph (|V|={h.n}, |E_3|={h.num_hyperedges})")}</text>',
    ]
    for idx, (a, b, c) in enumerate(h.hyperedges):
        fill, stroke = palette[idx % len(palette)]
        pts = f"{coords[a][0]:.1f},{coords[a][1]:.1f} {coords[b][0]:.1f},{coords[b][1]:.1f} {coords[c][0]:.1f},{coords[c][1]:.1f}"
        parts.append(f'<polygon points="{pts}" fill="{fill}" stroke="{stroke}" stroke-width="2" stroke-linejoin="round"/>')
    iso_set = set(h.isolated_vertices())
    for u in range(h.n):
        x, y = coords[u]
        fill = "#fef3c7" if u in iso_set else "#dbeafe"
        stroke = "#d97706" if u in iso_set else "#2563eb"
        parts.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="16" fill="{fill}" stroke="{stroke}" stroke-width="2.2"/>')
        parts.append(f'<text x="{x:.1f}" y="{y + 4.5:.1f}" text-anchor="middle" font-size="12.5" font-weight="800" fill="#0f172a">{u}</text>')
    parts.append("</svg>")
    svg = "\n".join(parts)
    html = f"""
<div style="display:flex;flex-wrap:wrap;gap:14px;align-items:center;font-family:system-ui,sans-serif;">
  {svg}
  <div style="border:1px solid #cbd5e1;border-radius:10px;padding:12px 14px;background:#ffffff;font-size:12.5px;min-width:240px;">
    <div style="font-weight:800;color:#6d28d9;margin-bottom:6px;">3-Lie Algebra n_H^(3) (k = 3 Frontier)</div>
    <div><b>dim:</b> <code>{h.n} + {h.num_hyperedges} = {info['dim']}</code></div>
    <div><b>Center:</b> <code>{escape(', '.join(info['center_basis']) or '0')}</code></div>
    <div><b>2-Step Fundamental Identity:</b> <b style="color:#0f766e;">Automatic &checkmark;</b></div>
    <div><b>Link-vicinal pairs probe:</b> <code>{info['link_vicinal_count']}</code></div>
  </div>
</div>
"""
    return VisualHTML(html.strip(), summary=f"3-uniform hypergraph diagram (|V|={h.n}, |E_3|={h.num_hyperedges})")

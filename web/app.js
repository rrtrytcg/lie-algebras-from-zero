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
} from "./engine.js";

// ---------------------------------------------------------------------------
// Shared SVG / Matrix Rendering Helpers
// ---------------------------------------------------------------------------

function projectIso(pt, cx, cy, scale) {
  const [x, y, z] = pt;
  return [
    cx + scale * (0.866 * x + 0.55 * y),
    cy + scale * (0.38 * x - 0.52 * y - 0.92 * z),
  ];
}

function viewDepth(pt) {
  const [x, y, z] = pt;
  return 0.45 * x - 0.8 * y + 0.39 * z;
}

function transformFloat(M, pt) {
  const [x, y, z] = pt;
  return [
    M[0][0] * x + M[0][1] * y + M[0][2] * z,
    M[1][0] * x + M[1][1] * y + M[1][2] * z,
    M[2][0] * x + M[2][1] * y + M[2][2] * z,
  ];
}

let svgIdCounter = 0;

function renderBookSVG(orientation, title, subtitle, width = 230, height = 216) {
  const markerId = `arr-${++svgIdCounter}`;
  const cx = width * 0.49;
  const cy = height * 0.54;
  const scale = width * 0.18;

  const hx = 0.85, hy = 1.1, hz = 0.24;
  const local = [
    [-hx, -hy, -hz],
    [hx, -hy, -hz],
    [hx, hy, -hz],
    [-hx, hy, -hz],
    [-hx, -hy, hz],
    [hx, -hy, hz],
    [hx, hy, hz],
    [-hx, hy, hz],
  ];
  const corners = local.map((c) => transformFloat(orientation, c));

  const faces = [
    [[4, 5, 6, 7], "#0f766e", "#115e59", "COVER", "#ffffff"],
    [[0, 3, 2, 1], "#475569", "#334155", "BACK", "#f8fafc"],
    [[0, 4, 7, 3], "#d97706", "#92400e", "SPINE", "#ffffff"],
    [[1, 2, 6, 5], "#fef3c7", "#b45309", "PAGES", "#78350f"],
    [[3, 7, 6, 2], "#e2e8f0", "#64748b", "TOP", "#334155"],
    [[0, 1, 5, 4], "#cbd5e1", "#64748b", "BTM", "#334155"],
  ];

  const records = faces.map(([idxs, fill, stroke, label, labelColor]) => {
    const pts = idxs.map((i) => corners[i]);
    const centroid = [
      pts.reduce((s, p) => s + p[0], 0) / 4,
      pts.reduce((s, p) => s + p[1], 0) / 4,
      pts.reduce((s, p) => s + p[2], 0) / 4,
    ];
    return { depth: viewDepth(centroid), pts, centroid, fill, stroke, label, labelColor };
  });
  records.sort((a, b) => a.depth - b.depth);

  const axCx = 32, axCy = height - 28;
  const axesSvg = [
    [[1, 0, 0], "#dc2626", "x"],
    [[0, 1, 0], "#2563eb", "y"],
    [[0, 0, 1], "#16a34a", "z"],
  ]
    .map(([v, col, name]) => {
      const [ex, ey] = projectIso(v, axCx, axCy, 18);
      const [lx, ly] = projectIso([v[0] * 1.4, v[1] * 1.4, v[2] * 1.4], axCx, axCy, 18);
      return `<line x1="${axCx}" y1="${axCy}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="${col}" stroke-width="1.8" stroke-linecap="round"/>
              <text x="${lx.toFixed(1)}" y="${(ly + 3).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="700" fill="${col}">${name}</text>`;
    })
    .join("");

  const facesSvg = records
    .map(({ depth, pts, centroid, fill, stroke, label, labelColor }) => {
      const poly = pts
        .map((p) => {
          const [sx, sy] = projectIso(p, cx, cy, scale);
          return `${sx.toFixed(1)},${sy.toFixed(1)}`;
        })
        .join(" ");
      let txt = "";
      if (depth > 0.05) {
        const [lx, ly] = projectIso(centroid, cx, cy, scale);
        txt = `<text x="${lx.toFixed(1)}" y="${(ly + 3.5).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="${labelColor}">${label}</text>`;
      }
      return `<polygon points="${poly}" fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="round"/>${txt}`;
    })
    .join("");

  const tracked = applyMove(orientation, [1, 0, 0]);
  const [ox, oy] = projectIso([0, 0, 0], cx, cy, scale);
  const [tx, ty] = projectIso([tracked[0] * 1.55, tracked[1] * 1.55, tracked[2] * 1.55], cx, cy, scale);

  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"
         style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;max-width:100%;height:auto;">
      <defs>
        <marker id="${markerId}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#e11d48"/>
        </marker>
      </defs>
      <text x="${width / 2}" y="19" text-anchor="middle" font-size="13" font-weight="700" fill="#0f172a">${title}</text>
      <text x="${width / 2}" y="35" text-anchor="middle" font-family="ui-monospace,monospace" font-size="11" fill="#475569">${subtitle}</text>
      ${axesSvg}
      ${facesSvg}
      <line x1="${ox.toFixed(1)}" y1="${oy.toFixed(1)}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}"
            stroke="#e11d48" stroke-width="3.2" stroke-linecap="round" marker-end="url(#${markerId})"/>
      <circle cx="${ox.toFixed(1)}" cy="${oy.toFixed(1)}" r="3.2" fill="#e11d48"/>
      <text x="${width - 10}" y="${height - 10}" text-anchor="end" font-family="ui-monospace,monospace" font-size="11" font-weight="700" fill="#be123c">(${tracked.join(", ")})</text>
    </svg>`;
}

function renderMatrixHTML(M, title = "", highlightUpper = false) {
  const rows = M.map(
    (row, r) =>
      `<tr>${row
        .map((v, c) => {
          let cls = "mat-zero";
          if (v > 0) cls = "mat-pos";
          else if (v < 0) cls = "mat-neg";
          else if (highlightUpper && c <= r) cls = "mat-locked";
          return `<td class="mat-cell ${cls}">${v}</td>`;
        })
        .join("")}</tr>`
  ).join("");
  return `<div class="mat-wrap">${title ? `<div class="mat-title">${title}</div>` : ""}<table class="mat-table">${rows}</table></div>`;
}

// ---------------------------------------------------------------------------
// Tabs Navigation
// ---------------------------------------------------------------------------

function switchTab(tabId) {
  document.querySelectorAll(".tab-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === tabId);
  });
  document.querySelectorAll(".panel").forEach((p) => {
    p.classList.toggle("active", p.id === `panel-${tabId}`);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab));
});

document.querySelectorAll("[data-goto]").forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.goto));
});

// ---------------------------------------------------------------------------
// Module 0: Predict Card + Live Book + Side-by-Side + Bracket Wheel
// ---------------------------------------------------------------------------

const predFeedback = document.getElementById("m0-pred-feedback");
document.getElementById("m0-pred-same").addEventListener("click", () => {
  predFeedback.innerHTML = `<div class="banner banner-warn"><strong>Great hypothesis to test!</strong> That's what ordinary arithmetic trained us to expect — and it's about to break! Click <strong>Run X then Y</strong> and <strong>Run Y then X</strong> below to watch what happens.</div>`;
});
document.getElementById("m0-pred-diff").addEventListener("click", () => {
  predFeedback.innerHTML = `<div class="banner banner-pass"><strong>Sharp intuition!</strong> Now test it live below and see <em>exactly</em> how far apart the two endings land.</div>`;
});

let liveOrientation = identityMat(3);
let liveMoves = [];

function updateLiveBook() {
  const arrow = applyMove(liveOrientation, [1, 0, 0]);
  document.getElementById("m0-live-book").innerHTML = renderBookSVG(
    liveOrientation,
    liveMoves.length ? `After ${liveMoves[liveMoves.length - 1]}` : "Start (flat book)",
    `red arrow at (${arrow.join(", ")})`,
    270,
    245
  );
  document.getElementById("m0-history").textContent = liveMoves.length
    ? `Moves: Start → ${liveMoves.join(" → ")}`
    : "Moves: Start";
}

function applyLiveTurn(label, mat) {
  liveOrientation = matMul(mat, liveOrientation);
  liveMoves.push(label);
  updateLiveBook();
}

document.getElementById("btn-rx").addEventListener("click", () => applyLiveTurn("R_x", R_X));
document.getElementById("btn-ry").addEventListener("click", () => applyLiveTurn("R_y", R_Y));
document.getElementById("btn-rz").addEventListener("click", () => applyLiveTurn("R_z", R_Z));
document.getElementById("btn-reset-book").addEventListener("click", () => {
  liveOrientation = identityMat(3);
  liveMoves = [];
  updateLiveBook();
});
document.getElementById("btn-preset-xy").addEventListener("click", () => {
  liveOrientation = matMul(R_Y, R_X);
  liveMoves = ["R_x", "R_y"];
  updateLiveBook();
});
document.getElementById("btn-preset-yx").addEventListener("click", () => {
  liveOrientation = matMul(R_X, R_Y);
  liveMoves = ["R_y", "R_x"];
  updateLiveBook();
});

updateLiveBook();

// Side-by-side static proof strips
function buildStrip(moves, title) {
  let cur = identityMat(3);
  const panels = [renderBookSVG(cur, "Start", "flat", 195, 185)];
  const hist = [];
  for (const [lbl, m] of moves) {
    cur = matMul(m, cur);
    hist.push(lbl);
    panels.push(renderBookSVG(cur, `After ${lbl}`, hist.join(" → "), 195, 185));
  }
  return `
    <div style="margin-bottom:10px;">
      <div class="small" style="font-weight:700;margin-bottom:4px;">${title}</div>
      <div class="compare-strip">${panels.join('<span class="step-arrow">&rarr;</span>')}</div>
    </div>`;
}

document.getElementById("m0-side-by-side").innerHTML =
  buildStrip([["R_x", R_X], ["R_y", R_Y]], "Order 1: Turn X first, then Turn Y") +
  buildStrip([["R_y", R_Y], ["R_x", R_X]], "Order 2: Turn Y first, then Turn X");

// Interactive Bracket Wheel
const AXES = {
  x: { name: "L_x", mat: L_X },
  y: { name: "L_y", mat: L_Y },
  z: { name: "L_z", mat: L_Z },
};

let pickA = "x";
let pickB = "y";

function renderWheelSVG(a, b, sign) {
  const fwdColor = sign > 0 ? "#0f766e" : "#cbd5e1";
  const revColor = sign < 0 ? "#e11d48" : "#cbd5e1";
  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="320" height="205" viewBox="0 0 320 205"
         style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;">
      <defs>
        <marker id="w-g" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="${fwdColor}"/>
        </marker>
        <marker id="w-r" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="${revColor}"/>
        </marker>
      </defs>
      <path d="M 92 66 Q 115 104 140 132" fill="none" stroke="${fwdColor}" stroke-width="2.6" marker-end="url(#w-g)"/>
      <path d="M 180 132 Q 208 104 228 66" fill="none" stroke="${fwdColor}" stroke-width="2.6" marker-end="url(#w-g)"/>
      <path d="M 212 46 Q 160 28 108 46" fill="none" stroke="${fwdColor}" stroke-width="2.6" marker-end="url(#w-g)"/>

      <circle cx="80" cy="52" r="24" fill="#fee2e2" stroke="${a === "x" || b === "x" ? "#0f172a" : "#dc2626"}" stroke-width="${a === "x" || b === "x" ? "3" : "2"}"/>
      <text x="80" y="57" text-anchor="middle" font-size="14" font-weight="700" fill="#991b1b">L_x</text>

      <circle cx="160" cy="144" r="24" fill="#dbeafe" stroke="${a === "y" || b === "y" ? "#0f172a" : "#2563eb"}" stroke-width="${a === "y" || b === "y" ? "3" : "2"}"/>
      <text x="160" y="149" text-anchor="middle" font-size="14" font-weight="700" fill="#1e40af">L_y</text>

      <circle cx="240" cy="52" r="24" fill="#dcfce7" stroke="${a === "z" || b === "z" ? "#0f172a" : "#16a34a"}" stroke-width="${a === "z" || b === "z" ? "3" : "2"}"/>
      <text x="240" y="57" text-anchor="middle" font-size="14" font-weight="700" fill="#166534">L_z</text>

      <text x="160" y="190" text-anchor="middle" font-size="11.5" font-weight="700" fill="${sign > 0 ? "#0f766e" : sign < 0 ? "#be123c" : "#475569"}">
        ${sign > 0 ? "Forward around wheel → + (positive)" : sign < 0 ? "Backwards around wheel → − (sign flips!)" : "Same axis twice → 0 (commutes with itself!)"}
      </text>
    </svg>`;
}

function updateBracketExplorer() {
  document.querySelectorAll("#m0-pick-a button").forEach((b) =>
    b.classList.toggle("btn-selected", b.dataset.axis === pickA)
  );
  document.querySelectorAll("#m0-pick-b button").forEach((b) =>
    b.classList.toggle("btn-selected", b.dataset.axis === pickB)
  );

  const A = AXES[pickA];
  const B = AXES[pickB];
  const ab = matMul(A.mat, B.mat);
  const ba = matMul(B.mat, A.mat);
  const comm = commutator(A.mat, B.mat);

  let label = "0 (all zeros)";
  let sign = 0;
  let bannerClass = "banner-info";
  if (matEq(comm, L_X)) { label = "+L_x"; sign = 1; bannerClass = "banner-pass"; }
  else if (matEq(comm, L_Y)) { label = "+L_y"; sign = 1; bannerClass = "banner-pass"; }
  else if (matEq(comm, L_Z)) { label = "+L_z"; sign = 1; bannerClass = "banner-pass"; }
  else if (matEq(comm, matScale(-1, L_X))) { label = "-L_x"; sign = -1; bannerClass = "banner-fail"; }
  else if (matEq(comm, matScale(-1, L_Y))) { label = "-L_y"; sign = -1; bannerClass = "banner-fail"; }
  else if (matEq(comm, matScale(-1, L_Z))) { label = "-L_z"; sign = -1; bannerClass = "banner-fail"; }

  document.getElementById("m0-bracket-verdict").innerHTML = `
    <div class="banner ${bannerClass}">
      <strong>[ ${A.name}, ${B.name} ] = ${label}</strong>
    </div>`;
  document.getElementById("m0-wheel-wrap").innerHTML = renderWheelSVG(pickA, pickB, sign);
  document.getElementById("m0-bracket-grids").innerHTML =
    renderMatrixHTML(ab, `${A.name} · ${B.name}`) +
    `<span class="eq-op">&minus;</span>` +
    renderMatrixHTML(ba, `${B.name} · ${A.name}`) +
    `<span class="eq-op">=</span>` +
    renderMatrixHTML(comm, `[${A.name}, ${B.name}] = ${label}`);
}

document.querySelectorAll("#m0-pick-a button").forEach((btn) => {
  btn.addEventListener("click", () => {
    pickA = btn.dataset.axis;
    updateBracketExplorer();
  });
});
document.querySelectorAll("#m0-pick-b button").forEach((btn) => {
  btn.addEventListener("click", () => {
    pickB = btn.dataset.axis;
    updateBracketExplorer();
  });
});
document.getElementById("btn-swap-ab").addEventListener("click", () => {
  [pickA, pickB] = [pickB, pickA];
  updateBracketExplorer();
});
updateBracketExplorer();

document.getElementById("btn-toggle-why0").addEventListener("click", () => {
  const box = document.getElementById("why0-answer");
  box.style.display = box.style.display === "none" ? "block" : "none";
});

// ---------------------------------------------------------------------------
// Module 1: Relay Race + K_2 vs sl_2 Stepper + Interactive Challenge Grid
// ---------------------------------------------------------------------------

function slotCard(vec, title, highlightIdx = -1) {
  return `
    <div class="slot-box">
      <div class="mat-title" style="text-align:center;">${title}</div>
      ${vec
        .map((v, idx) => {
          const cls = v === 0 ? "dead" : idx === highlightIdx ? "lit" : "";
          return `<div class="slot-row ${cls}"><span>slot ${idx + 1}</span><span>${v}</span></div>`;
        })
        .join("")}
    </div>`;
}

function renderRelay() {
  const a = parseInt(document.getElementById("relay-a").value || "0", 10);
  const b = parseInt(document.getElementById("relay-b").value || "0", 10);
  const c = parseInt(document.getElementById("relay-c").value || "0", 10);
  const start = [a, b, c];

  const afterY = applyMove(K2_Y, start);
  const afterXY = applyMove(K2_X, afterY);

  const afterX = applyMove(K2_X, start);
  const afterYX = applyMove(K2_Y, afterX);

  document.getElementById("m1-relay-visual").innerHTML = `
    <div style="margin:14px 0;">
      <div class="small" style="font-weight:700;color:var(--teal);margin-bottom:6px;">
        Order 1: X &middot; Y (do Y first, then X) &rArr; baton ${c} survives as Z!
      </div>
      <div class="compare-strip">
        ${slotCard(start, "Start", 2)}
        <span class="step-arrow">&rarr;<sub>Y</sub></span>
        ${slotCard(afterY, "After Y", 1)}
        <span class="step-arrow">&rarr;<sub>X</sub></span>
        ${slotCard(afterXY, "After X (= Z!)", 0)}
      </div>
    </div>
    <div style="margin:14px 0;">
      <div class="small" style="font-weight:700;color:var(--rose);margin-bottom:6px;">
        Order 2: Y &middot; X (do X first, then Y) &rArr; slot 3 wiped out, dies to 0!
      </div>
      <div class="compare-strip">
        ${slotCard(start, "Start", 1)}
        <span class="step-arrow">&rarr;<sub>X</sub></span>
        ${slotCard(afterX, "After X", 0)}
        <span class="step-arrow">&rarr;<sub>Y</sub></span>
        ${slotCard(afterYX, "After Y (= 0!)", -1)}
      </div>
    </div>`;
}

document.getElementById("btn-relay-run").addEventListener("click", renderRelay);
["relay-a", "relay-b", "relay-c"].forEach((id) =>
  document.getElementById(id).addEventListener("input", renderRelay)
);
renderRelay();

document.getElementById("m1-k2-grids").innerHTML =
  renderMatrixHTML(K2_X, "X (dot A)", true) +
  renderMatrixHTML(K2_Y, "Y (dot B)", true) +
  renderMatrixHTML(K2_Z, "Z = [X, Y] (edge AB)", true);

// K_2 vs sl_2 Steppers
function showK2Step1() {
  const c = commutator(K2_X, K2_Y);
  document.getElementById("m1-k2-stepper-out").innerHTML =
    `<div class="eq-row">${renderMatrixHTML(c, "[X, Y] = Z", true)}</div>
     <div class="banner banner-info small">Step 1 produces the leftover <strong>Z</strong>. Now click Step 2!</div>`;
}
function showK2Step2() {
  const cxz = commutator(K2_X, K2_Z);
  const cyz = commutator(K2_Y, K2_Z);
  document.getElementById("m1-k2-stepper-out").innerHTML =
    `<div class="eq-row">${renderMatrixHTML(cxz, "[X, Z] = 0", true)}${renderMatrixHTML(cyz, "[Y, Z] = 0", true)}</div>
     <div class="banner banner-pass small"><strong>Dead end!</strong> Both brackets vanish completely — K_2 dies out to 0 after one leftover.</div>`;
}
document.getElementById("btn-k2-step1").addEventListener("click", showK2Step1);
document.getElementById("btn-k2-step2").addEventListener("click", showK2Step2);
showK2Step1();

function showSL2(label, A, B, resultText) {
  const c = commutator(A, B);
  document.getElementById("m1-sl2-stepper-out").innerHTML =
    `<div class="eq-row">${renderMatrixHTML(c, `${label} = ${resultText}`)}</div>
     <div class="banner banner-warn small"><strong>Still alive!</strong> ${label} = <strong>${resultText}</strong> — clicking any pair in sl_2 keeps feeding back into H, E, F forever!</div>`;
}
document.getElementById("btn-sl2-he").addEventListener("click", () => showSL2("[H, E]", SL2_H, SL2_E, "2E"));
document.getElementById("btn-sl2-hf").addEventListener("click", () => showSL2("[H, F]", SL2_H, SL2_F, "-2F"));
document.getElementById("btn-sl2-ef").addEventListener("click", () => showSL2("[E, F]", SL2_E, SL2_F, "H"));
showSL2("[H, E]", SL2_H, SL2_E, "2E");

// Interactive 3x3 Challenge Grid (Exercise 4)
const gridEl = document.getElementById("m1-challenge-grid");
const cellInputs = [];
for (let r = 0; r < 3; r++) {
  const rowInputs = [];
  for (let c = 0; c < 3; c++) {
    const inp = document.createElement("input");
    inp.type = "number";
    inp.step = "1";
    inp.value = r === 0 && c === 1 ? "1" : "0"; // Start on K2_X so learner feels a failure first!
    inp.className = `challenge-cell ${c > r ? "upper" : "lower"}`;
    inp.setAttribute("aria-label", `Row ${r + 1} Column ${c + 1}`);
    inp.addEventListener("input", evaluateChallenge);
    gridEl.appendChild(inp);
    rowInputs.push(inp);
  }
  cellInputs.push(rowInputs);
}

function setChallengeMatrix(M) {
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      cellInputs[r][c].value = String(M[r][c]);
    }
  }
  evaluateChallenge();
}

function readChallengeMatrix() {
  return cellInputs.map((row) =>
    row.map((inp) => {
      const v = parseInt(inp.value, 10);
      return Number.isNaN(v) ? 0 : v;
    })
  );
}

function evaluateChallenge() {
  const M = readChallengeMatrix();
  const res = checkM1Challenge(M);
  const cx = commutator(M, K2_X);
  const cy = commutator(M, K2_Y);

  document.getElementById("m1-challenge-comms").innerHTML =
    renderMatrixHTML(cx, `[M, X] ${isZeroMat(cx) ? "(0 ✓)" : "(nonzero ✗)"}`) +
    renderMatrixHTML(cy, `[M, Y] ${isZeroMat(cy) ? "(0 ✓)" : "(nonzero ✗)"}`);

  document.getElementById("m1-challenge-result").innerHTML = `
    <div class="banner ${res.passed ? "banner-pass" : "banner-fail"}">
      <strong>${res.passed ? "PASS:" : "NOT YET:"} ${res.title}</strong><br />
      ${res.detail}
    </div>`;
}

document.getElementById("btn-test-challenge").addEventListener("click", evaluateChallenge);
document.getElementById("btn-try-id").addEventListener("click", () => setChallengeMatrix(identityMat(3)));
document.getElementById("btn-try-x").addEventListener("click", () => setChallengeMatrix(K2_X));
document.getElementById("btn-try-5z").addEventListener("click", () => setChallengeMatrix(matScale(5, K2_Z)));
document.getElementById("btn-clear-challenge").addEventListener("click", () =>
  setChallengeMatrix([[0, 0, 0], [0, 0, 0], [0, 0, 0]])
);
evaluateChallenge();

document.getElementById("btn-toggle-why1").addEventListener("click", () => {
  const box = document.getElementById("why1-answer");
  box.style.display = box.style.display === "none" ? "block" : "none";
});

// ---------------------------------------------------------------------------
// Glossary Tab (mirrors docs/glossary.json for Modules 0 and 1)
// ---------------------------------------------------------------------------

const GLOSSARY_TERMS = [
  { term: "symmetry", mod: 0, why: "Lets us study moves that preserve an object's shape without bending or tearing it.", def: "A transformation that leaves an object's essential structure intact (like turning a book by 90°)." },
  { term: "composition", mod: 0, why: "Lets us combine two moves one after another into a single combined move.", def: "Doing one move and immediately following it with a second move. Order can matter!" },
  { term: "commute", mod: 0, why: "Tells us whether reversing the order of two moves changes the outcome.", def: "Two moves commute when doing A then B ends in the exact same state as doing B then A." },
  { term: "bracket", mod: 0, why: "Captures the exact leftover created when two moves fail to commute.", def: "Written [A, B] = A·B − B·A, measuring the exact difference between the two orders." },
  { term: "exact integer arithmetic", mod: 0, why: "Eliminates decimal rounding error so a zero leftover is genuinely 0, never 1e-16.", def: "Computing exclusively with whole numbers (..., −2, −1, 0, 1, 2, ...)." },
  { term: "vector", mod: 1, why: "Packages a list of numbers (like a state's 3 slots) into one object an action can move.", def: "An ordered list of numbers such as (a, b, c)." },
  { term: "matrix", mod: 1, why: "Turns an action into a concrete grid of numbers we can multiply and subtract all at once.", def: "A rectangular grid of numbers encoding a rule for turning one vector into another." },
  { term: "commutator", mod: 1, why: "Tests whether two matrix actions fail to commute across every state simultaneously.", def: "For two square matrices A and B, the difference [A, B] = A·B − B·A." },
  { term: "strictly upper-triangular", mod: 1, why: "Produces forward-stepping actions that always die out to zero.", def: "A square matrix whose entries on and below the main diagonal are all 0." },
  { term: "graph", mod: 1, why: "Gives a visual blueprint (dots and lines) whose edges tell us which moves have a nonzero commutator.", def: "A collection of dots (vertices) connected by lines (edges)." },
  { term: "Heisenberg algebra (K_2)", mod: 1, why: "Our running benchmark: the simplest non-commutative algebra, built from a single edge A — B.", def: "Spanned by X, Y, Z with [X, Y] = Z and [X, Z] = [Y, Z] = 0." },
  { term: "sl_2", mod: 1, why: "Immediate contrast to K_2: taking repeated commutators here cycles forever and never dies to 0.", def: "The 2×2 matrices with diagonal summing to 0, spanned by H, E, F with [H, E] = 2E, [H, F] = −2F, [E, F] = H." },
];

document.getElementById("glossary-list").innerHTML = GLOSSARY_TERMS.map(
  (g) => `
    <div class="glossary-item">
      <div><strong>${g.term}</strong><span class="mod-pill">Module ${g.mod}</span></div>
      <div class="small" style="margin-top:4px;"><strong>Why it exists:</strong> ${g.why}</div>
      <div class="small muted">${g.def}</div>
    </div>`
).join("");

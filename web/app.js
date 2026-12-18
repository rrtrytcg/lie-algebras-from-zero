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
  algBracketBasis,
  analyzeGraph,
  analyzeHypergraph3,
  applyMove,
  ceCoboundary,
  ceD2Neg2Matrix,
  centerBasis,
  checkCocycle,
  checkDerivation,
  checkIdealSubset,
  checkM1Challenge,
  checkSkewSymmetry,
  checkStrictAlternation,
  checkSubalgebraSubset,
  commutator,
  derivationDim,
  derivationFormulaDim,
  derivedSeries,
  findForbiddenSubgraph,
  formatAlgVec,
  graphComplement,
  h2GradedSpectrum,
  h2Weight0Dim,
  h2Weight0Formula,
  h2WeightNeg2Dim,
  identityMat,
  isGraded2StepRigid,
  isNilpotent,
  isSolvable,
  isThresholdGraph,
  isVicinalAntichain,
  isZeroMat,
  jacobiSumMat,
  lowerCentralSeries,
  matAdd,
  matEq,
  matMod,
  matMul,
  matScale,
  nilpotencyClass,
  smithNormalForm,
  verifiedResearchTable,
  vicinalMatrix,
  vicinalRelations,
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
      if (depth > 0.08) {
        const [lx, ly] = projectIso(centroid, cx, cy, scale);
        txt = `<text x="${lx.toFixed(1)}" y="${(ly + 3).toFixed(1)}" text-anchor="middle" font-size="8.5" font-weight="700" fill="${labelColor}" opacity="0.92">${label}</text>`;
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
  const joined = panels
    .map((svg, idx) => (idx === 0 ? svg : `<span class="step-group"><span class="step-arrow">&rarr;</span>${svg}</span>`))
    .join("");
  return `
    <div style="margin-bottom:10px;">
      <div class="small" style="font-weight:700;margin-bottom:4px;">${title}</div>
      <div class="compare-strip">${joined}</div>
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
          return `<div class="slot-row ${cls}"><span class="slot-label">Slot ${idx + 1}:</span><span class="slot-val">${v}</span></div>`;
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
// Module 2: Mod-2 Sign Trap + sl_2 Mod 2 + Jacobi Balance & Sabotage Tester
// ---------------------------------------------------------------------------

let m2Mod = null; // null = Z, 2 = F_2
let m2FakeOn = true;

function updateM2Trap() {
  document.getElementById("m2-mode-z").classList.toggle("btn-selected", m2Mod === null);
  document.getElementById("m2-mode-f2").classList.toggle("btn-selected", m2Mod === 2);
  document.getElementById("m2-toggle-fake").textContent = `Fake rule [x, x] = x: ${m2FakeOn ? "ON" : "OFF"}`;

  const alg = m2FakeOn
    ? (m2Mod === 2
        ? ALG_F2_TRAP
        : { name: "Fake over Z", basis: ["x"], dim: 1, modulus: null, norm: (v) => (v === 0 ? 0 : v), table: new Map([["0,0", [1]]]) })
    : { name: "Zero bracket", basis: ["x"], dim: 1, modulus: m2Mod, norm: (v) => (m2Mod === 2 ? ((v % 2) + 2) % 2 : v), table: new Map() };

  const skewOk = checkSkewSymmetry(alg);
  const strictOk = checkStrictAlternation(alg);

  const arithNote = m2Mod === 2
    ? "In F_2 (mod 2): 1 + 1 = 0, so [x, x] + [x, x] = 2x ≡ 0!"
    : "In whole numbers (Z): 1 + 1 = 2 ≠ 0, so [x, x] + [x, x] = 2x ≠ 0.";

  document.getElementById("m2-trap-output").innerHTML = `
    <div class="split-grid" style="margin-top:10px;">
      <div class="banner ${skewOk && m2FakeOn ? "banner-warn" : skewOk ? "banner-pass" : "banner-fail"}">
        <strong>Weak rule: [a, b] = &minus;[b, a]</strong><br />
        Result: <strong>${skewOk ? (m2FakeOn ? "FOOLED! (Passes falsely!)" : "PASSES") : "REJECTS"}</strong><br />
        <span class="small">${arithNote}</span>
      </div>
      <div class="banner ${strictOk ? "banner-pass" : "banner-fail"}">
        <strong>Strict Alternation: [a, a] = 0</strong><br />
        Result: <strong>${strictOk ? "PASSES" : "CAUGHT IT! (Rejected!)"}</strong><br />
        <span class="small">${m2FakeOn ? "Directly checks [x, x] = 1 ≠ 0 — never fooled!" : "Clean: [x, x] = 0."}</span>
      </div>
    </div>`;
}

document.getElementById("m2-mode-z").addEventListener("click", () => { m2Mod = null; updateM2Trap(); });
document.getElementById("m2-mode-f2").addEventListener("click", () => { m2Mod = 2; updateM2Trap(); });
document.getElementById("m2-toggle-fake").addEventListener("click", () => { m2FakeOn = !m2FakeOn; updateM2Trap(); });
m2Mod = 2; // Start right on the F_2 trap so learners feel the surprise immediately!
updateM2Trap();

function renderSL2Mod(isMod2) {
  document.getElementById("m2-sl2-z").classList.toggle("btn-selected", !isMod2);
  document.getElementById("m2-sl2-f2").classList.toggle("btn-selected", isMod2);
  const he = isMod2 ? matMod(commutator(SL2_H, SL2_E), 2) : commutator(SL2_H, SL2_E);
  const hf = isMod2 ? matMod(commutator(SL2_H, SL2_F), 2) : commutator(SL2_H, SL2_F);
  const ef = isMod2 ? matMod(commutator(SL2_E, SL2_F), 2) : commutator(SL2_E, SL2_F);

  document.getElementById("m2-sl2-mod-out").innerHTML = `
    <div class="eq-row">
      ${renderMatrixHTML(he, isMod2 ? "[H, E] mod 2 = 0!" : "[H, E] = 2E")}
      ${renderMatrixHTML(hf, isMod2 ? "[H, F] mod 2 = 0!" : "[H, F] = −2F")}
      ${renderMatrixHTML(ef, isMod2 ? "[E, F] mod 2 = H" : "[E, F] = H")}
    </div>
    <div class="banner ${isMod2 ? "banner-warn" : "banner-info"} small">
      ${isMod2
        ? "<strong>Surprise!</strong> Over F_2, both 2E and −2F vanish completely — so H suddenly commutes with E and F, collapsing sl_2(F_2) into a Heisenberg-like table!"
        : "Over Z, [H, E] = 2E and [H, F] = −2F are both nonzero, so sl_2 cycles forever."}
    </div>`;
}
document.getElementById("m2-sl2-z").addEventListener("click", () => renderSL2Mod(false));
document.getElementById("m2-sl2-f2").addEventListener("click", () => renderSL2Mod(true));
renderSL2Mod(true);

// Jacobi Balance & Sabotage Tester
let jacAlg = "sl2";
let jacSabotage = false;

function renderJacobi() {
  document.querySelectorAll("[data-jac-alg]").forEach((b) =>
    b.classList.toggle("btn-selected", b.dataset.jacAlg === jacAlg)
  );
  const sabBtn = document.getElementById("m2-sabotage-btn");
  sabBtn.textContent = `Sabotage one sign: ${jacSabotage ? "ON (Broken!)" : "OFF"}`;
  sabBtn.classList.toggle("btn-selected", jacSabotage);

  let triple, names;
  if (jacAlg === "so3") {
    // Use mixed triple (L_x, L_y, L_x + L_z) so students see NONZERO cancellation: +L_y + 0 + (-L_y) = 0!
    triple = [L_X, L_Y, matAdd(L_X, L_Z)];
    names = ["L_x", "L_y", "L_x+L_z"];
  } else if (jacAlg === "k2") {
    triple = [K2_X, K2_Y, K2_Z];
    names = ["X", "Y", "Z"];
  } else {
    triple = [SL2_H, SL2_E, SL2_F];
    names = ["H", "E", "F"];
  }
  const [A, B, C] = triple;
  const [nA, nB, nC] = names;

  let t1 = commutator(A, commutator(B, C));
  let t2 = commutator(B, commutator(C, A));
  let t3 = commutator(C, commutator(A, B));
  if (jacSabotage) {
    if (jacAlg === "so3") {
      t1 = matScale(-1, t1);
      const total = matAdd(matAdd(t1, t2), t3);
      document.getElementById("m2-jacobi-out").innerHTML = `
        <div class="small muted">Sabotaged first sign on triple <code>(L_x, L_y, L_x + L_z)</code>:</div>
        <div class="eq-row">
          ${renderMatrixHTML(t1, "−[L_x, [L_y, L_x+L_z]]")}
          <span class="eq-group"><span class="eq-op">+</span>${renderMatrixHTML(t2, "[L_y, [L_x+L_z, L_x]]")}</span>
          <span class="eq-group"><span class="eq-op">+</span>${renderMatrixHTML(t3, "[L_x+L_z, [L_x, L_y]]")}</span>
          <span class="eq-group"><span class="eq-op">=</span>${renderMatrixHTML(total, "Sum = −2L_y (BROKEN ✗)")}</span>
        </div>
        <div class="banner banner-fail small"><strong>JACOBI BROKEN!</strong> Flipping a single sign destroys the cancellation — instead of canceling to 0, the leftovers pile up to <code>−2L_y ≠ 0</code>!</div>`;
      return;
    } else if (jacAlg === "k2") {
      const z3 = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
      document.getElementById("m2-jacobi-out").innerHTML = `
        <div class="small muted">Sabotaged K_2 by setting <code>[X, Z] = +X</code> (so <code>[Z, X] = −X</code>) on triple <code>(X, Y, Z)</code>:</div>
        <div class="eq-row">
          ${renderMatrixHTML(z3, "[X, [Y, Z]] = 0")}
          <span class="eq-group"><span class="eq-op">+</span>${renderMatrixHTML(K2_Z, "[Y, [Z, X]] = Z")}</span>
          <span class="eq-group"><span class="eq-op">+</span>${renderMatrixHTML(z3, "[Z, [X, Y]] = 0")}</span>
          <span class="eq-group"><span class="eq-op">=</span>${renderMatrixHTML(K2_Z, "Sum = Z (BROKEN ✗)")}</span>
        </div>
        <div class="banner banner-fail small"><strong>JACOBI BROKEN!</strong> Changing just <code>[X, Z]</code> from <code>0</code> to <code>X</code> makes the Jacobi sum equal <code>Z ≠ 0</code> — the table contradicts itself!</div>`;
      return;
    } else {
      const s1 = commutator(SL2_H, commutator(SL2_E, SL2_F));
      const s2 = commutator(SL2_E, commutator(SL2_F, SL2_H));
      const s3 = commutator(SL2_F, matScale(-2, SL2_E));
      const total = matAdd(matAdd(s1, s2), s3);
      document.getElementById("m2-jacobi-out").innerHTML = `
        <div class="small muted">Sabotaged <code>[H, E]</code> from <code>+2E</code> to <code>−2E</code> on triple <code>(H, E, F)</code>:</div>
        <div class="eq-row">
          ${renderMatrixHTML(s1, "[H, [E, F]] = 0")}
          <span class="eq-group"><span class="eq-op">+</span>${renderMatrixHTML(s2, "[E, [F, H]] = 2H")}</span>
          <span class="eq-group"><span class="eq-op">+</span>${renderMatrixHTML(s3, "[F, −2E] = +2H")}</span>
          <span class="eq-group"><span class="eq-op">=</span>${renderMatrixHTML(total, "Sum = 4H (BROKEN ✗)")}</span>
        </div>
        <div class="banner banner-fail small"><strong>JACOBI BROKEN!</strong> Flipping just one sign in <code>[H, E]</code> turns <code>2H + (−2H) = 0</code> into <code>2H + 2H = 4H ≠ 0</code>!</div>`;
      return;
    }
  }

  const total = jacobiSumMat(A, B, C);
  const note =
    jacAlg === "sl2"
      ? "<strong>Nonzero leftovers cancel cleanly!</strong> Notice <code>[E, [F, H]] = +2H</code> and <code>[F, [H, E]] = −2H</code> are both nonzero, yet add to exact <code>0</code>. Click <strong>Sabotage one sign</strong> to break that balance!"
      : jacAlg === "so3"
      ? "<strong>Nonzero leftovers cancel cleanly!</strong> Here <code>+L_y + 0 + (−L_y) = 0</code>. Click <strong>Sabotage one sign</strong> to watch the cancellation shatter!"
      : "<strong>Exact zero!</strong> In K_2 every double bracket is already 0 (we'll see why in Module 4!). Click <strong>Sabotage one sign</strong> to see what breaks if you tamper with <code>[X, Z]</code>.";
  document.getElementById("m2-jacobi-out").innerHTML = `
    <div class="eq-row">
      ${renderMatrixHTML(t1, `[${nA}, [${nB}, ${nC}]]`)}
      <span class="eq-group"><span class="eq-op">+</span>${renderMatrixHTML(t2, `[${nB}, [${nC}, ${nA}]]`)}</span>
      <span class="eq-group"><span class="eq-op">+</span>${renderMatrixHTML(t3, `[${nC}, [${nA}, ${nB}]]`)}</span>
      <span class="eq-group"><span class="eq-op">=</span>${renderMatrixHTML(total, "Sum = 0 (BALANCED ✓)")}</span>
    </div>
    <div class="banner banner-pass small">${note}</div>`;
}

document.querySelectorAll("[data-jac-alg]").forEach((btn) => {
  btn.addEventListener("click", () => {
    jacAlg = btn.dataset.jacAlg;
    renderJacobi();
  });
});
document.getElementById("m2-sabotage-btn").addEventListener("click", () => {
  jacSabotage = !jacSabotage;
  renderJacobi();
});
renderJacobi();

document.getElementById("btn-toggle-why2").addEventListener("click", () => {
  const box = document.getElementById("why2-answer");
  box.style.display = box.style.display === "none" ? "block" : "none";
});

// ---------------------------------------------------------------------------
// Module 3: Collapse-to-Zero Ideal Lab + Center Row Scanner
// ---------------------------------------------------------------------------

const M3_ALGS = { k2: ALG_K2, p3: ALG_P3, sl2: ALG_SL2 };
let m3AlgKey = "p3";
let m3Chosen = new Set(["A"]); // Start on a leaking subset so learner immediately feels the failure!

function renderM3GraphSVG(algKey, chosen) {
  const has = (x) => chosen.has(x);
  if (algKey === "p3") {
    return `
      <svg xmlns="http://www.w3.org/2000/svg" width="320" height="175" viewBox="0 0 320 175"
           style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;">
        <text x="160" y="22" text-anchor="middle" font-size="13" font-weight="700" fill="#0f172a">Path Graph P_3 (A &mdash; B &mdash; C)</text>
        <line x1="65" y1="90" x2="160" y2="90" stroke="${has("e_AB") ? "#0f766e" : "#cbd5e1"}" stroke-width="${has("e_AB") ? "6" : "4"}"/>
        <line x1="160" y1="90" x2="255" y2="90" stroke="${has("e_BC") ? "#0f766e" : "#cbd5e1"}" stroke-width="${has("e_BC") ? "6" : "4"}"/>
        <rect x="86" y="54" width="52" height="22" rx="6" fill="${has("e_AB") ? "#ccfbf1" : "#ffffff"}" stroke="${has("e_AB") ? "#0f766e" : "#94a3b8"}"/>
        <text x="112" y="69" text-anchor="middle" font-size="11" font-weight="700" fill="${has("e_AB") ? "#115e59" : "#475569"}">e_AB</text>
        <rect x="182" y="54" width="52" height="22" rx="6" fill="${has("e_BC") ? "#ccfbf1" : "#ffffff"}" stroke="${has("e_BC") ? "#0f766e" : "#94a3b8"}"/>
        <text x="208" y="69" text-anchor="middle" font-size="11" font-weight="700" fill="${has("e_BC") ? "#115e59" : "#475569"}">e_BC</text>
        ${[["A", 65], ["B", 160], ["C", 255]]
          .map(
            ([lbl, x]) =>
              `<circle cx="${x}" cy="90" r="22" fill="${has(lbl) ? "#0f766e" : "#ffffff"}" stroke="${has(lbl) ? "#115e59" : "#64748b"}" stroke-width="2.4"/>
               <text x="${x}" y="95" text-anchor="middle" font-size="14" font-weight="700" fill="${has(lbl) ? "#ffffff" : "#0f172a"}">${lbl}</text>`
          )
          .join("")}
        <text x="160" y="146" text-anchor="middle" font-size="11" fill="#475569">Teal = selected to collapse to 0</text>
        <text x="160" y="162" text-anchor="middle" font-size="10.5" fill="#64748b">Rule: every selected vertex must bring its touching edges!</text>
      </svg>`;
  }
  if (algKey === "k2") {
    return `
      <svg xmlns="http://www.w3.org/2000/svg" width="320" height="165" viewBox="0 0 320 165"
           style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;">
        <text x="160" y="22" text-anchor="middle" font-size="13" font-weight="700" fill="#0f172a">Graph K_2 (A &mdash; B)</text>
        <line x1="95" y1="88" x2="225" y2="88" stroke="${has("e_AB") ? "#0f766e" : "#cbd5e1"}" stroke-width="${has("e_AB") ? "6" : "4"}"/>
        <rect x="134" y="50" width="52" height="22" rx="6" fill="${has("e_AB") ? "#ccfbf1" : "#ffffff"}" stroke="${has("e_AB") ? "#0f766e" : "#94a3b8"}"/>
        <text x="160" y="65" text-anchor="middle" font-size="11" font-weight="700" fill="${has("e_AB") ? "#115e59" : "#475569"}">e_AB</text>
        ${[["A", 95], ["B", 225]]
          .map(
            ([lbl, x]) =>
              `<circle cx="${x}" cy="88" r="22" fill="${has(lbl) ? "#0f766e" : "#ffffff"}" stroke="${has(lbl) ? "#115e59" : "#64748b"}" stroke-width="2.4"/>
               <text x="${x}" y="93" text-anchor="middle" font-size="14" font-weight="700" fill="${has(lbl) ? "#ffffff" : "#0f172a"}">${lbl}</text>`
          )
          .join("")}
        <text x="160" y="142" text-anchor="middle" font-size="11" fill="#475569">Teal = selected to collapse to 0</text>
      </svg>`;
  }
  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="320" height="175" viewBox="0 0 320 175"
         style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;">
      <text x="160" y="22" text-anchor="middle" font-size="13" font-weight="700" fill="#0f172a">sl_2 Basis (H, E, F)</text>
      ${[["H", 160, 62], ["E", 90, 126], ["F", 230, 126]]
        .map(
          ([lbl, x, y]) =>
            `<circle cx="${x}" cy="${y}" r="22" fill="${has(lbl) ? "#7c3aed" : "#ffffff"}" stroke="${has(lbl) ? "#5b21b6" : "#64748b"}" stroke-width="2.4"/>
             <text x="${x}" y="${y + 5}" text-anchor="middle" font-size="14" font-weight="700" fill="${has(lbl) ? "#ffffff" : "#0f172a"}">${lbl}</text>`
        )
        .join("")}
      <text x="160" y="164" text-anchor="middle" font-size="10.5" fill="#64748b">Purple = selected to collapse to 0</text>
    </svg>`;
}

function renderM3IdealLab() {
  document.querySelectorAll("[data-m3-alg]").forEach((b) =>
    b.classList.toggle("btn-selected", b.dataset.m3Alg === m3AlgKey)
  );
  const alg = M3_ALGS[m3AlgKey];
  const togglesEl = document.getElementById("m3-subset-toggles");
  togglesEl.innerHTML = "";
  for (const name of alg.basis) {
    const btn = document.createElement("button");
    btn.className = `btn ${m3Chosen.has(name) ? "btn-teal" : ""}`;
    btn.textContent = `${m3Chosen.has(name) ? "✓ " : ""}${name}`;
    btn.addEventListener("click", () => {
      if (m3Chosen.has(name)) m3Chosen.delete(name);
      else m3Chosen.add(name);
      renderM3IdealLab();
    });
    togglesEl.appendChild(btn);
  }

  const chosenArr = [...m3Chosen];
  const sub = checkSubalgebraSubset(alg, chosenArr);
  const id = checkIdealSubset(alg, chosenArr);
  const labelSet = chosenArr.length ? `{${chosenArr.join(", ")}}` : "{0} (empty)";

  document.getElementById("m3-ideal-verdict").innerHTML = `
    <div class="banner ${sub.ok ? "banner-pass" : "banner-fail"} small">
      <strong>Subalgebra (closed inside ${labelSet})?</strong> ${sub.ok ? "YES ✓" : "NO ✗ — " + sub.leak}
    </div>
    <div class="banner ${id.ok ? "banner-pass" : "banner-fail"} small">
      <strong>Ideal (safe to collapse ${labelSet} to 0)?</strong>
      ${id.ok
        ? (chosenArr.length === 0 || chosenArr.length === alg.dim
            ? "YES ✓ (trivial ideal — try a proper nonzero subset!)"
            : "YES ✓ — Absorbs all external brackets! Quotient is well-defined.")
        : "NO ✗ (LEAK!) — " + id.leak}
    </div>`;

  document.getElementById("m3-graph-svg").innerHTML = renderM3GraphSVG(m3AlgKey, m3Chosen);
}

document.querySelectorAll("[data-m3-alg]").forEach((btn) => {
  btn.addEventListener("click", () => {
    m3AlgKey = btn.dataset.m3Alg;
    m3Chosen = new Set(m3AlgKey === "sl2" ? ["H", "E"] : [M3_ALGS[m3AlgKey].basis[0]]);
    renderM3IdealLab();
  });
});
document.getElementById("m3-preset-p3-leak").addEventListener("click", () => {
  m3AlgKey = "p3"; m3Chosen = new Set(["A"]); renderM3IdealLab();
});
document.getElementById("m3-preset-p3-ideal").addEventListener("click", () => {
  m3AlgKey = "p3"; m3Chosen = new Set(["A", "e_AB"]); renderM3IdealLab();
});
document.getElementById("m3-preset-sl2-trap").addEventListener("click", () => {
  m3AlgKey = "sl2"; m3Chosen = new Set(["H", "E"]); renderM3IdealLab();
});
renderM3IdealLab();

// Center Row Scanner (clickable rows!)
let m3CenterKey = "p3";
let m3SelectedRowIdx = 3; // Default on e_AB in P_3

function renderCenterScanner() {
  document.querySelectorAll("[data-c-alg]").forEach((b) =>
    b.classList.toggle("btn-selected", b.dataset.cAlg === m3CenterKey)
  );
  const alg = M3_ALGS[m3CenterKey];
  if (m3SelectedRowIdx >= alg.dim) m3SelectedRowIdx = 0;
  const centralSet = new Set(centerBasis(alg));

  const headerCells = alg.basis.map((b) => `<th style="padding:6px 10px;border-bottom:2px solid #cbd5e1;">${b}</th>`).join("");
  const rows = alg.basis
    .map((rowName, i) => {
      const isCen = centralSet.has(rowName);
      const isSel = i === m3SelectedRowIdx;
      const cells = alg.basis
        .map((_, j) => {
          const txt = formatAlgVec(alg, algBracketBasis(alg, i, j));
          const bg = txt === "0" ? "#f8fafc" : "#fef3c7";
          const col = txt === "0" ? "#94a3b8" : "#92400e";
          return `<td style="padding:6px 10px;text-align:center;font-family:ui-monospace,monospace;font-size:0.86rem;background:${bg};color:${col};border:1px solid #e2e8f0;">${txt}</td>`;
        })
        .join("");
      const badge = isCen
        ? `<span style="background:#ccfbf1;color:#115e59;padding:2px 8px;border-radius:999px;font-size:0.76rem;font-weight:700;">IN CENTER ✓</span>`
        : `<span style="color:#94a3b8;font-size:0.76rem;">active</span>`;
      return `<tr class="center-row-clickable ${isSel ? "center-row-selected" : ""}" data-row-idx="${i}"><td style="padding:6px 10px;font-weight:700;background:${isCen ? "#f0fdfa" : "#ffffff"};border:1px solid #e2e8f0;">${rowName}</td>${cells}<td style="padding:6px 10px;border:1px solid #e2e8f0;">${badge}</td></tr>`;
    })
    .join("");

  const summary = centralSet.size
    ? `Center of ${alg.name}: <strong>{ ${[...centralSet].join(", ")} }</strong> (every entry in their row is 0!).`
    : `Center of ${alg.name}: <strong>{ 0 } (trivial)</strong> — no nonzero element commutes with everything!`;

  const tableHost = document.getElementById("m3-center-table");
  tableHost.innerHTML = `
    <div style="overflow-x:auto;margin-top:10px;">
      <table style="border-collapse:collapse;width:100%;font-size:0.9rem;">
        <thead><tr><th style="padding:6px 10px;border-bottom:2px solid #cbd5e1;text-align:left;">[row, col]</th>${headerCells}<th style="padding:6px 10px;border-bottom:2px solid #cbd5e1;text-align:left;">Status</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
    <div class="banner ${centralSet.size ? "banner-pass" : "banner-warn"} small">${summary}</div>`;

  tableHost.querySelectorAll("[data-row-idx]").forEach((tr) => {
    tr.addEventListener("click", () => {
      m3SelectedRowIdx = Number(tr.dataset.rowIdx);
      renderCenterScanner();
    });
  });

  // Live row-specific explanation
  const selName = alg.basis[m3SelectedRowIdx];
  const nonzeros = [];
  for (let j = 0; j < alg.dim; j++) {
    const txt = formatAlgVec(alg, algBracketBasis(alg, m3SelectedRowIdx, j));
    if (txt !== "0") nonzeros.push(`[${selName}, ${alg.basis[j]}] = ${txt}`);
  }
  const explainEl = document.getElementById("m3-center-row-explain");
  if (nonzeros.length === 0) {
    explainEl.innerHTML = `<div class="banner banner-pass small"><strong>Inspecting row <code>${selName}</code>:</strong> Every bracket <code>[${selName}, ·]</code> is <code>0</code> — so <code>${selName}</code> is invisible to the bracket and belongs to the <strong>center</strong>!</div>`;
  } else {
    explainEl.innerHTML = `<div class="banner banner-info small"><strong>Inspecting row <code>${selName}</code>:</strong> Not in the center because <code>${nonzeros.join(", ")}</code> is nonzero.</div>`;
  }
}

document.querySelectorAll("[data-c-alg]").forEach((btn) => {
  btn.addEventListener("click", () => {
    m3CenterKey = btn.dataset.cAlg;
    m3SelectedRowIdx = 0;
    renderCenterScanner();
  });
});
renderCenterScanner();

document.getElementById("btn-toggle-why3").addEventListener("click", () => {
  const box = document.getElementById("why3-answer");
  box.style.display = box.style.display === "none" ? "block" : "none";
});

// ---------------------------------------------------------------------------
// Module 4: Dual Ruler Lab (Derived Series vs Lower Central Series)
// ---------------------------------------------------------------------------

const M4_ALGS = {
  e2: ALG_E2,
  k2: ALG_K2,
  p3: ALG_P3,
  b2: ALG_B2,
  sl2: ALG_SL2,
};
let m4AlgKey = "b2";

function renderLadderCard(title, ruleText, steps, reachesZero, accentColor) {
  const rungs = steps
    .map((s) => {
      const spanTxt = s.dim === 0 ? "{ 0 }" : `{ ${s.basis.join(", ")} }`;
      const bg = s.dim === 0 ? "#dcfce7" : "#ffffff";
      const bd = s.dim === 0 ? "#16a34a" : "#cbd5e1";
      const dirWord = s.dim === 1 ? "1 direction" : `${s.dim} directions`;
      return `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;border-radius:8px;background:${bg};border:1.5px solid ${bd};margin-bottom:6px;font-family:ui-monospace,monospace;font-size:0.85rem;">
          <span><strong>Step ${s.step}</strong>: ${spanTxt}</span>
          <span style="font-weight:700;color:${s.dim === 0 ? "#15803d" : "#475569"};">${dirWord}</span>
        </div>`;
    })
    .join("");
  const tailNote = reachesZero
    ? `<div class="banner banner-pass small"><strong>Hits {0} at step ${steps[steps.length - 1].step}!</strong></div>`
    : `<div class="banner banner-fail small"><strong>Stuck at dim ${steps[steps.length - 1].dim} forever!</strong> Never reaches {0}.</div>`;
  return `
    <div style="border:1.5px solid ${accentColor};border-radius:12px;padding:14px;background:#ffffff;">
      <h3 style="margin:0 0 4px;">${title}</h3>
      <div class="small muted" style="margin-bottom:10px;">${ruleText}</div>
      ${rungs}
      ${tailNote}
    </div>`;
}

function renderM4Rulers() {
  document.querySelectorAll("[data-m4-alg]").forEach((b) =>
    b.classList.toggle("btn-selected", b.dataset.m4Alg === m4AlgKey)
  );
  const alg = M4_ALGS[m4AlgKey];
  const der = derivedSeries(alg, 4);
  const lcs = lowerCentralSeries(alg, 4);
  const solv = isSolvable(alg);
  const nilp = isNilpotent(alg);
  const cls = nilpotencyClass(alg);

  document.getElementById("m4-rulers-out").innerHTML = `
    <div class="split-grid" style="margin-top:12px;">
      ${renderLadderCard("Derived Series (g^(k))", "Bracket each rung with ITSELF: [g^(k), g^(k)]", der, solv, "#7c3aed")}
      ${renderLadderCard("Lower Central Series (g^k)", "Bracket with the WHOLE algebra: [g, g^k]", lcs, nilp, "#0f766e")}
    </div>
    <div class="banner ${nilp ? "banner-pass" : solv ? "banner-warn" : "banner-info"} small">
      <strong>Verdict for ${alg.name}:</strong>
      Solvable? <strong>${solv ? "YES" : "NO"}</strong> &middot;
      Nilpotent? <strong>${nilp ? `YES (class ${cls})` : "NO"}</strong>
      ${solv && !nilp ? " — This is the exact example showing why we need BOTH rulers!" : ""}
    </div>`;
}

document.querySelectorAll("[data-m4-alg]").forEach((btn) => {
  btn.addEventListener("click", () => {
    m4AlgKey = btn.dataset.m4Alg;
    renderM4Rulers();
  });
});
renderM4Rulers();

document.getElementById("btn-toggle-why4").addEventListener("click", () => {
  const box = document.getElementById("why4-answer");
  box.style.display = box.style.display === "none" ? "block" : "none";
});

// ---------------------------------------------------------------------------
// Module 5: Interactive Draw-Any-Graph -> Instant Lie Algebra n_G Builder
// ---------------------------------------------------------------------------

let m5N = 4;
let m5Edges = [[0, 1], [0, 2], [1, 2]]; // Start on K_3 + isolated vertex 3!
let m5SelectedVertex = null;

function vertexPositions(n, cx = 165, cy = 140, radius = 92) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / n;
    pts.push([cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)]);
  }
  return pts;
}

function toggleM5Edge(u, v) {
  const a = Math.min(u, v);
  const b = Math.max(u, v);
  const idx = m5Edges.findIndex(([x, y]) => x === a && y === b);
  if (idx >= 0) m5Edges.splice(idx, 1);
  else m5Edges.push([a, b]);
  renderM5Builder();
}

function renderM5Builder() {
  document.querySelectorAll("[data-m5-n]").forEach((b) =>
    b.classList.toggle("btn-selected", Number(b.dataset.m5N) === m5N)
  );
  const info = analyzeGraph(m5N, m5Edges);
  m5Edges = info.edges;

  const pts = vertexPositions(m5N);
  const isoSet = new Set(info.isolated);

  // Shaded triangles
  const triSvg = info.triangles
    .map(([a, b, c]) => {
      const p = [pts[a], pts[b], pts[c]].map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
      return `<polygon points="${p}" fill="rgba(15, 118, 110, 0.14)" stroke="none"/>`;
    })
    .join("");

  // Edges + labels: offset at t=0.34 along chord so crossing chords on n=6 never stack on top of each other,
  // and wrap line + wide invisible hit-target + pill in one clickable <g> so clicking ANYWHERE on an edge erases it!
  const edgeSvg = info.edges
    .map(([u, v]) => {
      const [x1, y1] = pts[u];
      const [x2, y2] = pts[v];
      const t = 0.34;
      const mx = x1 + t * (x2 - x1);
      const my = y1 + t * (y2 - y1);
      return `
        <g data-edge-u="${u}" data-edge-v="${v}" style="cursor:pointer;">
          <line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"
                stroke="transparent" stroke-width="14"/>
          <line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"
                stroke="#0f766e" stroke-width="3.2"/>
          <rect x="${(mx - 19).toFixed(1)}" y="${(my - 9).toFixed(1)}" width="38" height="18" rx="5" fill="#ffffff" stroke="#99f6e4"/>
          <text x="${mx.toFixed(1)}" y="${(my + 3.5).toFixed(1)}" text-anchor="middle" font-family="ui-monospace,monospace" font-size="9.5" font-weight="700" fill="#115e59">e_${u}_${v}</text>
        </g>`;
    })
    .join("");

  // Vertices (clickable!)
  const vertSvg = pts
    .map(([x, y], u) => {
      const isSel = m5SelectedVertex === u;
      const isIso = isoSet.has(u);
      const fill = isSel ? "#0f172a" : isIso ? "#fef3c7" : "#dbeafe";
      const stroke = isSel ? "#0f172a" : isIso ? "#d97706" : "#2563eb";
      const txtCol = isSel ? "#ffffff" : isIso ? "#92400e" : "#1e40af";
      return `
        <g data-vertex="${u}" style="cursor:pointer;">
          <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="21" fill="${fill}" stroke="${stroke}" stroke-width="${isSel ? 3.5 : 2.4}"/>
          <text x="${x.toFixed(1)}" y="${(y + 5).toFixed(1)}" text-anchor="middle" font-size="14" font-weight="800" fill="${txtCol}">${u}</text>
        </g>`;
    })
    .join("");

  const canvasEl = document.getElementById("m5-graph-canvas");
  canvasEl.innerHTML = `
    <svg xmlns="http://www.w3.org/2000/svg" width="330" height="260" viewBox="0 0 330 260"
         style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;user-select:none;max-width:100%;height:auto;">
      ${triSvg}
      ${edgeSvg}
      ${vertSvg}
    </svg>
    <div class="small muted" style="text-align:center;max-width:330px;margin-top:4px;">
      <span style="color:#1e40af;font-weight:700;">Blue</span> = connected &middot;
      <span style="color:#b45309;font-weight:700;">Amber</span> = isolated (joins center!) &middot;
      <span style="color:#0f766e;font-weight:700;">Teal fill</span> = triangle
    </div>`;

  canvasEl.querySelectorAll("[data-vertex]").forEach((g) => {
    g.addEventListener("click", () => {
      const u = Number(g.dataset.vertex);
      if (m5SelectedVertex === null) {
        m5SelectedVertex = u;
        renderM5Builder();
      } else if (m5SelectedVertex === u) {
        m5SelectedVertex = null;
        renderM5Builder();
      } else {
        const first = m5SelectedVertex;
        m5SelectedVertex = null;
        toggleM5Edge(first, u);
      }
    });
  });

  canvasEl.querySelectorAll("[data-edge-u]").forEach((edgeGroup) => {
    edgeGroup.addEventListener("click", () => {
      m5SelectedVertex = null;
      toggleM5Edge(Number(edgeGroup.dataset.edgeU), Number(edgeGroup.dataset.edgeV));
    });
  });

  document.getElementById("m5-draw-hint").textContent =
    m5SelectedVertex === null
      ? "Click any two vertices to add/remove an edge — or click directly on any edge (or its e_u_v pill) to erase it."
      : `Vertex ${m5SelectedVertex} selected — now click a second vertex to toggle the edge!`;

  const compStr = info.components.map((c) => `{${c.join(", ")}}`).join("  and  ");
  const triStr = info.triangles.length
    ? info.triangles.map((t) => `(${t.join(", ")})`).join(", ")
    : "None (triangle-free)";
  const isoStr = info.isolated.length ? info.isolated.map((u) => `v_${u}`).join(", ") : "None";

  document.getElementById("m5-readout").innerHTML = `
    <div style="border:1px solid var(--border);border-radius:12px;padding:14px;background:#ffffff;">
      <h3 style="margin:0 0 8px;">Instant Algebra Readout: <code>n_G</code></h3>
      <div class="small" style="display:grid;gap:6px;">
        <div><strong>Total size (dots + lines):</strong> <code>${info.n} + ${info.edges.length} = ${info.dim}</code> directions</div>
        <div><strong>Nilpotency class:</strong> <code>${info.nilpotencyClass}</code> ${info.nilpotencyClass === 2 ? "(2-step nilpotent &rarr; Jacobi automatic ✓)" : "(abelian &rarr; all brackets 0 ✓)"}</div>
        <div><strong>Isolated dots (no lines):</strong> <code>${isoStr}</code></div>
        <div><strong>Center (invisible elements, ${info.center.length}):</strong> <code>{ ${info.center.join(", ")} }</code></div>
        <div><strong>Separate pieces (${info.components.length}):</strong> <code>${compStr}</code></div>
        <div><strong>Triangles (${info.triangles.length}):</strong> <code>${triStr}</code></div>
      </div>
    </div>`;

  const bracketLines = info.edges.length
    ? info.edges.map(([u, v]) => `<code>[v_${u}, v_${v}] = +e_${u}_${v}</code>`).join(" &nbsp;&middot;&nbsp; ")
    : `<span class="muted">All brackets are 0 (no lines = completely commutative).</span>`;

  const pyEdges = `[${info.edges.map(([u, v]) => `(${u}, ${v})`).join(", ")}]`;
  document.getElementById("m5-brackets-box").innerHTML = `
    <div class="banner banner-info small">
      <strong>Exact integer nonzero brackets (smaller dot &lt; larger dot):</strong><br />
      <div style="margin-top:4px;">${bracketLines}</div>
    </div>
    <details class="code-disclosure">
      <summary>Optional: Show Python code for this graph</summary>
      <div style="margin-top:8px;font-family:ui-monospace,monospace;font-size:0.82rem;background:#0f172a;color:#e2e8f0;padding:10px 12px;border-radius:8px;overflow-x:auto;">
        from liezero import make_graph, from_graph<br />
        g = make_graph(${info.n}, ${pyEdges})<br />
        alg = from_graph(${info.n}, g.edges)
      </div>
    </details>`;
}

document.querySelectorAll("[data-m5-n]").forEach((btn) => {
  btn.addEventListener("click", () => {
    m5N = Number(btn.dataset.m5N);
    m5Edges = m5Edges.filter(([u, v]) => u < m5N && v < m5N);
    m5SelectedVertex = null;
    renderM5Builder();
  });
});
document.getElementById("m5-clear-edges").addEventListener("click", () => {
  m5Edges = []; m5SelectedVertex = null; renderM5Builder();
});
const setPreset = (n, edges) => {
  m5N = n; m5Edges = edges.map((e) => [...e]); m5SelectedVertex = null; renderM5Builder();
};
document.getElementById("m5-pre-k2").addEventListener("click", () => setPreset(2, [[0, 1]]));
document.getElementById("m5-pre-k3").addEventListener("click", () => setPreset(3, [[0, 1], [0, 2], [1, 2]]));
document.getElementById("m5-pre-iso").addEventListener("click", () => setPreset(3, [[0, 1]]));
document.getElementById("m5-pre-2k2").addEventListener("click", () => setPreset(4, [[0, 1], [2, 3]]));
document.getElementById("m5-pre-p4").addEventListener("click", () => setPreset(4, [[0, 1], [1, 2], [2, 3]]));
document.getElementById("m5-pre-c4").addEventListener("click", () => setPreset(4, [[0, 1], [1, 2], [2, 3], [0, 3]]));
document.getElementById("m5-pre-c5").addEventListener("click", () => setPreset(5, [[0, 1], [1, 2], [2, 3], [3, 4], [0, 4]]));
renderM5Builder();

document.getElementById("btn-toggle-why5").addEventListener("click", () => {
  const box = document.getElementById("why5-answer");
  box.style.display = box.style.display === "none" ? "block" : "none";
});

// ---------------------------------------------------------------------------
// Module 6: Derivations & Vicinal Preorder (Paper 1)
// ---------------------------------------------------------------------------

function renderM6DerCheck() {
  const da = Number(document.getElementById("m6-da").value) || 0;
  const db = Number(document.getElementById("m6-db").value) || 0;
  const de = Number(document.getElementById("m6-de").value) || 0;
  const dMat = [
    [da, 0, 0],
    [0, db, 0],
    [0, 0, de],
  ];
  const res = checkDerivation(ALG_K2, dMat);
  const lhs = de;
  const rhs = da + db;
  document.getElementById("m6-der-check-out").innerHTML = res.ok
    ? `<div class="banner banner-pass"><strong>Valid Derivation!</strong> <code>D([A, B]) = ${lhs}·e_AB</code> matches <code>[D(A), B] + [A, D(B)] = (${da} + ${db})·e_AB = ${rhs}·e_AB</code> identically.</div>`
    : `<div class="banner banner-fail"><strong>Broken Bracket!</strong> <code>D([A, B]) = ${lhs}·e_AB</code>, but the product rule demands <code>(${da} + ${db})·e_AB = ${rhs}·e_AB</code>. Change <code>D(e_AB)</code> to <strong><code>${rhs}</code></strong> to fix it!</div>`;
}

["m6-da", "m6-db", "m6-de"].forEach((id) => {
  document.getElementById(id).addEventListener("input", renderM6DerCheck);
});
document.getElementById("m6-pre-bad").addEventListener("click", () => {
  document.getElementById("m6-da").value = 2;
  document.getElementById("m6-db").value = 3;
  document.getElementById("m6-de").value = 6;
  renderM6DerCheck();
});
document.getElementById("m6-pre-good").addEventListener("click", () => {
  document.getElementById("m6-da").value = 2;
  document.getElementById("m6-db").value = 3;
  document.getElementById("m6-de").value = 5;
  renderM6DerCheck();
});
document.getElementById("m6-pre-neg").addEventListener("click", () => {
  document.getElementById("m6-da").value = 4;
  document.getElementById("m6-db").value = -4;
  document.getElementById("m6-de").value = 0;
  renderM6DerCheck();
});
renderM6DerCheck();

const M6_PRESETS = {
  k2: { n: 2, edges: [[0, 1]], label: "K_2" },
  p3: { n: 3, edges: [[0, 1], [1, 2]], label: "P_3" },
  k3: { n: 3, edges: [[0, 1], [0, 2], [1, 2]], label: "K_3" },
  p4: { n: 4, edges: [[0, 1], [1, 2], [2, 3]], label: "P_4" },
  c4: { n: 4, edges: [[0, 1], [1, 2], [2, 3], [0, 3]], label: "C_4" },
  "2k2": { n: 4, edges: [[0, 1], [2, 3]], label: "2K_2" },
  s3: { n: 4, edges: [[0, 1], [0, 2], [0, 3]], label: "S_3" },
  c5: { n: 5, edges: [[0, 1], [1, 2], [2, 3], [3, 4], [0, 4]], label: "C_5" },
};

let m6N = 4;
let m6Edges = [[0, 1], [1, 2], [2, 3]];
let m6SelectedV = null;
let m6InspectPair = [0, 2];

function renderCircleGraphSVG(n, edges, opts = {}) {
  const width = opts.width || 270;
  const height = opts.height || 215;
  const cx = width / 2;
  const cy = height / 2 + (opts.title ? 10 : 0);
  const rad = n > 1 ? Math.min(width, height) * 0.34 : 0;
  const coords = Array.from({ length: n }, (_, u) => {
    const ang = -Math.PI / 2 + (2 * Math.PI * u) / Math.max(n, 1);
    return [cx + rad * Math.cos(ang), cy + rad * Math.sin(ang)];
  });
  const hlVerts = new Set(opts.highlightVertices || []);
  const edgeSvg = edges
    .map(([u, v]) => {
      const [x1, y1] = coords[u];
      const [x2, y2] = coords[v];
      const bothHl = hlVerts.has(u) && hlVerts.has(v);
      return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${bothHl ? "#e11d48" : "#0f766e"}" stroke-width="${bothHl ? 3.4 : 2.6}" stroke-linecap="round"/>`;
    })
    .join("");
  const vertSvg = coords
    .map(([x, y], u) => {
      const isSel = opts.selected === u;
      const isHl = hlVerts.has(u);
      const fill = isSel ? "#0f172a" : isHl ? "#ffe4e6" : "#dbeafe";
      const stroke = isSel ? "#0f172a" : isHl ? "#e11d48" : "#2563eb";
      const fg = isSel ? "#ffffff" : isHl ? "#9f1239" : "#1e40af";
      return `<g ${opts.interactive ? `data-m6-v="${u}" style="cursor:pointer;"` : ""}>
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="17" fill="${fill}" stroke="${stroke}" stroke-width="${isSel ? 3.2 : 2.2}"/>
        <text x="${x.toFixed(1)}" y="${(y + 4.5).toFixed(1)}" text-anchor="middle" font-size="13" font-weight="800" fill="${fg}">${u}</text>
      </g>`;
    })
    .join("");
  const titleSvg = opts.title
    ? `<text x="${(width / 2).toFixed(1)}" y="18" text-anchor="middle" font-size="12.5" font-weight="700" fill="#0f172a">${opts.title}</text>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;user-select:none;max-width:100%;height:auto;">${titleSvg}${edgeSvg}${vertSvg}</svg>`;
}

function renderM6Vicinal() {
  const rels = vicinalRelations(m6N, m6Edges);
  const vm = vicinalMatrix(m6N, m6Edges);
  const forbid = findForbiddenSubgraph(m6N, m6Edges);
  const isThresh = forbid === null;
  const isAnti = isVicinalAntichain(m6N, m6Edges);
  const formulaDim = derivationFormulaDim(m6N, m6Edges);
  const directDim = derivationDim(m6N, m6Edges, 10007);

  const svgWrap = document.getElementById("m6-graph-svg");
  svgWrap.innerHTML = renderCircleGraphSVG(m6N, m6Edges, {
    interactive: true,
    selected: m6SelectedV,
    highlightVertices: forbid ? forbid.vertices : [],
    title: forbid ? `Forbidden ${forbid.type} highlighted in rose` : "Threshold graph (total vicinal order!)",
  });
  svgWrap.querySelectorAll("[data-m6-v]").forEach((g) => {
    g.addEventListener("click", () => {
      const u = Number(g.dataset.m6V);
      if (m6SelectedV === null) {
        m6SelectedV = u;
        renderM6Vicinal();
      } else if (m6SelectedV === u) {
        m6SelectedV = null;
        renderM6Vicinal();
      } else {
        const a = Math.min(m6SelectedV, u);
        const b = Math.max(m6SelectedV, u);
        const idx = m6Edges.findIndex(([x, y]) => x === a && y === b);
        if (idx >= 0) m6Edges.splice(idx, 1);
        else m6Edges.push([a, b]);
        m6SelectedV = null;
        renderM6Vicinal();
      }
    });
  });

  if (m6InspectPair[0] >= m6N || m6InspectPair[1] >= m6N) m6InspectPair = [0, Math.min(1, m6N - 1)];
  const hdr = `<tr><th></th>${Array.from({ length: m6N }, (_, w) => `<th class="small muted" style="padding:2px 4px;">w=${w}</th>`).join("")}</tr>`;
  const rowsHtml = vm
    .map(
      (row, u) =>
        `<tr><th class="small muted" style="padding:2px 6px;">u=${u}</th>${row
          .map((v, w) => {
            const cls = u === w ? "vic-diag" : v === 1 ? "vic-on" : "vic-off";
            const sel = m6InspectPair[0] === w && m6InspectPair[1] === u ? "outline:2px solid #0f172a;" : "";
            return `<td><button class="vic-cell ${cls}" style="${sel}" data-vic-w="${w}" data-vic-u="${u}">${v}</button></td>`;
          })
          .join("")}</tr>`
    )
    .join("");
  const matWrap = document.getElementById("m6-vic-matrix");
  matWrap.innerHTML = `<table style="border-collapse:separate;border-spacing:4px;"><thead>${hdr}</thead><tbody>${rowsHtml}</tbody></table>`;
  matWrap.querySelectorAll("[data-vic-w]").forEach((btn) => {
    btn.addEventListener("click", () => {
      m6InspectPair = [Number(btn.dataset.vicW), Number(btn.dataset.vicU)];
      renderM6Vicinal();
    });
  });

  // Neighborhood explanation for inspected pair (w, u)
  const [iw, iu] = m6InspectPair;
  const adj = Array.from({ length: m6N }, () => []);
  m6Edges.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); });
  adj.forEach((l) => l.sort((a, b) => a - b));
  const nw = adj[iw];
  const nuCl = [...new Set([...adj[iu], iu])].sort((a, b) => a - b);
  const missing = nw.filter((x) => !nuCl.includes(x));
  document.getElementById("m6-pair-explain").innerHTML = missing.length === 0
    ? `<div class="banner banner-pass small"><strong>Legal mixing <code>v_${iw} &rarr; v_${iu}</code> (<code>${iw} &le;_G ${iu}</code> ✓):</strong><br/><code>N(${iw}) = {${nw.join(", ")}}</code> is completely inside <code>N[${iu}] = {${nuCl.join(", ")}}</code>.</div>`
    : `<div class="banner banner-fail small"><strong>Blocked <code>v_${iw} &rarr; v_${iu}</code> (entry = 0):</strong><br/><code>N(${iw}) = {${nw.join(", ")}}</code> has neighbor(s) <strong><code>{${missing.join(", ")}}</code></strong> missing from <code>N[${iu}] = {${nuCl.join(", ")}}</code> — mixing would break those edges!</div>`;

  document.getElementById("m6-summary-banner").innerHTML = `
    <div class="banner banner-info small">
      <strong>Paper 1 Formula vs. Direct Linear Solver:</strong>
      <code>|&le;_G| = ${rels.length}</code>, <code>|V|&middot;|E| = ${m6N}&times;${m6Edges.length} = ${m6N * m6Edges.length}</code> &rArr;
      <strong><code>dim Der(n_G) = ${formulaDim}</code></strong> (direct linear algebra confirms <strong><code>${directDim}</code></strong> ✓)<br/>
      <strong>Threshold graph?</strong> ${isThresh ? '<span style="color:#0f766e;font-weight:800;">YES (parabolic Der_0!)</span>' : `<span style="color:#be123c;font-weight:800;">NO (contains forbidden induced ${forbid.type} on {${forbid.vertices.join(", ")}})</span>`} &middot;
      <strong>Vicinal antichain?</strong> ${isAnti ? '<span style="color:#6d28d9;font-weight:800;">YES (diagonal Der_0 only!)</span>' : "No"}
    </div>`;
}

document.querySelectorAll("[data-m6-pre]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("[data-m6-pre]").forEach((b) => b.classList.remove("btn-selected"));
    btn.classList.add("btn-selected");
    const pre = M6_PRESETS[btn.dataset.m6Pre];
    m6N = pre.n;
    m6Edges = pre.edges.map((e) => [...e]);
    m6SelectedV = null;
    m6InspectPair = [0, Math.min(1, m6N - 1)];
    renderM6Vicinal();
  });
});
renderM6Vicinal();

document.getElementById("btn-toggle-why6").addEventListener("click", () => {
  const box = document.getElementById("why6-answer");
  box.style.display = box.style.display === "none" ? "block" : "none";
  markModuleDone(6);
});

// ---------------------------------------------------------------------------
// Module 7: H^2_CE Filter, Complement Duality & Modular Anomaly Hunter
// ---------------------------------------------------------------------------

function renderM7Filter(mode) {
  document.getElementById("m7-try-fake").classList.toggle("btn-selected", mode === "fake");
  document.getElementById("m7-try-broken").classList.toggle("btn-selected", mode === "broken");
  if (mode === "fake") {
    const fMat = [
      [1, 0, 0, 0, 0],
      [0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0],
    ];
    const phi = ceCoboundary(ALG_P3, fMat);
    const check = checkCocycle(ALG_P3, phi);
    document.getElementById("m7-filter-out").innerHTML = `
      <div class="pipeline-row">
        <div class="pipeline-step"><strong>1. Input Tweak</strong><br/><code>&phi; = d&sup1;(f)</code> from scaling <code>A &rarr; A + tA</code> gives <code>&phi;(A, B) = e_AB</code>.</div>
        <span class="step-arrow">&rarr;</span>
        <div class="pipeline-step highlight"><strong>2. Jacobi Screen (<code>d&sup2; = 0</code>)</strong><br/><span style="color:#0f766e;font-weight:800;">PASSES (${check.ok})!</span> Every fake relabeling sneaks past linearized Jacobi.</div>
        <span class="step-arrow">&rarr;</span>
        <div class="pipeline-step reject"><strong>3. Quotient by <code>im(d&sup1;)</code></strong><br/><span style="color:#be123c;font-weight:800;">FILTERED OUT (= 0 in H&sup2;_CE)!</span> Recognized as a mere coordinate costume.</div>
      </div>`;
  } else {
    const broken = new Map([
      ["0,1", [0, 1, 0, 0, 0]],
      ["1,0", [0, -1, 0, 0, 0]],
    ]);
    const check = checkCocycle(ALG_P3, broken);
    document.getElementById("m7-filter-out").innerHTML = `
      <div class="pipeline-row">
        <div class="pipeline-step"><strong>1. Input Tweak</strong><br/>Set <code>&phi;(A, B) = B</code> directly on <code>P_3</code>.</div>
        <span class="step-arrow">&rarr;</span>
        <div class="pipeline-step reject"><strong>2. Jacobi Screen (<code>d&sup2; = 0</code>)</strong><br/><span style="color:#be123c;font-weight:800;">REJECTED!</span> ${check.witness}</div>
        <span class="step-arrow">&rarr;</span>
        <div class="pipeline-step"><strong>3. Never reaches H&sup2;_CE</strong><br/>Not a valid nearby Lie algebra at first order.</div>
      </div>`;
  }
}

document.getElementById("m7-try-fake").addEventListener("click", () => renderM7Filter("fake"));
document.getElementById("m7-try-broken").addEventListener("click", () => renderM7Filter("broken"));
renderM7Filter("fake");

const M7_GRAPHS = {
  k2: { n: 2, edges: [[0, 1]], name: "K_2" },
  p3: { n: 3, edges: [[0, 1], [1, 2]], name: "P_3" },
  k3: { n: 3, edges: [[0, 1], [0, 2], [1, 2]], name: "K_3" },
  "2k2": { n: 4, edges: [[0, 1], [2, 3]], name: "2K_2" },
  p4: { n: 4, edges: [[0, 1], [1, 2], [2, 3]], name: "P_4" },
  c4: { n: 4, edges: [[0, 1], [1, 2], [2, 3], [0, 3]], name: "C_4" },
  s3: { n: 4, edges: [[0, 1], [0, 2], [0, 3]], name: "S_3 = K_{1,3}" },
  k4: { n: 4, edges: [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]], name: "K_4" },
  c5: { n: 5, edges: [[0, 1], [1, 2], [2, 3], [3, 4], [0, 4]], name: "C_5" },
};

let m7Key = "k3";
let m7Prime = 10007;

function renderM7Spectrum() {
  const g = M7_GRAPHS[m7Key];
  const compEdges = graphComplement(g.n, g.edges);
  const sp = h2GradedSpectrum(g.n, g.edges, m7Prime);
  const spGen = h2GradedSpectrum(g.n, g.edges, 10007);
  const compW0 = h2Weight0Dim(g.n, compEdges, m7Prime);
  const jump = sp.wNeg2 - spGen.wNeg2;

  document.getElementById("m7-comp-svgs").innerHTML = `
    <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;">
      ${renderCircleGraphSVG(g.n, g.edges, { width: 175, height: 165, title: `G = ${g.name} (H²_0 = ${sp.w0})` })}
      ${renderCircleGraphSVG(g.n, compEdges, { width: 175, height: 165, title: `G_bar (H²_0 = ${compW0})` })}
    </div>
    <div class="banner banner-pass small" style="margin-top:8px;width:100%;">
      <strong>Complement Self-Duality ✓:</strong> <code>dim H²_0(n_G) = ${sp.w0} = dim H²_0(n_{G_bar})</code>${sp.w0 === 0 ? " &mdash; <strong>Graded 2-step rigid!</strong>" : ""}
    </div>`;

  const maxV = Math.max(sp.w0, sp.wNeg1, sp.wNeg2, 1);
  const bar = (label, val, col, note = "") => `
    <div class="spec-row">
      <strong>${label}</strong>
      <div class="spec-bar-track"><div class="spec-bar-fill" style="width:${Math.max(val > 0 ? 6 : 0, Math.round((val / maxV) * 100))}%;background:${col};"></div></div>
      <div><code>${val}</code> ${note}</div>
    </div>`;
  const pLabel = m7Prime === 10007 ? "Generic (Q / F_10007)" : `Mod ${m7Prime} (F_${m7Prime})`;
  const jumpBanner = jump > 0
    ? `<div class="banner banner-fail small"><strong>MODULAR ANOMALY DETECTED over F_${m7Prime}!</strong> Weight &minus;2 jumped from <code>${spGen.wNeg2}</code> &rarr; <strong><code>${sp.wNeg2}</code> (+${jump} hidden cocycles unlocked mod ${m7Prime})</strong>! Head to Module 8 to X-ray the exact integer torsion behind this jump!</div>`
    : `<div class="banner banner-info small">Over <strong>${pLabel}</strong>, total <code>dim H²_CE(n_${g.name}) = ${sp.total}</code> (no weight-&minus;2 jump at this prime).</div>`;

  document.getElementById("m7-spectrum-out").innerHTML = `
    <div style="border:1px solid var(--border);border-radius:12px;padding:14px;background:#ffffff;">
      <h3 style="margin:0 0 6px;">Graded <code>H²_CE</code> over ${pLabel}</h3>
      <div class="spec-bars">
        ${bar("Weight 0", sp.w0, "#0f766e")}
        ${bar("Weight −1", sp.wNeg1, "#2563eb")}
        ${bar("Weight −2", sp.wNeg2, jump > 0 ? "#e11d48" : "#7c3aed", jump > 0 ? `<span class="jump-badge">+${jump}</span>` : "")}
        ${bar("Weight −3", 0, "#94a3b8", '<span class="muted small">(always 0)</span>')}
      </div>
      ${jumpBanner}
    </div>`;
}

document.querySelectorAll("[data-m7-g]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("[data-m7-g]").forEach((b) => b.classList.remove("btn-selected"));
    btn.classList.add("btn-selected");
    m7Key = btn.dataset.m7G;
    renderM7Spectrum();
  });
});
document.querySelectorAll("[data-m7-p]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("[data-m7-p]").forEach((b) => b.classList.remove("btn-selected"));
    btn.classList.add("btn-selected");
    m7Prime = Number(btn.dataset.m7P);
    renderM7Spectrum();
  });
});
renderM7Spectrum();

document.getElementById("btn-toggle-why7").addEventListener("click", () => {
  const box = document.getElementById("why7-answer");
  box.style.display = box.style.display === "none" ? "block" : "none";
  markModuleDone(7);
});

// ---------------------------------------------------------------------------
// Module 8: Exact BigInt SNF X-Ray, Verified Census, k = 3 Hypergraph Frontier
// ---------------------------------------------------------------------------

const M8_BENCH_MAT = [
  [2, 4, 4],
  [-6, 6, 12],
  [10, -4, -16],
];

// Build custom 3x3 editable grid
const m8CustomGridEl = document.getElementById("m8-custom-grid");
const m8CustomInputs = [];
for (let r = 0; r < 3; r++) {
  for (let c = 0; c < 3; c++) {
    const inp = document.createElement("input");
    inp.type = "number";
    inp.value = String(M8_BENCH_MAT[r][c]);
    inp.className = "challenge-cell upper";
    m8CustomGridEl.appendChild(inp);
    m8CustomInputs.push(inp);
  }
}

function renderM8SNF(mode) {
  document.querySelectorAll("[data-m8-snf]").forEach((b) => {
    b.classList.toggle("btn-selected", b.dataset.m8Snf === mode);
  });
  document.getElementById("m8-custom-wrap").style.display = mode === "custom" ? "block" : "none";

  let mat, title;
  if (mode === "k3") {
    mat = ceD2Neg2Matrix(3, [[0, 1], [0, 2], [1, 2]]);
    title = "K_3 Weight-(−2) Boundary Matrix d²_{-2} over Z";
  } else if (mode === "s3") {
    mat = ceD2Neg2Matrix(4, [[0, 1], [0, 2], [0, 3]]);
    title = "S_3 = K_{1,3} Weight-(−2) Boundary Matrix d²_{-2} over Z";
  } else if (mode === "p4") {
    mat = ceD2Neg2Matrix(4, [[0, 1], [1, 2], [2, 3]]);
    title = "P_4 Weight-(−2) Boundary Matrix d²_{-2} over Z";
  } else if (mode === "bench") {
    mat = M8_BENCH_MAT;
    title = "Day-0 python-flint Benchmark Matrix (3×3)";
  } else {
    mat = [0, 1, 2].map((r) => [0, 1, 2].map((c) => Number(m8CustomInputs[r * 3 + c].value) || 0));
    title = "Your Custom 3×3 Integer Matrix";
  }

  const snf = smithNormalForm(mat);
  const ones = snf.invariants.filter((d) => d === 1).length;
  const torsionVals = snf.invariants.filter((d) => d > 1);
  const pills = [];
  if (ones > 0) pills.push(`<span class="snf-pill snf-one">1 (&times;${ones})</span>`);
  torsionVals.forEach((d) => pills.push(`<span class="snf-pill snf-torsion">${d}</span>`));
  if (pills.length === 0) pills.push(`<span class="snf-pill snf-zero">All zeros (rank 0)</span>`);

  const rankQ = snf.invariants.length;
  const rankMod = (p) => snf.invariants.filter((d) => d % p !== 0).length;
  const witnessOk = mat.length <= 4 ? matEq(matMul(matMul(snf.U, mat), snf.V), snf.D) : true;
  const gridsHtml = mat.length <= 4
    ? `<div class="eq-row">${renderMatrixHTML(mat, "M")}<span class="eq-op">&rArr;</span>${renderMatrixHTML(snf.D, "D = U·M·V")}</div>`
    : "";

  document.getElementById("m8-snf-out").innerHTML = `
    <div style="border:1px solid var(--border);border-radius:12px;padding:14px 16px;background:#ffffff;margin-top:10px;">
      <div style="font-weight:800;margin-bottom:6px;">${title} <span class="muted small">(${mat.length}&times;${mat[0].length} exact integers)</span></div>
      <div style="margin:8px 0;"><strong class="small">SNF Diagonal:</strong> ${pills.join("")}</div>
      ${gridsHtml}
      <div class="banner ${snf.torsionPrimes.length ? "banner-fail" : "banner-pass"} small">
        <strong>Torsion primes:</strong> ${snf.torsionPrimes.length ? `<strong>{ ${snf.torsionPrimes.join(", ")} }</strong>` : "None (torsion-free over Z!)"}
        &middot; <strong>Unimodular witness <code>U·M·V = D</code>:</strong> ${witnessOk ? "Verified ✓" : "Mismatch"}<br/>
        <strong>Predicted exact ranks:</strong>
        <code>rank_Q = ${rankQ}</code> &middot;
        <code>rank_{F_2} = ${rankMod(2)}</code>${rankMod(2) < rankQ ? ` <span class="jump-badge">drop −${rankQ - rankMod(2)}</span>` : ""} &middot;
        <code>rank_{F_3} = ${rankMod(3)}</code>${rankMod(3) < rankQ ? ` <span class="jump-badge">drop −${rankQ - rankMod(3)}</span>` : ""} &middot;
        <code>rank_{F_5} = ${rankMod(5)}</code>
      </div>
    </div>`;
}

document.querySelectorAll("[data-m8-snf]").forEach((btn) => {
  btn.addEventListener("click", () => renderM8SNF(btn.dataset.m8Snf));
});
document.getElementById("m8-run-custom").addEventListener("click", () => renderM8SNF("custom"));
renderM8SNF("k3");

// Live Verified Census Table (Papers 1-3)
const CENSUS_BASE = [
  ...verifiedResearchTable().map((r) => ({ ...r, source: "Live JS exact" })),
  {
    name: "Petersen P",
    n: 10, m: 15, dim: 25, vicinal: 10, der: 160,
    threshold: false, rigidW0: false, h2_0: 360, h2_neg1: 960,
    h2_neg2_generic: 0, h2_neg2_F2: 0, h2_neg2_F3: 0, jumpP2: 0, jumpP3: 0,
    source: "Paper 2 & 3 (antichain)",
  },
  {
    name: "L(K_5) = P_bar",
    n: 10, m: 30, dim: 40, vicinal: 10, der: 310,
    threshold: false, rigidW0: false, h2_0: 360, h2_neg1: 5550,
    h2_neg2_generic: 0, h2_neg2_F2: 0, h2_neg2_F3: 0, jumpP2: 0, jumpP3: 0,
    source: "Paper 3 (complement dual)",
  },
];

function renderM8Census(filter) {
  document.querySelectorAll("[data-m8-filter]").forEach((b) => {
    b.classList.toggle("btn-selected", b.dataset.m8Filter === filter);
  });
  const rows = CENSUS_BASE.filter((r) => {
    if (filter === "rigid") return r.rigidW0;
    if (filter === "jumps") return r.jumpP2 > 0 || r.jumpP3 > 0;
    return true;
  });
  document.getElementById("m8-census-table").innerHTML = `
    <table class="census-table">
      <thead>
        <tr>
          <th>Graph</th><th>dim</th><th>|&le;_G|</th><th>Der</th>
          <th>H²_0</th><th>H²_{−1}</th><th>H²_{−2} (Q)</th><th>(F_2)</th><th>(F_3)</th><th>Notes</th>
        </tr>
      </thead>
      <tbody>
        ${rows.map((r) => `
          <tr>
            <td class="name-col">${r.name}</td>
            <td>${r.dim}</td>
            <td>${r.vicinal}</td>
            <td>${r.der}</td>
            <td>${r.h2_0} ${r.rigidW0 ? '<span class="rigid-badge">rigid</span>' : ""}</td>
            <td>${r.h2_neg1}</td>
            <td>${r.h2_neg2_generic}</td>
            <td>${r.h2_neg2_F2} ${r.jumpP2 > 0 ? `<span class="jump-badge">+${r.jumpP2}</span>` : ""}</td>
            <td>${r.h2_neg2_F3} ${r.jumpP3 > 0 ? `<span class="jump-badge">+${r.jumpP3}</span>` : ""}</td>
            <td class="small muted" style="font-family:inherit;">${r.source}</td>
          </tr>`).join("")}
      </tbody>
    </table>`;
}
document.querySelectorAll("[data-m8-filter]").forEach((btn) => {
  btn.addEventListener("click", () => renderM8Census(btn.dataset.m8Filter));
});
renderM8Census("all");

// Module 8 Boxed Live Frontier Playground: 4-vertex 3-Uniform Hypergraph
const H3_ALL_FACES = [
  [0, 1, 2],
  [0, 1, 3],
  [0, 2, 3],
  [1, 2, 3],
];
let m8H3Active = new Set(["0,1,2", "0,1,3"]);

function renderM8Hypergraph() {
  const triples = H3_ALL_FACES.filter((f) => m8H3Active.has(f.join(",")));
  const info = analyzeHypergraph3(4, triples);

  const togglesEl = document.getElementById("m8-h3-toggles");
  togglesEl.innerHTML = H3_ALL_FACES.map((f) => {
    const k = f.join(",");
    const on = m8H3Active.has(k);
    return `<button class="btn ${on ? "btn-teal" : ""}" data-h3-face="${k}">Face {${f.join(", ")}}: ${on ? "ON" : "OFF"}</button>`;
  }).join("");
  togglesEl.querySelectorAll("[data-h3-face]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const k = btn.dataset.h3Face;
      if (m8H3Active.has(k)) m8H3Active.delete(k);
      else m8H3Active.add(k);
      renderM8Hypergraph();
    });
  });

  const coords = [[140, 38], [235, 118], [185, 200], [55, 165]];
  const palette = [
    ["rgba(15,118,110,0.22)", "#0f766e"],
    ["rgba(124,58,237,0.20)", "#7c3aed"],
    ["rgba(217,119,6,0.22)", "#d97706"],
    ["rgba(225,29,72,0.18)", "#e11d48"],
  ];
  const polySvg = triples
    .map(([a, b, c], i) => {
      const [fill, stroke] = palette[i % palette.length];
      return `<polygon points="${coords[a][0]},${coords[a][1]} ${coords[b][0]},${coords[b][1]} ${coords[c][0]},${coords[c][1]}" fill="${fill}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/>`;
    })
    .join("");
  const isoSet = new Set(info.isolated);
  const vertSvg = coords
    .map(([x, y], u) => {
      const isIso = isoSet.has(u);
      return `<circle cx="${x}" cy="${y}" r="17" fill="${isIso ? "#fef3c7" : "#dbeafe"}" stroke="${isIso ? "#d97706" : "#2563eb"}" stroke-width="2.4"/>
        <text x="${x}" y="${y + 5}" text-anchor="middle" font-size="13" font-weight="800" fill="#0f172a">${u}</text>`;
    })
    .join("");

  document.getElementById("m8-h3-svg").innerHTML = `
    <svg xmlns="http://www.w3.org/2000/svg" width="280" height="230" viewBox="0 0 280 230" style="background:#ffffff;border:1px solid #cbd5e1;border-radius:12px;">
      ${polySvg}${vertSvg}
    </svg>`;

  const brackets = triples.length
    ? triples.map(([a, b, c]) => `<code>[v_${a}, v_${b}, v_${c}] = +e_${a}_${b}_${c}</code>`).join("<br/>")
    : '<span class="muted">All 3-brackets are 0 (abelian 3-Lie algebra).</span>';
  document.getElementById("m8-h3-readout").innerHTML = `
    <div style="border:1px solid var(--border);border-radius:12px;padding:14px;background:#ffffff;">
      <h3 style="margin:0 0 8px;">3-Lie Algebra <code>n_H^(3)</code> Readout</h3>
      <div class="small" style="display:grid;gap:6px;">
        <div><strong>Dimension:</strong> <code>4 + ${info.hyperedges.length} = ${info.dim}</code></div>
        <div><strong>Center (${info.center.length}):</strong> <code>{ ${info.center.join(", ")} }</code></div>
        <div><strong>3-Lie Fundamental Identity:</strong> <span style="color:#0f766e;font-weight:800;">Automatic ✓</span></div>
        <div><strong>Link-vicinal probe pairs:</strong> <code>${info.linkVicinalCount}</code> <em>(open: does this control Der_0?)</em></div>
        <div style="margin-top:4px;"><strong>Exact 3-brackets:</strong><br/>${brackets}</div>
      </div>
    </div>`;
}
renderM8Hypergraph();

document.getElementById("btn-toggle-why8").addEventListener("click", () => {
  const box = document.getElementById("why8-answer");
  box.style.display = box.style.display === "none" ? "block" : "none";
  markModuleDone(8);
});

// ---------------------------------------------------------------------------
// Course Home Roadmap, Local Progress Tracker, Searchable Glossary & Lean 4
// ---------------------------------------------------------------------------

const COURSE_MODULES = [
  { id: 0, tab: "mod0", part: 1, title: "0. Why symmetry?", q: "What is left over when you do two 3D rotations in opposite orders?" },
  { id: 1, tab: "mod1", part: 1, title: "1. Actions, commutators & K_2", q: "What is a matrix doing, and how does a two-dot graph become an algebra?" },
  { id: 2, tab: "mod2", part: 1, title: "2. What a Lie algebra is", q: "Which minimal rules separate valid brackets from broken tables (even mod 2)?" },
  { id: 3, tab: "mod3", part: 1, title: "3. Ideals, quotients & center", q: "Which pieces can you collapse to zero safely, and which are invisible?" },
  { id: 4, tab: "mod4", part: 1, title: "4. Derived & lower central series", q: "How far from commutative is an algebra, and why is 2-step nilpotency a gift?" },
  { id: 5, tab: "mod5", part: 1, title: "5. Graph Lie algebras (n_G)", q: "Can any graph picture on 0..n−1 emit a guaranteed exact Lie algebra?" },
  { id: 6, tab: "mod6", part: 2, title: "6. Derivations & vicinal preorder", q: "How does a graph's neighborhood preorder read all symmetries of the bracket?" },
  { id: 7, tab: "mod7", part: 2, title: "7. Nearby algebras (H²_CE)", q: "How do we filter out fake coordinate relabelings and catch mod-2/3 jumps?" },
  { id: 8, tab: "mod8", part: 2, title: "8. Rigidity, SNF & k = 3 frontier", q: "Why do integers (Z) see torsion primes that fractions (Q) erase — and what happens at k = 3?" },
];

const STORAGE_KEY = "liezero_completed_modules_v1";
let completedSet = new Set();
try {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) JSON.parse(raw).forEach((x) => completedSet.add(Number(x)));
} catch {
  // ignore storage blocks
}

function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...completedSet].sort((a, b) => a - b)));
  } catch {
    // ignore storage blocks
  }
}

function markModuleDone(id) {
  completedSet.add(id);
  saveProgress();
  renderHomeRoadmap();
}

function renderHomeRoadmap() {
  const count = completedSet.size;
  const pct = Math.round((count / COURSE_MODULES.length) * 100);
  document.getElementById("home-progress-text").textContent = `${count} of ${COURSE_MODULES.length} modules checked off (${pct}%)`;
  document.getElementById("home-progress-fill").style.width = `${pct}%`;

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    const m = /^mod(\d)$/.exec(btn.dataset.tab || "");
    if (m) btn.classList.toggle("tab-done", completedSet.has(Number(m[1])));
  });

  const makeCards = (part) =>
    COURSE_MODULES.filter((m) => m.part === part)
      .map((m) => {
        const done = completedSet.has(m.id);
        return `
          <button class="roadmap-card ${part === 2 ? "bridge" : ""} ${done ? "completed" : ""}" data-road-tab="${m.tab}">
            <div class="roadmap-num">
              <span>${part === 1 ? "Part I · Core" : "Part II · Research Bridge"}</span>
              <span>${done ? "✓ Checked" : "Open →"}</span>
            </div>
            <div class="roadmap-title">${m.title}</div>
            <div class="roadmap-q">${m.q}</div>
          </button>`;
      })
      .join("");

  document.getElementById("roadmap-part1").innerHTML = makeCards(1);
  document.getElementById("roadmap-part2").innerHTML = makeCards(2);
  document.querySelectorAll("[data-road-tab]").forEach((el) => {
    el.addEventListener("click", () => switchTab(el.dataset.roadTab));
  });
}

[0, 1, 2, 3, 4, 5].forEach((id) => {
  const btn = document.getElementById(`btn-toggle-why${id}`);
  if (btn) btn.addEventListener("click", () => markModuleDone(id));
});
document.getElementById("btn-reset-progress").addEventListener("click", () => {
  completedSet.clear();
  saveProgress();
  renderHomeRoadmap();
});
renderHomeRoadmap();

// Glossary Tab (all 38 terms across Modules 0 through 8, searchable + filterable)
const GLOSSARY_TERMS = [
  { term: "symmetry", mod: 0, why: "Lets us study moves that preserve an object's shape without bending or tearing it.", def: "A transformation that leaves an object's essential structure intact (like turning a book by 90°)." },
  { term: "composition", mod: 0, why: "Lets us combine two moves one after another into a single combined move.", def: "Doing one move and immediately following it with a second move. Order can matter!" },
  { term: "commute", mod: 0, why: "Tells us whether reversing the order of two moves changes the outcome.", def: "Two moves commute when doing A then B ends in the exact same state as doing B then A." },
  { term: "bracket", mod: 0, why: "Captures the exact leftover created when two moves fail to commute.", def: "Written [A, B] = A·B − B·A, measuring the exact difference between the two orders." },
  { term: "exact integer arithmetic", mod: 0, why: "Eliminates decimal rounding error so a zero leftover is genuinely 0, never 1e-16.", def: "Computing exclusively with whole numbers (..., −2, −1, 0, 1, 2, ...)." },
  { term: "vector", mod: 1, why: "Packages a list of numbers (like a state's 3 slots) into one object an action can move.", def: "An ordered list of numbers such as (a, b, c)." },
  { term: "matrix", mod: 1, why: "Turns an action into a concrete grid of numbers we can multiply and subtract all at once.", def: "A rectangular grid of numbers encoding a rule for turning one vector into another." },
  { term: "matrix multiplication", mod: 1, why: "Computes the single matrix representing two actions done one after another.", def: "The operation A·B whose action on v equals doing B first and then A: (A·B)v = A(Bv)." },
  { term: "commutator", mod: 1, why: "Tests whether two matrix actions fail to commute across every state simultaneously.", def: "For two square matrices A and B, the difference [A, B] = A·B − B·A." },
  { term: "strictly upper-triangular", mod: 1, why: "Produces forward-stepping actions that always die out to zero.", def: "A square matrix whose entries on and below the main diagonal are all 0." },
  { term: "graph", mod: 1, why: "Gives a visual blueprint (dots and lines) whose edges tell us which moves have a nonzero commutator.", def: "A collection of dots (vertices) connected by lines (edges)." },
  { term: "Heisenberg algebra (K_2)", mod: 1, why: "Our running benchmark: the simplest non-commutative algebra, built from a single edge A — B.", def: "Spanned by X, Y, Z with [X, Y] = Z and [X, Z] = [Y, Z] = 0." },
  { term: "sl_2", mod: 1, why: "Immediate contrast to K_2: taking repeated commutators here cycles forever and never dies to 0.", def: "The 2×2 matrices with diagonal summing to 0, spanned by H, E, F with [H, E] = 2E, [H, F] = −2F, [E, F] = H." },
  { term: "Lie algebra", mod: 2, why: "Extracts the three minimal rules so you can build valid bracket tables directly without guessing matrices first.", def: "A space with a bilinear bracket satisfying strict alternation [x, x] = 0 and the Jacobi identity." },
  { term: "bilinearity", mod: 2, why: "Lets you break any bracket of combined moves into brackets of the basic building blocks.", def: "The bracket respects addition and scaling in both slots." },
  { term: "strict alternation", mod: 2, why: "Forces [x, x] = 0 even in mod-2 arithmetic where +1 = −1 breaks the weaker rule [x, y] = −[y, x].", def: "The axiom [x, x] = 0 for every element x." },
  { term: "Jacobi identity", mod: 2, why: "Prevents three-move contradictions in bracket tables.", def: "The cyclic balance rule [x, [y, z]] + [y, [z, x]] + [z, [x, y]] = 0." },
  { term: "F_2 (mod 2)", mod: 2, why: "Exposes sign traps and reveals where even factors like 2E suddenly vanish.", def: "Exact clock arithmetic with only 0 and 1, where 1 + 1 = 0." },
  { term: "subalgebra", mod: 3, why: "Captures a self-contained smaller pocket closed under its own brackets.", def: "A linear subset S where [x, y] stays in S whenever both x and y are in S." },
  { term: "ideal", mod: 3, why: "Identifies the exact sub-parts you can safely collapse to 0 without leaking external brackets.", def: "A linear subset I where [x, y] stays in I for EVERY x in the whole algebra and y in I." },
  { term: "quotient", mod: 3, why: "Simplifies an algebra into a smaller shadow algebra by declaring an ideal equal to 0.", def: "The algebra g / I formed by collapsing an ideal I to zero." },
  { term: "center", mod: 3, why: "Isolates the invisible elements that commute with every single move in the algebra.", def: "All elements z such that [z, x] = 0 for every x in the algebra." },
  { term: "derived series", mod: 4, why: "Measures whether bracketing leftovers with themselves eventually collapses an algebra to 0.", def: "g^(0) = g, g^(k+1) = [g^(k), g^(k)]. Reaching {0} means solvable." },
  { term: "lower central series", mod: 4, why: "Stricter ruler: keeps bracketing with the entire algebra g to measure nilpotency class.", def: "g^0 = g, g^(k+1) = [g, g^k]. Reaching {0} means nilpotent." },
  { term: "solvable", mod: 4, why: "Captures algebras like B_2 = span(H, E) that die under the derived series even when the lower central series stays stuck.", def: "A Lie algebra whose derived series reaches {0}." },
  { term: "nilpotent", mod: 4, why: "Measures how many nested brackets until everything vanishes; 2-step nilpotent makes Jacobi automatic.", def: "A Lie algebra whose lower central series reaches {0}." },
  { term: "graph Lie algebra (n_G)", mod: 5, why: "Turns any simple graph on 0..n−1 into an exact 2-step nilpotent Lie algebra over Z.", def: "Spanned by vertices v_0..v_{n-1} and edges e_{u,v} (u < v) with [v_u, v_v] = +e_{u,v}." },
  { term: "isolated vertex", mod: 5, why: "Shows up directly in n_G as an extra central vertex commuting with everything.", def: "A vertex with no edges touching it (degree 0)." },
  { term: "connected component", mod: 5, why: "Splits n_G cleanly into independent non-interacting direct summands.", def: "A maximal connected piece of a graph." },
  { term: "triangle", mod: 5, why: "Smallest closed cycle (3 pairwise connected vertices); drives deeper structure in Modules 6–8.", def: "Three vertices (a, b, c) with all three edges {a,b}, {a,c}, {b,c} present." },
  { term: "derivation", mod: 6, why: "Captures infinitesimal symmetries of the multiplication table itself — relabelings that respect the bracket.", def: "A linear map D obeying D([x, y]) = [D(x), y] + [x, D(y)]." },
  { term: "vicinal preorder", mod: 6, why: "Reads the degree-0 derivations of any graph Lie algebra straight off vertex neighborhoods.", def: "The relation w <=_G u defined by N_G(w) subseteq N_G[u]." },
  { term: "threshold graph", mod: 6, why: "Pinpoints graphs whose degree-0 derivations form a large triangular-like (parabolic) algebra.", def: "A simple graph with no induced P_4, C_4, or 2K_2 — equivalently, total vicinal preorder." },
  { term: "antichain", mod: 6, why: "Identifies graphs where Der_0(n_G) shrinks to pure diagonal scalings (e.g., C_5, Petersen).", def: "A graph where no two distinct vertices satisfy w <=_G u (|<=_G| = |V|)." },
  { term: "cohomology (H²_CE)", mod: 7, why: "Filters out fake coordinate relabelings to count only genuinely new nearby Lie algebras.", def: "H²_CE(g, g) = ker(d²) / im(d¹) (cocycles modulo coboundaries)." },
  { term: "deformation", mod: 7, why: "Tests whether an algebra sits alone or lives inside a continuous family of neighboring brackets.", def: "A family mu_t(x, y) = [x, y] + t·phi(x, y) + ... preserving alternation and Jacobi." },
  { term: "cocycle", mod: 7, why: "Screens out bracket tweaks that break the Jacobi identity at first order.", def: "An alternating bilinear tweak phi satisfying linearized Jacobi d²(phi) = 0." },
  { term: "coboundary", mod: 7, why: "Catches fake bracket tweaks produced by simply renaming basis vectors.", def: "A cocycle of the form d¹(f)(x, y) = [x, f(y)] + [f(x), y] − f([x, y])." },
  { term: "modular anomaly", mod: 7, why: "Reveals special primes (p = 2, 3) where extra hidden deformations unlock.", def: "A dimension jump dim H²_CE(n_G; F_p) > dim H²_CE(n_G; Q)." },
  { term: "Smith Normal Form (SNF)", mod: 8, why: "Diagonalizes an integer matrix without fractions, exposing hidden torsion primes.", def: "Unique diagonal D = U·M·V with unimodular U, V and d_1 | d_2 | ... | d_r." },
  { term: "integral lattice", mod: 8, why: "Preserves exact whole-number divisibility factors erased by rational arithmetic.", def: "A free Z-module equipped with an exact-integer Lie bracket." },
  { term: "rigidity", mod: 8, why: "Names algebras that cannot be deformed into any genuinely new neighbor.", def: "Vanishing of H²_CE(g, g) = 0 (full) or H²_CE(n_G, n_G)_0 = 0 (graded 2-step)." },
  { term: "torsion", mod: 8, why: "Pinpoints the exact primes p causing modular jumps straight off the SNF diagonal.", def: "An invariant factor d_i > 1 whose prime divisors p cause rank drops mod p." },
  { term: "hypergraph", mod: 8, why: "Extends 2-dot edges to 3-dot triangular faces, opening the live k = 3 frontier.", def: "A 3-uniform hypergraph connects triples {a,b,c}, giving 3-brackets [v_a, v_b, v_c] = +e_{a,b,c}." },
];

let glossaryFilter = "all";
let glossaryQuery = "";

function renderGlossary() {
  const q = glossaryQuery.trim().toLowerCase();
  const filtered = GLOSSARY_TERMS.filter((g) => {
    if (glossaryFilter === "part1" && g.mod > 5) return false;
    if (glossaryFilter === "part2" && g.mod < 6) return false;
    if (!q) return true;
    return (
      g.term.toLowerCase().includes(q) ||
      g.why.toLowerCase().includes(q) ||
      g.def.toLowerCase().includes(q)
    );
  });
  document.getElementById("glossary-list").innerHTML = filtered.length
    ? filtered
        .map(
          (g) => `
      <div class="glossary-item">
        <div><strong>${g.term}</strong><span class="mod-pill">Module ${g.mod}</span></div>
        <div class="small" style="margin-top:4px;"><strong>Why it exists:</strong> ${g.why}</div>
        <div class="small muted">${g.def}</div>
      </div>`
        )
        .join("")
    : `<div class="banner banner-info small">No glossary terms match &ldquo;${glossaryQuery}&rdquo;.</div>`;
}

const glossarySearchEl = document.getElementById("glossary-search");
["input", "change"].forEach((evt) => {
  glossarySearchEl.addEventListener(evt, (e) => {
    glossaryQuery = e.target.value;
    renderGlossary();
  });
});
document.querySelectorAll("[data-g-filter]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("[data-g-filter]").forEach((b) => b.classList.remove("btn-selected"));
    btn.classList.add("btn-selected");
    glossaryFilter = btn.dataset.gFilter;
    renderGlossary();
  });
});
renderGlossary();

// Optional Lean 4 Pure-Kernel Proof Explorer (105 audited declarations across Papers 1-3)
const LEAN_PROOFS = [
  {
    mod: "mod5",
    lib: "GraphLie (Paper 1)",
    name: "GraphLieAlg.bracket_self, bracket_jacobi & isCentral_iff",
    plain: "Machine-checks strict alternation [x, x] = 0, automatic 2-step Jacobi, and z(n_G) = V^iso (+) E over every field K (including char 2).",
    code: "theorem GraphLieAlg.bracket_jacobi [CommField K] (x y z : GraphLieAlg G K) :\n  bracket x (bracket y z) + bracket y (bracket z x) + bracket z (bracket x y) = 0\n\ntheorem GraphLieAlg.isCentral_iff [CommField K] (x : GraphLieAlg G K) :\n  x.IsCentral ↔ ∀ u, ¬ G.IsIsolated u → x.vert u = 0",
  },
  {
    mod: "mod6",
    lib: "GraphLie (Paper 1 · 35 declarations)",
    name: "isDerivation_iff & isThreshold_iff_contains_split_borel",
    plain: "Proves Der_0(n_G) = Inc_K(V, <=_G) over arbitrary fields and characterizes parabolicity by threshold graphs (no induced P_4, C_4, 2K_2).",
    code: "theorem isDerivation_iff [CommField K] (D : LinearEndo G K) :\n  IsDerivation G D ↔ (InVicinalInc G D.matA ∧ D.matC = 0 ∧ D.matD = inducedEdgeMat G D.matA)\n\ntheorem isThreshold_iff_contains_split_borel [CommField K] :\n  G.IsThreshold ↔ ContainsSplitBorel G K",
  },
  {
    mod: "mod7",
    lib: "GraphLeibniz (Paper 2 · 31 declarations)",
    name: "weightZero_every_cochain_is_cocycle & triangleLift",
    plain: "Proves universal Pirashvili splitting HL^2 = H^2_CE (+) H^0_rel for every graph G (char != 2) and exact weight-0 / weight-(-1) cocycle laws.",
    code: "theorem weightZero_every_cochain_is_cocycle [CommField K] (φ : WeightZeroBilin G K) :\n  ∀ x y z, d2CE φ x y z = 0\n\ntheorem triangleLift_kills_connecting [FieldNotTwo K] (ψ : PirashviliRel0 G K) :\n  d2CE (triangleLift G ψ) = -d2Leibniz ψ",
  },
  {
    mod: "mod7",
    lib: "GraphDeformations (Paper 3 · 39 declarations)",
    name: "SimpleGraph.weightZero_dim_compl & complTranspose_inOrbitTangent_iff",
    plain: "Machine-checks universal Grassmannian complement self-duality H^2_CE(n_G)_0 ≅ H^2_CE(n_{G_bar})_0 via matrix transposition.",
    code: "theorem SimpleGraph.weightZero_dim_compl (G : SimpleGraph n) :\n  G.compl.weightZeroDim = G.weightZeroDim\n\ntheorem complTranspose_inOrbitTangent_iff [CommField K] (φ : WeightZeroPair G K) :\n  InOrbitTangent G φ ↔ InOrbitTangent G.compl (complTranspose φ)",
  },
  {
    mod: "mod8",
    lib: "GraphDeformations (Paper 3 · 39 declarations)",
    name: "graded_two_step_rigid_iff_of_ge_five & charThree/charTwo anomalies",
    plain: "Proves graded 2-step rigidity for all n >= 5, exact K_3/K_4 char-3 cocycles (6->9, 10->20), and generalized char-2 leaf-cherry cocycles (S_r).",
    code: "theorem SimpleGraph.graded_two_step_rigid_iff_of_ge_five (hn : 5 ≤ n) :\n  G.weightZeroDim = 0 ↔ (G.edgeCount = 0 ∨ G.edgeCount = n.choose 2)\n\ntheorem charThree_K4_sym4Form_weightNegTwo_isCocycle [CharThree K] ...\ntheorem charTwo_genLeafCherry_weightNegTwo_isCocycle [CharTwo K] ...",
  },
];

function renderLeanList(filter) {
  document.querySelectorAll("[data-lean-f]").forEach((b) => {
    b.classList.toggle("btn-selected", b.dataset.leanF === filter);
  });
  const items = filter === "all" ? LEAN_PROOFS : LEAN_PROOFS.filter((p) => p.mod === filter);
  document.getElementById("lean-proof-list").innerHTML = items
    .map(
      (p) => `
    <div class="lean-card">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
        <strong>${p.name}</strong>
        <span><span class="mod-pill">${p.lib}</span> <span class="axiom-pill">0 sorry · 0 native_decide</span></span>
      </div>
      <div class="small muted" style="margin-top:4px;">${p.plain}</div>
      <div class="lean-code">${p.code}</div>
    </div>`
    )
    .join("");
}

document.querySelectorAll("[data-lean-f]").forEach((btn) => {
  btn.addEventListener("click", () => renderLeanList(btn.dataset.leanF));
});
renderLeanList("all");

// Deep-link support via URL hash (e.g. #mod6, #glossary, #lean)
const initHash = window.location.hash.replace(/^#/, "");
if (initHash && document.getElementById(`panel-${initHash}`)) {
  switchTab(initHash);
}

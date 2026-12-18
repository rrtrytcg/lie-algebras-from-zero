import {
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
  applyMove,
  centerBasis,
  checkIdealSubset,
  checkM1Challenge,
  checkSkewSymmetry,
  checkStrictAlternation,
  checkSubalgebraSubset,
  commutator,
  formatAlgVec,
  identityMat,
  isZeroMat,
  jacobiSumMat,
  matAdd,
  matEq,
  matMod,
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
let jacAlg = "so3";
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
    triple = [L_X, L_Y, L_Z];
    names = ["L_x", "L_y", "L_z"];
  } else if (jacAlg === "k2") {
    triple = [K2_X, K2_Y, K2_Z];
    names = ["X", "Y", "Z"];
  } else {
    triple = [SL2_H, SL2_E, SL2_F];
    names = ["H", "E", "F"];
  }
  const [A, B, C] = triple;
  const [nA, nB, nC] = names;

  // Normal matrix terms vs sabotaged sign flip on the first outer bracket
  let t1 = commutator(A, commutator(B, C));
  let t2 = commutator(B, commutator(C, A));
  let t3 = commutator(C, commutator(A, B));
  if (jacSabotage) {
    // Flip a bracket sign in a way that actually breaks Jacobi on every non-trivial triple
    if (jacAlg === "so3") {
      // Sabotage [L_x, [L_y, L_z]] = [L_x, L_x] = 0 -> use mixed triple (L_x, L_y, L_x + L_z)
      const Cmix = matAdd(L_X, L_Z);
      t1 = matScale(-1, commutator(L_X, commutator(L_Y, Cmix)));
      t2 = commutator(L_Y, commutator(Cmix, L_X));
      t3 = commutator(Cmix, commutator(L_X, L_Y));
      const total = matAdd(matAdd(t1, t2), t3);
      document.getElementById("m2-jacobi-out").innerHTML = `
        <div class="small muted">Testing triple <code>(L_x, L_y, L_x + L_z)</code> with first sign sabotaged:</div>
        <div class="eq-row">
          ${renderMatrixHTML(t1, "−[L_x, [L_y, L_x+L_z]]")}
          <span class="eq-op">+</span>
          ${renderMatrixHTML(t2, "[L_y, [L_x+L_z, L_x]]")}
          <span class="eq-op">+</span>
          ${renderMatrixHTML(t3, "[L_x+L_z, [L_x, L_y]]")}
          <span class="eq-op">=</span>
          ${renderMatrixHTML(total, "Sum (NONZERO ✗)")}
        </div>
        <div class="banner banner-fail small"><strong>JACOBI BROKEN!</strong> Flipping a single sign destroys the cyclic cancellation — the three leftovers no longer add to 0!</div>`;
      return;
    } else if (jacAlg === "k2") {
      // Sabotage K_2 by changing [X, Z] from 0 to +X (so [Z, X] = -X) on triple (X, Y, Z):
      // [X, [Y, Z]] = [X, 0] = 0
      // [Y, [Z, X]] = [Y, -X] = +Z
      // [Z, [X, Y]] = [Z, Z] = 0
      // Sum = Z != 0!
      const z3 = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
      document.getElementById("m2-jacobi-out").innerHTML = `
        <div class="small muted">Sabotaged K_2 by setting <code>[X, Z] = +X</code> (so <code>[Z, X] = −X</code>) on triple <code>(X, Y, Z)</code>:</div>
        <div class="eq-row">
          ${renderMatrixHTML(z3, "[X, [Y, Z]] = 0")}
          <span class="eq-op">+</span>
          ${renderMatrixHTML(K2_Z, "[Y, [Z, X]] = [Y, −X] = Z")}
          <span class="eq-op">+</span>
          ${renderMatrixHTML(z3, "[Z, [X, Y]] = [Z, Z] = 0")}
          <span class="eq-op">=</span>
          ${renderMatrixHTML(K2_Z, "Sum = Z (BROKEN ✗)")}
        </div>
        <div class="banner banner-fail small"><strong>JACOBI BROKEN!</strong> Changing just <code>[X, Z]</code> from <code>0</code> to <code>X</code> makes the Jacobi sum equal <code>Z ≠ 0</code> — the table contradicts itself!</div>`;
      return;
    } else {
      t1 = matScale(-1, t1);
      // For sl_2, test (H, E, F) with sabotaged [E, F] -> -H:
      const b1 = commutator(SL2_H, matScale(-1, SL2_H)); // 0
      const b2 = commutator(SL2_E, commutator(SL2_F, SL2_H)); // [E, 2F] = 2H -> with sabotaged [E,F]=-H gives -2H
      const b3 = commutator(SL2_F, commutator(SL2_H, SL2_E)); // [F, 2E] = -2H -> with sabotaged gives +2H
      // Even cleaner: sabotage [H, E] = +2E -> -2E on triple (H, E, F)!
      const s1 = commutator(SL2_H, commutator(SL2_E, SL2_F)); // [H, H] = 0
      const s2 = commutator(SL2_E, commutator(SL2_F, SL2_H)); // [E, 2F] = 2H
      const s3 = commutator(SL2_F, matScale(-2, SL2_E)); // [F, -2E] = +2H!
      const total = matAdd(matAdd(s1, s2), s3); // 4H != 0!
      document.getElementById("m2-jacobi-out").innerHTML = `
        <div class="small muted">Sabotaged <code>[H, E]</code> from <code>+2E</code> to <code>−2E</code> on triple <code>(H, E, F)</code>:</div>
        <div class="eq-row">
          ${renderMatrixHTML(s1, "[H, [E, F]] = 0")}
          <span class="eq-op">+</span>
          ${renderMatrixHTML(s2, "[E, [F, H]] = 2H")}
          <span class="eq-op">+</span>
          ${renderMatrixHTML(s3, "[F, −2E] = +2H")}
          <span class="eq-op">=</span>
          ${renderMatrixHTML(total, "Sum = 4H (BROKEN ✗)")}
        </div>
        <div class="banner banner-fail small"><strong>JACOBI BROKEN!</strong> Flipping just one sign in <code>[H, E]</code> makes the Jacobi sum explode to <code>4H ≠ 0</code>!</div>`;
      return;
    }
  }

  const total = jacobiSumMat(A, B, C);
  document.getElementById("m2-jacobi-out").innerHTML = `
    <div class="eq-row">
      ${renderMatrixHTML(t1, `[${nA}, [${nB}, ${nC}]]`)}
      <span class="eq-op">+</span>
      ${renderMatrixHTML(t2, `[${nB}, [${nC}, ${nA}]]`)}
      <span class="eq-op">+</span>
      ${renderMatrixHTML(t3, `[${nC}, [${nA}, ${nB}]]`)}
      <span class="eq-op">=</span>
      ${renderMatrixHTML(total, "Sum = 0 (BALANCED ✓)")}
    </div>
    <div class="banner banner-pass small"><strong>Exact zero!</strong> All three nested leftovers cancel cleanly. Now try clicking <strong>Sabotage one sign</strong> to see what breaks!</div>`;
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

// Center Row Scanner
let m3CenterKey = "p3";

function renderCenterScanner() {
  document.querySelectorAll("[data-c-alg]").forEach((b) =>
    b.classList.toggle("btn-selected", b.dataset.cAlg === m3CenterKey)
  );
  const alg = M3_ALGS[m3CenterKey];
  const centralSet = new Set(centerBasis(alg));

  const headerCells = alg.basis.map((b) => `<th style="padding:6px 10px;border-bottom:2px solid #cbd5e1;">${b}</th>`).join("");
  const rows = alg.basis
    .map((rowName, i) => {
      const isCen = centralSet.has(rowName);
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
      return `<tr><td style="padding:6px 10px;font-weight:700;background:${isCen ? "#f0fdfa" : "#ffffff"};border:1px solid #e2e8f0;">${rowName}</td>${cells}<td style="padding:6px 10px;border:1px solid #e2e8f0;">${badge}</td></tr>`;
    })
    .join("");

  const summary = centralSet.size
    ? `Center of ${alg.name}: <strong>{ ${[...centralSet].join(", ")} }</strong> (every entry in their row is 0!).`
    : `Center of ${alg.name}: <strong>{ 0 } (trivial)</strong> — no nonzero element commutes with everything!`;

  document.getElementById("m3-center-table").innerHTML = `
    <div style="overflow-x:auto;margin-top:10px;">
      <table style="border-collapse:collapse;width:100%;font-size:0.9rem;">
        <thead><tr><th style="padding:6px 10px;border-bottom:2px solid #cbd5e1;text-align:left;">[row, col]</th>${headerCells}<th style="padding:6px 10px;border-bottom:2px solid #cbd5e1;text-align:left;">Status</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
    <div class="banner ${centralSet.size ? "banner-pass" : "banner-warn"} small">${summary}</div>`;
}

document.querySelectorAll("[data-c-alg]").forEach((btn) => {
  btn.addEventListener("click", () => {
    m3CenterKey = btn.dataset.cAlg;
    renderCenterScanner();
  });
});
renderCenterScanner();

document.getElementById("btn-toggle-why3").addEventListener("click", () => {
  const box = document.getElementById("why3-answer");
  box.style.display = box.style.display === "none" ? "block" : "none";
});

// ---------------------------------------------------------------------------
// Glossary Tab (mirrors docs/glossary.json for Modules 0 through 3)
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
  { term: "Lie algebra", mod: 2, why: "Extracts the three minimal rules so you can build valid bracket tables directly without guessing matrices first.", def: "A space with a bilinear bracket satisfying strict alternation [x, x] = 0 and the Jacobi identity." },
  { term: "strict alternation", mod: 2, why: "Forces [x, x] = 0 even in mod-2 arithmetic where +1 = −1 breaks the weaker rule [x, y] = −[y, x].", def: "The axiom [x, x] = 0 for every element x." },
  { term: "Jacobi identity", mod: 2, why: "Prevents three-move contradictions in bracket tables.", def: "The cyclic balance rule [x, [y, z]] + [y, [z, x]] + [z, [x, y]] = 0." },
  { term: "F_2 (mod 2)", mod: 2, why: "Exposes sign traps and reveals where even factors like 2E suddenly vanish.", def: "Exact clock arithmetic with only 0 and 1, where 1 + 1 = 0." },
  { term: "subalgebra", mod: 3, why: "Captures a self-contained smaller pocket closed under its own brackets.", def: "A linear subset S where [x, y] stays in S whenever both x and y are in S." },
  { term: "ideal", mod: 3, why: "Identifies the exact sub-parts you can safely collapse to 0 without leaking external brackets.", def: "A linear subset I where [x, y] stays in I for EVERY x in the whole algebra and y in I." },
  { term: "quotient", mod: 3, why: "Simplifies an algebra into a smaller shadow algebra by declaring an ideal equal to 0.", def: "The algebra g / I formed by collapsing an ideal I to zero." },
  { term: "center", mod: 3, why: "Isolates the invisible elements that commute with every single move in the algebra.", def: "All elements z such that [z, x] = 0 for every x in the algebra." },
];

document.getElementById("glossary-list").innerHTML = GLOSSARY_TERMS.map(
  (g) => `
    <div class="glossary-item">
      <div><strong>${g.term}</strong><span class="mod-pill">Module ${g.mod}</span></div>
      <div class="small" style="margin-top:4px;"><strong>Why it exists:</strong> ${g.why}</div>
      <div class="small muted">${g.def}</div>
    </div>`
).join("");

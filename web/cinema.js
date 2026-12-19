// Cinema / "Watch & Play" Narrated Lesson Engine for Lie Algebras from Zero.
// Powers BOTH live in-browser narrated lessons (Gemini TTS audio or Web Speech fallback)
// AND headless 1920x1080 YouTube video choreography via window.__CINEMA__.

const DEFAULT_STORYBOARD = "./storyboards/ep00_why_symmetry.json";

let storyboard = null;
let beatIdx = 0;
let playing = false;
let currentAudio = null;
let pendingTimers = [];

function createCinemaDOM() {
  if (document.getElementById("cinema-bar")) return;

  const spotlight = document.createElement("div");
  spotlight.id = "cinema-spotlight";
  spotlight.setAttribute("aria-hidden", "true");
  document.body.appendChild(spotlight);

  const cursor = document.createElement("div");
  cursor.id = "cinema-cursor";
  cursor.setAttribute("aria-hidden", "true");
  document.body.appendChild(cursor);

  const bar = document.createElement("div");
  bar.id = "cinema-bar";
  bar.innerHTML = `
    <div class="cinema-bar-inner">
      <div class="cinema-caption-wrap">
        <div class="cinema-chapter" id="cinema-chapter">Episode 0</div>
        <div class="cinema-caption" id="cinema-caption">Press Play to start the narrated lesson — pause anytime to interact!</div>
      </div>
      <div class="cinema-controls" id="cinema-controls">
        <button class="cinema-btn" id="cin-prev" title="Previous beat">&#9664;</button>
        <button class="cinema-btn cinema-btn-play" id="cin-play" title="Play / Pause">&#9654; Play</button>
        <button class="cinema-btn" id="cin-next" title="Next beat">&#9654;|</button>
        <span class="cinema-progress" id="cin-step">0 / 0</span>
        <button class="cinema-btn" id="cin-exit" title="Exit Cinema Mode">&times;</button>
      </div>
    </div>`;
  document.body.appendChild(bar);

  document.getElementById("cin-play").addEventListener("click", () => {
    if (playing) pauseCinema();
    else playFromBeat(beatIdx);
  });
  document.getElementById("cin-prev").addEventListener("click", () => {
    stopAudioAndTimers();
    beatIdx = Math.max(0, beatIdx - 1);
    playFromBeat(beatIdx);
  });
  document.getElementById("cin-next").addEventListener("click", () => {
    if (!storyboard) return;
    stopAudioAndTimers();
    beatIdx = Math.min(storyboard.beats.length - 1, beatIdx + 1);
    playFromBeat(beatIdx);
  });
  document.getElementById("cin-exit").addEventListener("click", () => exitCinemaMode());
}

function clearSpotlight() {
  const sp = document.getElementById("cinema-spotlight");
  const cur = document.getElementById("cinema-cursor");
  if (sp) sp.style.opacity = "0";
  if (cur) cur.style.opacity = "0";
}

function moveSpotlightTo(selector, pulse = false) {
  const el = document.querySelector(selector);
  const sp = document.getElementById("cinema-spotlight");
  const cur = document.getElementById("cinema-cursor");
  if (!el || !sp || !cur) return;
  const r = el.getBoundingClientRect();
  const pad = 7;
  sp.style.left = `${r.left - pad}px`;
  sp.style.top = `${r.top - pad}px`;
  sp.style.width = `${r.width + pad * 2}px`;
  sp.style.height = `${r.height + pad * 2}px`;
  sp.style.opacity = "1";

  cur.style.left = `${r.left + r.width * 0.52}px`;
  cur.style.top = `${r.top + r.height * 0.55}px`;
  cur.style.opacity = "1";
  cur.classList.toggle("clicking", pulse);
}

function runAction(action) {
  if (!action || !action.type) return;
  if (action.type === "tab") {
    const tabBtn = document.querySelector(`.tab-btn[data-tab="${action.value}"]`);
    if (tabBtn) tabBtn.click();
    clearSpotlight();
  } else if (action.type === "scroll") {
    const el = document.querySelector(action.target);
    if (el) {
      el.scrollIntoView({ behavior: "instant", block: action.block || "center" });
    }
  } else if (action.type === "spotlight") {
    moveSpotlightTo(action.target, false);
  } else if (action.type === "setValue") {
    moveSpotlightTo(action.target, true);
    const el = document.querySelector(action.target);
    if (el) {
      el.value = String(action.value ?? "");
      el.dispatchEvent(new Event("input", { bubbles: true }));
    }
    setTimeout(() => {
      const cur = document.getElementById("cinema-cursor");
      if (cur) cur.classList.remove("clicking");
    }, 260);
  } else if (action.type === "silentClick") {
    const el = document.querySelector(action.target);
    if (el) el.click();
  } else if (action.type === "click") {
    moveSpotlightTo(action.target, true);
    const el = document.querySelector(action.target);
    if (el) el.click();
    setTimeout(() => {
      const cur = document.getElementById("cinema-cursor");
      if (cur) cur.classList.remove("clicking");
    }, 260);
  }
}

function setCaption(chapter, caption, stepText = "") {
  const ch = document.getElementById("cinema-chapter");
  const cap = document.getElementById("cinema-caption");
  const st = document.getElementById("cin-step");
  if (ch) ch.textContent = chapter || "";
  if (cap) cap.textContent = caption || "";
  if (st && stepText) st.textContent = stepText;
}

function stopAudioAndTimers() {
  pendingTimers.forEach((t) => clearTimeout(t));
  pendingTimers = [];
  if (currentAudio) {
    currentAudio.pause();
    currentAudio = null;
  }
  if (window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}

function updatePlayBtn() {
  const btn = document.getElementById("cin-play");
  if (btn) btn.innerHTML = playing ? "&#10074;&#10074; Pause" : "&#9654; Play";
}

function scheduleBeatActions(beat, estDurationSec) {
  const actions = beat.actions || [];
  for (const act of actions) {
    const delayMs = act.at_frac ? Math.round(act.at_frac * estDurationSec * 1000) : 0;
    if (delayMs <= 0) {
      runAction(act);
    } else {
      pendingTimers.push(setTimeout(() => runAction(act), delayMs));
    }
  }
}

async function playFromBeat(idx) {
  if (!storyboard || idx >= storyboard.beats.length) {
    playing = false;
    updatePlayBtn();
    clearSpotlight();
    return;
  }
  stopAudioAndTimers();
  beatIdx = idx;
  playing = true;
  updatePlayBtn();

  const beat = storyboard.beats[idx];
  setCaption(beat.chapter, beat.caption, `${idx + 1} / ${storyboard.beats.length}`);

  const onDone = () => {
    if (!playing) return;
    const pauseMs = Math.round((beat.post_pause || 0.6) * 1000);
    pendingTimers.push(
      setTimeout(() => {
        if (playing) {
          if (idx + 1 < storyboard.beats.length) playFromBeat(idx + 1);
          else {
            playing = false;
            updatePlayBtn();
            clearSpotlight();
          }
        }
      }, pauseMs)
    );
  };

  // Prefer pre-rendered Gemini 3.8 TTS MP3/WAV if available; fallback to Web Speech API
  for (const ext of ["mp3", "wav"]) {
    const audioUrl = `./audio/${storyboard.episode_id}/${beat.id}.${ext}`;
    try {
      const head = await fetch(audioUrl, { method: "HEAD" });
      if (head.ok) {
        const audio = new Audio(audioUrl);
        currentAudio = audio;
        audio.addEventListener("loadedmetadata", () => {
          scheduleBeatActions(beat, audio.duration || 6.0);
        });
        audio.addEventListener("ended", onDone);
        audio.addEventListener("error", onDone);
        await audio.play();
        return;
      }
    } catch {
      // try next format or fallback
    }
  }

  const approxSec = Math.max(3.5, beat.narration.split(/\s+/).length / 2.6);
  scheduleBeatActions(beat, approxSec);
  if (window.speechSynthesis) {
    const utter = new SpeechSynthesisUtterance(beat.narration);
    utter.rate = 0.98;
    utter.onend = onDone;
    utter.onerror = onDone;
    window.speechSynthesis.speak(utter);
  } else {
    pendingTimers.push(setTimeout(onDone, approxSec * 1000));
  }
}

function pauseCinema() {
  playing = false;
  stopAudioAndTimers();
  updatePlayBtn();
}

function exitCinemaMode() {
  pauseCinema();
  clearSpotlight();
  document.body.classList.remove("cinema-mode", "record-mode");
}

async function enterCinemaMode(storyboardPath = DEFAULT_STORYBOARD, autoPlay = true) {
  createCinemaDOM();
  document.body.classList.add("cinema-mode");
  if (!storyboard || storyboard._path !== storyboardPath) {
    const resp = await fetch(storyboardPath);
    storyboard = await resp.json();
    storyboard._path = storyboardPath;
    beatIdx = 0;
  }
  if (autoPlay) playFromBeat(beatIdx);
}

// Wire Watch buttons if present
document.querySelectorAll("[data-watch-storyboard]").forEach((btn) => {
  btn.addEventListener("click", () => {
    enterCinemaMode(btn.dataset.watchStoryboard || DEFAULT_STORYBOARD, true);
  });
});

// Expose deterministic choreography API for headless 1080p YouTube recording (Chrome CDP)
window.__CINEMA__ = {
  enterRecordMode() {
    createCinemaDOM();
    document.body.classList.add("cinema-mode", "record-mode");
  },
  runAction,
  setCaption,
  clearSpotlight,
  moveSpotlightTo,
};

// Auto-enter if launched with ?cinema=1 or ?record=1
const params = new URLSearchParams(window.location.search);
if (params.get("record") === "1") {
  window.__CINEMA__.enterRecordMode();
} else if (params.get("cinema") === "1") {
  const ep = params.get("ep");
  const sbPath = ep ? `./storyboards/${ep}.json` : DEFAULT_STORYBOARD;
  enterCinemaMode(sbPath, false);
}

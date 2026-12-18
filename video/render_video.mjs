#!/usr/bin/env node
// Zero-dependency 1080p YouTube Video Recorder for Lie Algebras from Zero.
// Uses installed Chrome/Edge via Chrome DevTools Protocol (native Node 24 WebSocket)
// + ffmpeg to render a crisp 1920x1080 30fps H.264/AAC MP4 synced to Gemini 3.8 TTS audio.

import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const WEB_DIR = path.join(REPO_ROOT, "web");
const OUT_DIR = path.join(__dirname, "output");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".wav": "audio/wav",
  ".png": "image/png",
};

function findBrowser() {
  const candidates = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error("Could not find Chrome or Edge binary.");
}

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || "/").split("?")[0];
      const rel = cleanUrl === "/" ? "index.html" : cleanUrl.replace(/^\/+/, "");
      const filePath = path.join(WEB_DIR, rel);
      if (!filePath.startsWith(WEB_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, port });
    });
  });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

class CDPClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.id = 0;
    this.pending = new Map();
  }
  async connect() {
    this.ws = new WebSocket(this.wsUrl);
    await new Promise((resolve, reject) => {
      this.ws.addEventListener("open", resolve, { once: true });
      this.ws.addEventListener("error", reject, { once: true });
    });
    this.ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  close() {
    if (this.ws) this.ws.close();
  }
}

async function launchChromeAndConnect(port) {
  const browserPath = findBrowser();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "liezero-cdp-"));
  const debugPort = 9222 + Math.floor(Math.random() * 500);
  const proc = spawn(
    browserPath,
    [
      "--headless=new",
      "--disable-gpu",
      "--hide-scrollbars",
      "--mute-audio",
      "--no-first-run",
      "--no-default-browser-check",
      `--remote-debugging-port=${debugPort}`,
      `--user-data-dir=${userDataDir}`,
      "--window-size=1920,1080",
      `http://127.0.0.1:${port}/?record=1`,
    ],
    { stdio: "ignore" }
  );

  let target = null;
  for (let i = 0; i < 60; i++) {
    try {
      const resp = await fetch(`http://127.0.0.1:${debugPort}/json/list`);
      if (resp.ok) {
        const list = await resp.json();
        target = list.find((t) => t.type === "page" && t.webSocketDebuggerUrl);
        if (target) break;
      }
    } catch {
      // wait for Chrome startup
    }
    await sleep(150);
  }
  if (!target) {
    proc.kill();
    throw new Error("Chrome DevTools Protocol failed to start.");
  }

  const cdp = new CDPClient(target.webSocketDebuggerUrl);
  await cdp.connect();
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 1536,
    height: 864,
    deviceScaleFactor: 1.25,
    mobile: false,
  });
  await sleep(600);
  return { proc, cdp, userDataDir };
}

async function evalJS(cdp, expr) {
  const res = await cdp.send("Runtime.evaluate", {
    expression: expr,
    awaitPromise: true,
    returnByValue: true,
  });
  if (res.exceptionDetails) {
    throw new Error(`Browser JS error: ${JSON.stringify(res.exceptionDetails)}`);
  }
  return res.result?.value;
}

async function grabFrame(cdp, filePath) {
  const { data } = await cdp.send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(filePath, Buffer.from(data, "base64"));
}

async function main() {
  const epId = process.argv[2] || "ep00_why_symmetry";
  const manifestPath = path.join(WEB_DIR, "audio", epId, "manifest.json");
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Missing manifest: ${manifestPath}. Run python video/generate_tts.py first.`);
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8"));
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const tmpDir = path.join(__dirname, ".tmp_frames", epId);
  fs.rmSync(tmpDir, { recursive: true, force: true });
  fs.mkdirSync(tmpDir, { recursive: true });

  const { server, port } = await startStaticServer();
  const { proc, cdp, userDataDir } = await launchChromeAndConnect(port);

  const frameEntries = []; // { file, duration }
  const audioSegments = []; // padded per-beat wav files
  let frameCounter = 0;

  try {
    await evalJS(cdp, "window.__CINEMA__ && window.__CINEMA__.enterRecordMode()");
    await sleep(250);

    for (let bIdx = 0; bIdx < manifest.beats.length; bIdx++) {
      const beat = manifest.beats[bIdx];
      console.log(`[Beat ${bIdx + 1}/${manifest.beats.length}] ${beat.id} (${beat.total_sec.toFixed(2)}s)`);

      await evalJS(
        cdp,
        `window.__CINEMA__.setCaption(${JSON.stringify(beat.chapter)}, ${JSON.stringify(beat.caption)}, ${JSON.stringify(`${bIdx + 1} / ${manifest.beats.length}`)})`
      );

      // Partition beat into timed action events relative to beat start
      const actions = (beat.actions || []).map((a) => ({
        t: a.at_frac ? Number((a.at_frac * beat.audio_sec).toFixed(3)) : 0,
        act: a,
      }));
      actions.sort((x, y) => x.t - y.t);

      // Group simultaneous actions (within 0.05s)
      const groups = [];
      for (const item of actions) {
        if (groups.length > 0 && Math.abs(groups[groups.length - 1].t - item.t) < 0.05) {
          groups[groups.length - 1].acts.push(item.act);
        } else {
          groups.push({ t: item.t, acts: [item.act] });
        }
      }
      if (groups.length === 0 || groups[0].t > 0.05) {
        groups.unshift({ t: 0, acts: [] });
      }

      for (let gIdx = 0; gIdx < groups.length; gIdx++) {
        const grp = groups[gIdx];
        const nextT = gIdx + 1 < groups.length ? groups[gIdx + 1].t : beat.total_sec;
        const segDur = Math.max(0.05, nextT - grp.t);

        for (const act of grp.acts) {
          await evalJS(cdp, `window.__CINEMA__.runAction(${JSON.stringify(act)})`);
        }

        // Capture smooth 20fps transition burst (0.45s) when spotlight/click animates
        const hasAnim = grp.acts.some((a) => a.type === "spotlight" || a.type === "click");
        const burstFrames = hasAnim && segDur > 0.55 ? 9 : 1;
        const burstStep = 0.05;
        let used = 0;

        for (let k = 0; k < burstFrames; k++) {
          const isLast = k === burstFrames - 1;
          const dur = isLast ? Math.max(0.05, segDur - used) : burstStep;
          const fname = path.join(tmpDir, `frame_${String(++frameCounter).padStart(5, "0")}.png`);
          await grabFrame(cdp, fname);
          frameEntries.push({ file: fname, duration: dur });
          used += dur;
          if (!isLast) await sleep(55);
        }
      }

      // Build padded WAV segment matching exact beat.total_sec
      const rawWav = path.join(REPO_ROOT, beat.wav_file);
      const padWav = path.join(tmpDir, `audio_${String(bIdx + 1).padStart(3, "0")}.wav`);
      execFileSync("ffmpeg", [
        "-y",
        "-i",
        rawWav,
        "-af",
        `apad=pad_dur=${beat.post_pause_sec.toFixed(4)}`,
        "-ar",
        "48000",
        "-ac",
        "2",
        padWav,
      ], { stdio: "ignore" });
      audioSegments.push(padWav);
    }
  } finally {
    cdp.close();
    proc.kill();
    server.close();
    await sleep(300);
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {
      // Windows Chrome may release temp profile locks asynchronously
    }
  }

  // Write ffmpeg concat lists
  const videoListPath = path.join(tmpDir, "frames.txt");
  const videoLines = frameEntries.flatMap((e) => [
    `file '${e.file.replace(/\\/g, "/")}'`,
    `duration ${e.duration.toFixed(4)}`,
  ]);
  // Repeat last frame per ffmpeg concat demuxer spec
  videoLines.push(`file '${frameEntries[frameEntries.length - 1].file.replace(/\\/g, "/")}'`);
  fs.writeFileSync(videoListPath, videoLines.join("\n") + "\n", "utf-8");

  const audioListPath = path.join(tmpDir, "audio.txt");
  fs.writeFileSync(
    audioListPath,
    audioSegments.map((f) => `file '${f.replace(/\\/g, "/")}'`).join("\n") + "\n",
    "utf-8"
  );

  const masterWav = path.join(tmpDir, "master_audio.wav");
  execFileSync("ffmpeg", ["-y", "-f", "concat", "-safe", "0", "-i", audioListPath, "-c", "copy", masterWav], {
    stdio: "ignore",
  });

  const outMp4 = path.join(OUT_DIR, `${epId}_1080p.mp4`);
  console.log(`\nEncoding 1080p YouTube MP4 -> ${outMp4} ...`);
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      videoListPath,
      "-i",
      masterWav,
      "-c:v",
      "libx264",
      "-preset",
      "medium",
      "-crf",
      "18",
      "-pix_fmt",
      "yuv420p",
      "-r",
      "30",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      "-movflags",
      "+faststart",
      "-shortest",
      outMp4,
    ],
    { stdio: "inherit" }
  );

  console.log(`\nSUCCESS! Ready-to-upload 1080p YouTube video: ${outMp4}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

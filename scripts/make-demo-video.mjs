import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";
import ffmpegPath from "ffmpeg-static";

const BASE_URL = process.env.DEMO_BASE_URL || "https://callback-ai-bay.vercel.app";
const businessName = process.argv[2] || "Austin Smile Dental";
const niche = (process.argv[3] || "dental").toLowerCase();
const avgValue = Number(process.argv[4] || (niche === "hvac" ? 1200 : 850));

const slug = businessName
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-|-$/g, "");

const projectRoot = process.cwd();
const outDir = path.join(projectRoot, "videos");
const tmpDir = path.join(projectRoot, ".tmp-video", `${slug}-${Date.now()}`);
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(tmpDir, { recursive: true });

const outputMp4 = path.join(outDir, `${slug}-demo.mp4`);

function getAudioDurationSec(filePath) {
  const out = execFileSync("afinfo", [filePath], { encoding: "utf-8" });
  const match = out.match(/estimated duration:\s+([0-9.]+)\s+sec/i);
  return match ? Number(match[1]) : 4.0;
}

function generateVoiceClip(idx, text) {
  const aiffPath = path.join(tmpDir, `voice_${idx}.aiff`);
  execFileSync("say", ["-v", "Samantha", "-r", "188", "-o", aiffPath, text]);
  const durationSec = getAudioDurationSec(aiffPath);
  return { aiffPath, durationSec };
}

const isDental = niche === "dental";
const customerWord = isDental ? "patient" : "customer";
const businessWord = isDental ? "clinic" : "company";
const valueSpoken = avgValue === 850 ? "eight hundred fifty dollar" : `${avgValue} dollar`;

const SCENES = [
  {
    caption: `80% of missed callers hang up and call your competitor next.`,
    voice: `When a new ${customerWord} calls while your team is busy, eight out of ten hang up and call another ${businessWord}.`,
  },
  {
    caption: `3 seconds after a missed call, CallBackAI texts back as ${businessName}.`,
    voice: `Watch CallBackAI fix that automatically. Three seconds after a missed call, your AI receptionist texts back under ${businessName}.`,
  },
  {
    caption: `AI answers questions & offers your real open slots — zero double-booking.`,
    voice: `The caller texts what they need, and your AI checks real open slots on your calendar so you never double-book.`,
  },
  {
    caption: `Booked in seconds — $${avgValue.toLocaleString()} USD recovered automatically!`,
    voice: `Seconds later, they are booked onto your calendar, and a ${valueSpoken} ${customerWord} is saved.`,
  },
  {
    caption: `Try a 14-day free pilot ($0 setup) • callback-ai-bay.vercel.app`,
    voice: `Try a fourteen-day pilot with zero setup at CallBackAI.`,
  },
];

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function run() {
  console.log(`Rendering 30s HD demo video for "${businessName}" (${niche}, $${avgValue})...`);

  // 1. Pre-generate voice clips & measure exact durations
  const clips = SCENES.map((scene, idx) => ({
    ...scene,
    ...generateVoiceClip(idx, scene.voice),
  }));

  const browser = await chromium.launch({
    channel: "chrome",
    headless: true,
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1,
    recordVideo: {
      dir: tmpDir,
      size: { width: 1280, height: 720 },
    },
  });

  const page = await context.newPage();
  const demoUrl = `${BASE_URL}/demo?${new URLSearchParams({
    biz: businessName,
    niche,
    value: String(avgValue),
  }).toString()}`;

  // Load page BEFORE starting timeline markers so initial network fetch doesn't eat video time
  await page.goto(demoUrl, { waitUntil: "networkidle" });

  // Cleanly frame the live iPhone Simulator + Owner Dashboard and mount Intro/Outro + Subtitle overlays
  await page.evaluate(
    ({ biz, val, isDentalBiz }) => {
      // Hide navbar, top customizer input card, and internal founder sales-tip box so prospects ONLY see the clean product UI
      const header = document.querySelector("header");
      if (header) header.style.display = "none";
      const customizer = document.querySelector("main > div > div:first-child");
      if (customizer) customizer.style.display = "none";
      document.querySelectorAll("h3").forEach((h3) => {
        if (h3.textContent && h3.textContent.includes("Close $500")) {
          const card = h3.closest("div");
          if (card) card.style.display = "none";
        }
      });

      // Tighten vertical padding to fit nicely inside 720p above the subtitle bar
      const container = document.querySelector("main > div");
      if (container) {
        container.style.paddingTop = "34px";
        container.style.paddingBottom = "76px";
      }

      // Inject sleek overlays & animated click cursor
      const style = document.createElement("style");
      style.textContent = `
        #cb-intro, #cb-outro {
          position: fixed; inset: 0; z-index: 9999;
          display: flex; flex-direction: column; align-items: center; justify-content: center;
          background: radial-gradient(circle at 20% 20%, #312e81 0%, #0f172a 70%);
          color: white; text-align: center; padding: 48px;
          transition: opacity 0.45s ease;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        }
        #cb-outro { opacity: 0; pointer-events: none; }
        #cb-subtitle {
          position: fixed; left: 50%; bottom: 18px; transform: translateX(-50%);
          z-index: 10000; max-width: 92%;
          background: rgba(15, 23, 42, 0.92); color: #f8fafc;
          border: 1px solid rgba(129, 140, 248, 0.45);
          padding: 10px 22px; border-radius: 999px;
          font-size: 18px; font-weight: 600; letter-spacing: -0.01em;
          box-shadow: 0 12px 32px rgba(0,0,0,0.35);
          white-space: nowrap;
        }
        #cb-cursor {
          position: fixed; width: 28px; height: 28px; border-radius: 999px;
          border: 3px solid #4f46e5; background: rgba(79, 70, 229, 0.25);
          z-index: 10001; pointer-events: none; opacity: 0;
          transform: translate(-50%, -50%) scale(1);
          transition: left 0.45s ease, top 0.45s ease, transform 0.18s ease, opacity 0.2s ease;
        }
      `;
      document.head.appendChild(style);

      const intro = document.createElement("div");
      intro.id = "cb-intro";
      intro.innerHTML = `
        <div style="display:inline-flex;align-items:center;gap:8px;background:rgba(16,185,129,0.16);border:1px solid rgba(52,211,153,0.4);color:#6ee7b7;padding:8px 18px;border-radius:999px;font-size:15px;font-weight:700;margin-bottom:24px;">
          LIVE 30-SECOND DEMO • ${biz.toUpperCase()}
        </div>
        <h1 style="font-size:56px;font-weight:800;line-height:1.1;max-width:960px;margin:0;letter-spacing:-0.03em;">
          Stop Losing <span style="color:#34d399;">$6,000+/Month</span><br/>to Missed Phone Calls
        </h1>
        <p style="font-size:23px;color:#cbd5e1;margin-top:20px;max-width:760px;">
          Watch how <strong style="color:#ffffff;">CallBackAI</strong> texts missed ${isDentalBiz ? "patients" : "callers"} back in 3 seconds and books them automatically.
        </p>
      `;
      document.body.appendChild(intro);

      const outro = document.createElement("div");
      outro.id = "cb-outro";
      outro.innerHTML = `
        <div style="display:inline-flex;align-items:center;gap:8px;background:rgba(99,102,241,0.2);border:1px solid rgba(129,140,248,0.5);color:#c7d2fe;padding:8px 18px;border-radius:999px;font-size:15px;font-weight:700;margin-bottom:22px;">
          BUILT FOR ${biz.toUpperCase()}
        </div>
        <h2 style="font-size:52px;font-weight:800;line-height:1.12;max-width:920px;margin:0;letter-spacing:-0.03em;">
          Try a <span style="color:#34d399;">14-Day Free Pilot</span><br/>on Your Existing Number
        </h2>
        <p style="font-size:22px;color:#cbd5e1;margin-top:18px;">
          $0 setup • Real-time calendar sync • Avg. $${val.toLocaleString()} saved per recovered booking
        </p>
        <div style="margin-top:30px;background:#4f46e5;color:#ffffff;padding:14px 32px;border-radius:14px;font-size:21px;font-weight:700;box-shadow:0 12px 30px rgba(79,70,229,0.45);">
          callback-ai-bay.vercel.app
        </div>
      `;
      document.body.appendChild(outro);

      const sub = document.createElement("div");
      sub.id = "cb-subtitle";
      sub.textContent = "";
      document.body.appendChild(sub);

      const cursor = document.createElement("div");
      cursor.id = "cb-cursor";
      document.body.appendChild(cursor);
    },
    { biz: businessName, val: avgValue, isDentalBiz: isDental }
  );

  // Helper to update subtitle, scroll phone chat to latest message, & animate visible click
  async function setCaption(text) {
    await page.evaluate((t) => {
      const el = document.getElementById("cb-subtitle");
      if (el) el.textContent = t;
    }, text);
  }

  async function scrollPhoneChatToBottom() {
    await page.evaluate(() => {
      const chat = document.querySelector(".overflow-y-auto");
      if (chat) chat.scrollTop = chat.scrollHeight;
    });
  }

  async function smoothClick(locator) {
    const box = await locator.boundingBox();
    if (box) {
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      await page.evaluate(
        ({ x, y }) => {
          const c = document.getElementById("cb-cursor");
          if (c) {
            c.style.opacity = "1";
            c.style.left = `${x}px`;
            c.style.top = `${y}px`;
          }
        },
        { x: cx, y: cy }
      );
      await sleep(500);
      await page.evaluate(() => {
        const c = document.getElementById("cb-cursor");
        if (c) c.style.transform = "translate(-50%, -50%) scale(0.75)";
      });
      await sleep(160);
      await locator.click();
      await page.evaluate(() => {
        const c = document.getElementById("cb-cursor");
        if (c) {
          c.style.transform = "translate(-50%, -50%) scale(1.15)";
          setTimeout(() => {
            c.style.opacity = "0";
          }, 260);
        }
      });
    } else {
      await locator.click();
    }
  }

  const recordStart = Date.now();
  const sceneTimestampsMs = [];

  // SCENE 1: Intro Hook Card
  sceneTimestampsMs.push(Math.max(0, Date.now() - recordStart));
  await setCaption(clips[0].caption);
  await sleep(Math.round(clips[0].durationSec * 1000) + 450);

  // Fade out Intro Card -> Live App
  await page.evaluate(() => {
    const el = document.getElementById("cb-intro");
    if (el) {
      el.style.opacity = "0";
      setTimeout(() => {
        el.style.display = "none";
      }, 450);
    }
  });
  await sleep(500);

  // SCENE 2: Simulate Missed Call -> Instant 3.2s AI Text-Back
  sceneTimestampsMs.push(Date.now() - recordStart);
  const s2Start = Date.now();
  await setCaption(clips[1].caption);
  await smoothClick(page.getByRole("button", { name: /Simulate Missed Call Now/i }));
  await page.getByText(/Missed Call • Auto-texted/i).waitFor({ timeout: 10000 });
  const s2Elapsed = Date.now() - s2Start;
  const s2Target = Math.round(clips[1].durationSec * 1000) + 550;
  if (s2Elapsed < s2Target) await sleep(s2Target - s2Elapsed);

  // SCENE 3: Caller Replies -> AI Checks Real Open Slots
  sceneTimestampsMs.push(Date.now() - recordStart);
  const s3Start = Date.now();
  await setCaption(clips[2].caption);
  const firstPromptBtn = page.locator("button").filter({ hasText: /^“|^"/ }).first();
  await smoothClick(firstPromptBtn);
  await page.getByRole("button", { name: /Confirm slot 1 as Alex Carter/i }).waitFor({ timeout: 10000 });
  await scrollPhoneChatToBottom();
  const s3Elapsed = Date.now() - s3Start;
  const s3Target = Math.round(clips[2].durationSec * 1000) + 550;
  if (s3Elapsed < s3Target) await sleep(s3Target - s3Elapsed);

  // SCENE 4: Confirm Slot -> Appointment Booked + $850 USD Recovered!
  sceneTimestampsMs.push(Date.now() - recordStart);
  const s4Start = Date.now();
  await setCaption(clips[3].caption);
  await smoothClick(page.getByRole("button", { name: /Confirm slot 1 as Alex Carter/i }));
  await page.getByText(/Appointment Confirmed & Synced!/i).waitFor({ timeout: 10000 });
  await scrollPhoneChatToBottom();
  const s4Elapsed = Date.now() - s4Start;
  const s4Target = Math.round(clips[3].durationSec * 1000) + 750;
  if (s4Elapsed < s4Target) await sleep(s4Target - s4Elapsed);

  // SCENE 5: Outro CTA Card
  sceneTimestampsMs.push(Date.now() - recordStart);
  await setCaption(clips[4].caption);
  await page.evaluate(() => {
    const el = document.getElementById("cb-outro");
    if (el) el.style.opacity = "1";
  });
  await sleep(Math.round(clips[4].durationSec * 1000) + 850);

  const totalSec = Math.min(34, (Date.now() - recordStart) / 1000);
  const videoPath = await page.video().path();
  await context.close();
  await browser.close();

  // Compute trim offset: Playwright starts recording slightly before page.goto completes
  // Measure raw webm duration so we align sceneTimestampsMs to the end of the video!
  let rawWebmDuration = totalSec;
  try {
    execFileSync(ffmpegPath, ["-i", videoPath], { stdio: "pipe" });
  } catch (e) {
    const stderr = e.stderr?.toString() || "";
    const m = stderr.match(/Duration:\s+(\d+):(\d+):([0-9.]+)/);
    if (m) {
      rawWebmDuration = Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
    }
  }
  const trimStartSec = Math.max(0, rawWebmDuration - totalSec);

  // Mix all 5 voiceover clips at their exact scene start timestamps with ffmpeg-static
  const ffmpegArgs = [
    "-y",
    "-ss",
    trimStartSec.toFixed(2),
    "-i",
    videoPath,
  ];
  for (const clip of clips) {
    ffmpegArgs.push("-i", clip.aiffPath);
  }

  const filterParts = [];
  const mixInputs = [];
  clips.forEach((_, idx) => {
    const delayMs = Math.max(0, Math.round(sceneTimestampsMs[idx]));
    filterParts.push(`[${idx + 1}:a]adelay=${delayMs}|${delayMs},volume=1.35[a${idx}]`);
    mixInputs.push(`[a${idx}]`);
  });
  filterParts.push(
    `${mixInputs.join("")}amix=inputs=${clips.length}:duration=longest:dropout_transition=0:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11[aout]`
  );

  ffmpegArgs.push(
    "-filter_complex",
    filterParts.join(";"),
    "-map",
    "0:v:0",
    "-map",
    "[aout]",
    "-c:v",
    "libx264",
    "-preset",
    "fast",
    "-crf",
    "21",
    "-pix_fmt",
    "yuv420p",
    "-r",
    "30",
    "-c:a",
    "aac",
    "-ar",
    "44100",
    "-ac",
    "2",
    "-b:a",
    "128k",
    "-movflags",
    "+faststart",
    "-shortest",
    outputMp4
  );

  execFileSync(ffmpegPath, ffmpegArgs, { stdio: "inherit" });

  // Clean up temp folder
  fs.rmSync(tmpDir, { recursive: true, force: true });

  const stats = fs.statSync(outputMp4);
  console.log(`\nDONE! Saved 30s HD MP4 -> ${outputMp4} (${(stats.size / (1024 * 1024)).toFixed(2)} MB)`);
}

run().catch((err) => {
  console.error("Video render failed:", err);
  process.exit(1);
});

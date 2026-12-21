#!/usr/bin/env python3
"""Sonar Night Crew demo video (<=3 min): real evidence slides + TTS + burned subs.

Scene 5 (six-hour proof) reads video/run-proof.json when present:
  {"started": "...", "ended": "...", "passes": "18 (18 succeeded, 0 failed)",
   "summary_file": "runs/shift-2026-12-22-summary.md"}
Without it the video is a DRAFT and says so on the proof slide.
"""
import json, os, re, subprocess, textwrap
from PIL import Image, ImageDraw, ImageFont

BASE = os.path.expanduser("~/workspace/night-shift/video")
ROOT = os.path.expanduser("~/workspace/night-shift")
W, H = 1920, 1080
BG, PANEL, INK, MUT, ACC, RED, GRN = (8, 11, 18), (16, 22, 34), (235, 242, 248), (150, 165, 185), (245, 176, 65), (255, 95, 95), (70, 210, 130)
FB = "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf"
FR = "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf"
FM = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"
def font(p, s): return ImageFont.truetype(p, s)

proof_path = os.path.join(BASE, "run-proof.json")
proof = json.load(open(proof_path)) if os.path.exists(proof_path) else None

def slide(name, kicker, title, lines):
    """lines: list of (text, kind) kind in body|mono|good|bad|mut"""
    img = Image.new("RGB", (W, H), BG); d = ImageDraw.Draw(img)
    d.rectangle([0, 0, W, 12], fill=ACC)
    d.text((110, 64), kicker, font=font(FB, 34), fill=ACC)
    y = 116
    for part in textwrap.wrap(title, 34):
        d.text((110, y), part, font=font(FB, 64), fill=INK); y += 78
    y += 26
    for text, kind in lines:
        if kind == "mono":
            d.rounded_rectangle([110, y - 8, W - 110, y + 58], 10, fill=PANEL)
            d.text((140, y + 4), text, font=font(FM, 36), fill=INK); y += 84
        else:
            color = {"body": INK, "good": GRN, "bad": RED, "mut": MUT}[kind]
            for part in textwrap.wrap(text, 62):
                d.text((110, y), part, font=font(FR, 40), fill=color); y += 54
            y += 14
    d.text((110, H - 84), "Sonar Night Crew · WeMakeDevs Night Shift · facts never come from the model",
           font=font(FR, 30), fill=MUT)
    img.save(os.path.join(BASE, name))
    return name

report = open(os.path.join(ROOT, "runs/attempts-2026-12-21-incomplete/shift-2026-12-21-pass-6.md")).read()
verdict = re.search(r"\*\*Verdict: (.+?)\*\*", report).group(1)

scenes = []
scenes.append((slide("s1.png", "THE CHORE", "My README lied to me overnight.", [
    ("sample-service/README.md promises:", "mut"),
    ("Run it: `npm run demo` then `npm test`.", "mono"),
    ("package.json only defines:", "mut"),
    ('"scripts": { "demo:local": ..., "test": ... }', "mono"),
    ("Missing script: demo — flagged by deterministic code, not a model guess.", "bad"),
]), "My README lied to me overnight. It promises npm run demo, but package.json only defines demo colon local. Sonar Night Crew is a small Omega agent team that catches exactly this kind of docs drift while you sleep."))

scenes.append((slide("s2.png", "BUILD SIDE", "Built with Tirion, gated by SonarQube.", [
    ("Tirion (Sonar) coding agent iterates on this repo, headless --prompt with JSONL output.", "body"),
    ("Free model only: nvidia/nemotron-3.5-lightning:free via OpenRouter.", "body"),
    ("SonarQube Cloud project: sonar-night-crew", "mono"),
    ("Quality gate on main: OK — Reliability A · Security A · Maintainability A · 0 bugs", "good"),
]), "On the build side, Tirion is the coding agent iterating on this repo, running headlessly on a free OpenRouter model. SonarQube Cloud gates the main branch: quality gate passing, straight A's, zero bugs."))

scenes.append((slide("s3.png", "RUN SIDE", "Inspector explains. Reviewer checks.", [
    ("input → inspect → review → output  (Omega workflow)", "mono"),
    (f"Morning report verdict: {verdict}", "good"),
    ("Facts (deterministic, trust these) come first in the report.", "body"),
    ("Model text sits in a separate, clearly labelled section — VERDICT: ok.", "body"),
    ("A hallucinating model can never invent a missing script, or hide a real one.", "mut"),
]), "On the run side, deterministic code collects the evidence first: missing scripts, dependency drift, TODO markers, SonarQube issues. An Omega inspector explains what drifted, then a reviewer checks every claim against the evidence. Facts first, model text labelled separately."))

scenes.append((slide("s4.png", "PULL THE PLUG", "Kill it mid-job. Resume loses nothing.", [
    ("drill_pause — inspect checkpointed, review is next", "mono"),
    ("SIGKILL the process, then: node src/shift.mjs resume recovery-demo", "mono"),
    ("Log shows inspect finished exactly once; review ran once.", "good"),
    ("Omega checkpoints after every superstep, persisted atomically to disk.", "body"),
]), "Crash safety is built in. We killed the process mid-job, right after the inspect checkpoint. On resume, Omega continued at review — inspect finished exactly once, no work repeated. Every checkpoint is persisted atomically with a timestamped log."))

if proof:
    proof_lines = [
        (f"Started: {proof['started']}", "mono"),
        (f"Ended:   {proof['ended']}", "mono"),
        (f"Passes:  {proof['passes']}", "mono"),
        (f"Full log: {proof['summary_file']} in the public repo, failures kept.", "body"),
    ]
    proof_text = (f"And here is the real unattended shift: started {proof['started_spoken']}, "
                  f"ended {proof['ended_spoken']}, {proof['passes_spoken']}. "
                  "Every pass, including any failure, stays in the summary in the public repo.")
else:
    proof_lines = [
        ("DRAFT — six-hour proof segment is filled after the clean run.", "bad"),
        ("Attempts so far are preserved honestly in runs/, failures included.", "body"),
    ]
    proof_text = "Draft placeholder: the six hour proof segment is filled after the clean run completes."
scenes.append((slide("s5.png", "SIX-HOUR PROOF", "One pass every 20 minutes, all night.", proof_lines), proof_text))

scenes.append((slide("s6.png", "SONAR NIGHT CREW", "Facts never come from the model.", [
    ("github.com/Fmaulana9/sonar-night-crew", "mono"),
    ("Node.js + Omega + Tirion + SonarQube Cloud · free-model only · MIT", "body"),
    ("7/7 tests green. Honest reports beat pretty ones.", "good"),
]), "Sonar Night Crew: free-model only, open source, seven of seven tests green. The crew watches the boring chore overnight, and leaves an honest morning report. Facts never come from the model."))

durations = []
for i, (png, text) in enumerate(scenes):
    out = os.path.join(BASE, f"seg{i+1}.mp3")
    # Regenerate narration when the script for a scene changes.
    stamp = os.path.join(BASE, f"seg{i+1}.txt")
    if not os.path.exists(out) or not os.path.exists(stamp) or open(stamp).read() != text:
        subprocess.run(["/opt/hatch/bin/tts", "speak", "--language", "en",
                        "--voice", "avocado_v2:MAI_01", "--output", out, "--text-stdin"],
                       input=text.encode(), timeout=300, check=True)
        open(stamp, "w").write(text)
    durations.append(float(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out])))
print("durations", [round(x, 1) for x in durations], "total", round(sum(durations), 1))

def ts(t): return f"{int(t//3600)}:{int(t%3600//60):02d}:{t%60:05.2f}"
ass = ["[Script Info]", "ScriptType: v4.00+", "PlayResX: 1920", "PlayResY: 1080", "", "[V4+ Styles]",
       "Format: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BackColour, Bold, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV",
       "Style: Sub,Noto Sans,42,&H00FFFFFF,&H00000000,&H96000000,0,1,3,0,2,140,140,26", "", "[Events]",
       "Format: Layer, Start, End, Style, Text"]
t = 0.0
for (_, text), dur in zip(scenes, durations):
    sents = re.split(r"(?<=[.?!])\s+", text); total = sum(len(s) for s in sents)
    for s in sents:
        dd = dur * len(s) / total
        ass.append(f"Dialogue: 0,{ts(t)},{ts(t+dd)},Sub,{' '.join(textwrap.wrap(s, 58))}"); t += dd
open(os.path.join(BASE, "subs.ass"), "w").write("\n".join(ass))

n = len(scenes); inputs = []
for i, (png, _) in enumerate(scenes):
    inputs += ["-loop", "1", "-t", f"{durations[i]:.3f}", "-i", os.path.join(BASE, png)]
for i in range(n):
    inputs += ["-i", os.path.join(BASE, f"seg{i+1}.mp3")]
filt = ("".join(f"[{i}:v]scale=1920:1080,fps=30,format=yuv420p[v{i}];" for i in range(n))
        + "".join(f"[v{i}]" for i in range(n)) + f"concat=n={n}:v=1:a=0[vcat];"
        + "".join(f"[{n+i}:a]" for i in range(n)) + f"concat=n={n}:v=0:a=1[acat];"
        + f"[vcat]ass={BASE}/subs.ass[vout]")
out_name = "sonar-night-crew-demo.mp4" if proof else "sonar-night-crew-demo-DRAFT.mp4"
r = subprocess.run(["ffmpeg", "-y", *inputs, "-filter_complex", filt, "-map", "[vout]", "-map", "[acat]",
                    "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-c:a", "aac", "-b:a", "160k",
                    "-movflags", "+faststart", os.path.join(BASE, out_name)],
                   capture_output=True, text=True)
print(r.stderr[-400:])
print("done", out_name, os.path.getsize(os.path.join(BASE, out_name)))

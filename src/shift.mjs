// Sonar Night Crew — two Omega agents on a boring chore, overnight.
// Inspector explains deterministic evidence; Reviewer checks that explanation
// against the original evidence. Progress is checkpointed to disk after every
// superstep, so killing the process and resuming never re-runs finished work.
//
// Model (free paths only):
//   NIGHT_MODEL=echo                      keyless deterministic echo (tests/drill)
//   NIGHT_MODEL=ollama:qwen2.5:3b         local Ollama via Chat Completions
//   NIGHT_MODEL=custom + NIGHT_BASE_URL + NIGHT_MODEL_NAME [+ NIGHT_API_KEY]
//                                         your own OpenAI-compatible endpoint
import {
  AgentWorkflowRunner, OmegaRuntime, ProviderRegistry, agentStep, chatCompletionsModel,
  defineWorkflow, echoModel, inputStep, outputStep,
} from "@future-agi/omega-core";
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { collectEvidence, evidenceSummary } from "./evidence.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const RUNS = join(ROOT, "runs");
// Tests (and only tests) may redirect run artifacts so a test shift can never
// overwrite real overnight evidence in runs/.
function runsDir(env = process.env) {
  return env.NIGHT_RUNS_DIR ? resolve(env.NIGHT_RUNS_DIR) : RUNS;
}

export function modelProvider(env = process.env) {
  const spec = env.NIGHT_MODEL ?? "echo";
  if (spec === "echo") return { provider: echoModel("night-echo"), label: "echo (keyless, deterministic)" };
  if (spec.startsWith("ollama:")) {
    const model = spec.slice("ollama:".length);
    return {
      provider: chatCompletionsModel({ id: "night-ollama", baseUrl: env.OLLAMA_BASE_URL ?? "http://localhost:11434/v1", model }),
      label: `ollama:${model} (local, free)`,
    };
  }
  if (spec === "custom") {
    if (!env.NIGHT_BASE_URL || !env.NIGHT_MODEL_NAME) {
      throw new Error("NIGHT_MODEL=custom needs NIGHT_BASE_URL and NIGHT_MODEL_NAME");
    }
    return {
      provider: chatCompletionsModel({
        id: "night-custom", baseUrl: env.NIGHT_BASE_URL, model: env.NIGHT_MODEL_NAME,
        ...(env.NIGHT_API_KEY ? { apiKey: env.NIGHT_API_KEY } : {}),
      }),
      label: `custom:${env.NIGHT_MODEL_NAME} @ ${env.NIGHT_BASE_URL}`,
    };
  }
  throw new Error(`Unknown NIGHT_MODEL=${spec} (use echo, ollama:<model>, or custom)`);
}

function buildCrew(provider) {
  const inspector = {
    name: "inspector",
    instructions:
      "You are the night-shift inspector. You receive deterministic evidence about a repo " +
      "(README scripts vs package.json, dependency drift, TODO/FIXME counts, SonarQube issues). " +
      "Explain in at most 5 short bullet points what is wrong and what a maintainer should fix first. " +
      "Never invent facts that are not in the evidence.",
    model: provider.id,
    tools: [],
  };
  const reviewer = {
    name: "reviewer",
    instructions:
      "You are the night-shift reviewer. You receive the original evidence and the inspector's note. " +
      "Check every claim in the note against the evidence. Reply with 'VERDICT: ok' or 'VERDICT: fix' " +
      "followed by at most 3 short bullet points naming any claim the evidence does not support.",
    model: provider.id,
    tools: [],
  };
  const workflow = defineWorkflow({
    id: "sonar-night-crew",
    name: "Sonar Night Crew",
    steps: [
      inputStep("input"),
      agentStep("inspect", inspector),
      agentStep("review", reviewer),
      outputStep("output"),
    ],
  });
  return { workflow, agents: [inspector, reviewer] };
}

function logEvent(runId, event, env = process.env) {
  const dir = runsDir(env);
  mkdirSync(dir, { recursive: true });
  appendFileSync(join(dir, `${runId}.jsonl`), JSON.stringify({ ts: new Date().toISOString(), runId, ...event }) + "\n");
}

function saveCheckpoint(runId, checkpoint, env = process.env) {
  const dir = runsDir(env);
  mkdirSync(dir, { recursive: true });
  const tmp = join(dir, `${runId}.checkpoint.json.tmp`);
  writeFileSync(tmp, JSON.stringify(checkpoint));
  renameSync(tmp, join(dir, `${runId}.checkpoint.json`));
}

export async function runPass({ runId, targetDir, resume = false, env = process.env }) {
  const { provider, label } = modelProvider(env);
  const built = buildCrew(provider);
  // defineWorkflow returns { workflow, agents, tools }; the runner takes the graph.
  const workflow = built.workflow.workflow ?? built.workflow;
  return execute({ runId, targetDir, resume, env, provider, label, workflow, agents: built.agents });
}

async function execute({ runId, targetDir, resume, env, provider, label, workflow, agents }) {
  const evidence = collectEvidence(targetDir);
  const summary = evidenceSummary(evidence);
  const pauseForDrill = env.PAUSE_FOR_DRILL === "1";
  let paused = false;

  const runner = new AgentWorkflowRunner({
    runtime: new OmegaRuntime({ providers: new ProviderRegistry().register(provider) }),
    agents,
    onEvent: async (event) => {
      const type = event.type ?? event.kind ?? "event";
      logEvent(runId, { type, nodeId: event.nodeId ?? event.stepId ?? null }, env);
      if (type === "workflow.checkpointed" && event.checkpoint) {
        saveCheckpoint(runId, event.checkpoint, env);
        const done = event.checkpoint.completedNodeIds ?? event.checkpoint.completed ?? [];
        const next = event.checkpoint.nextNodeIds ?? [];
        logEvent(runId, { type: "checkpoint_saved", completed: done, next }, env);
        if (pauseForDrill && !paused && JSON.stringify(done).includes("inspect")) {
          paused = true;
          logEvent(runId, { type: "drill_pause", note: "kill me now; resume must not re-run inspect" }, env);
          console.log(`[drill] inspect checkpointed, review is next. Kill this process within 30s, then: node src/shift.mjs resume ${runId}`);
          await new Promise((r) => setTimeout(r, 30_000));
        }
      }
    },
  });

  const input = {
    input: `Evidence collected at ${evidence.collectedAt} for ${targetDir}:\n${summary}\n\nInspector: explain. Reviewer: verify against this evidence.`,
  };
  logEvent(runId, { type: resume ? "resume_start" : "pass_start", model: label, targetDir }, env);
  let result;
  if (resume) {
    const cpPath = join(runsDir(env), `${runId}.checkpoint.json`);
    if (!existsSync(cpPath)) throw new Error(`No checkpoint for ${runId} at ${cpPath}`);
    const checkpoint = JSON.parse(readFileSync(cpPath, "utf8"));
    result = await runner.resume(workflow, input, { checkpoint });
  } else {
    result = await runner.run(workflow, input);
  }
  logEvent(runId, { type: "pass_finished", status: result.status }, env);

  const report = renderReport({ runId, label, evidence, summary, result });
  mkdirSync(runsDir(env), { recursive: true });
  writeFileSync(join(runsDir(env), `${runId}.md`), report);
  return { result, report, evidence };
}

export function verdictLine(evidence) {
  const parts = [];
  parts.push(evidence.missingScripts.length
    ? `${evidence.missingScripts.length} missing script${evidence.missingScripts.length === 1 ? "" : "s"} (${evidence.missingScripts.join(", ")})`
    : "no missing scripts");
  parts.push(evidence.dependencyDrift.length
    ? `${evidence.dependencyDrift.length} dependency drift`
    : "no dependency drift");
  const markers = evidence.markers.todo + evidence.markers.fixme;
  parts.push(markers ? `${markers} TODO/FIXME markers` : "no TODO/FIXME markers");
  if (evidence.sonarIssues !== null) {
    parts.push(evidence.sonarIssues.length ? `${evidence.sonarIssues.length} SonarQube issues` : "no SonarQube issues");
  }
  return parts.join(" · ");
}

export function renderReport({ runId, label, evidence, summary, result }) {
  const steps = (result.steps ?? []).map((s) => `- ${s.nodeId ?? s.id ?? "step"}: ${s.status ?? ""}`).join("\n");
  const output = typeof result.output === "string" ? result.output : JSON.stringify(result.output ?? "", null, 2);
  const date = String(evidence.collectedAt ?? "").slice(0, 10);
  return [
    `# Morning report — ${runId}${date ? ` (${date})` : ""}`,
    ``,
    `**Verdict: ${verdictLine(evidence)}.**`,
    ``,
    `- Model: ${label}`,
    `- Target: ${evidence.targetDir}`,
    `- Evidence collected: ${evidence.collectedAt}`,
    `- Workflow status: ${result.status}`,
    ``,
    `## Facts (deterministic, trust these)`,
    ``,
    "```",
    summary,
    "```",
    ``,
    `## Steps`,
    steps || "- (none recorded)",
    ``,
    `## Crew output (model text, verify against facts above)`,
    ``,
    output.slice(0, 4000),
    ``,
  ].join("\n");
}

export async function overnight({ targetDir, env = process.env }) {
  const intervalMs = Number(env.INTERVAL_MS ?? 15 * 60_000);
  const durationMs = Number(env.DURATION_MS ?? 6 * 3600_000);
  const shiftId = `shift-${new Date().toISOString().slice(0, 10)}`;
  const started = Date.now();
  const passes = [];
  logEvent(shiftId, { type: "shift_start", intervalMs, durationMs, targetDir }, env);
  let n = 0;
  while (Date.now() - started < durationMs) {
    n++;
    const runId = `${shiftId}-pass-${n}`;
    try {
      const { result } = await runPass({ runId, targetDir, env });
      passes.push({ runId, status: result.status });
      // Persist pass result to disk so it survives crashes and restarts
      writeFileSync(join(runsDir(env), `${runId}.json`), JSON.stringify({ runId, status: result.status }));
    } catch (err) {
      passes.push({ runId, status: `error: ${err.message}` });
      // Persist pass result to disk so it survives crashes and restarts
      writeFileSync(join(runsDir(env), `${runId}.json`), JSON.stringify({ runId, status: `error: ${err.message}` }));
      logEvent(shiftId, { type: "pass_error", runId, error: String(err.message) }, env);
    }
    logEvent(shiftId, { type: "pass_done", runId, elapsedMs: Date.now() - started }, env);
    const remaining = durationMs - (Date.now() - started);
    if (remaining <= 0) break;
    await new Promise((r) => setTimeout(r, Math.min(intervalMs, remaining)));
  }
  const ended = new Date().toISOString();
  logEvent(shiftId, { type: "shift_end", passes }, env);
  const summary = [
    `# Night shift summary — ${shiftId}`, ``,
    `- Started: ${new Date(started).toISOString()}`, `- Ended: ${ended}`,
    `- Duration: ${((Date.now() - started) / 3600_000).toFixed(2)} hours`,
    `- Passes: ${passes.length} (${passes.filter((p) => p.status === "succeeded").length} succeeded, ${passes.filter((p) => p.status !== "succeeded").length} failed)`, ``,
    ...passes.map((p) => `- ${p.runId}: ${p.status}`), ``,
  ].join("\n");
  writeFileSync(join(runsDir(env), `${shiftId}-summary.md`), summary);
  return { shiftId, passes, summary };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd, arg, target] = process.argv.slice(2);
  const targetDir = resolve(target ?? join(ROOT, "sample-service"));
  try {
    if (cmd === "start") {
      const { report } = await runPass({ runId: arg ?? `pass-${Date.now()}`, targetDir });
      console.log(report);
    } else if (cmd === "resume") {
      if (!arg) throw new Error("usage: shift.mjs resume <runId> [targetDir]");
      const { report } = await runPass({ runId: arg, targetDir, resume: true });
      console.log(report);
    } else if (cmd === "overnight") {
      const { summary } = await overnight({ targetDir: resolve(arg ?? targetDir) });
      console.log(summary);
    } else {
      console.error("usage: shift.mjs start|resume|overnight [runId|targetDir] [targetDir]");
      process.exit(2);
    }
  } catch (err) {
    console.error(`shift failed: ${err.message}`);
    process.exit(1);
  }
}

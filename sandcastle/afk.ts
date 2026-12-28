#!/usr/bin/env node
// afk — hand a task to a sandboxed coding agent, in any repo, with any agent.
// Built on @ai-hero/sandcastle. Usage: afk --help

import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import {
  claudeCode,
  codex,
  copilot,
  cursor,
  opencode,
  pi,
  run,
} from "@ai-hero/sandcastle";
import type { AgentProvider } from "@ai-hero/sandcastle";

const HELP = `afk — run a coding agent in a sandbox on its own branch

Usage:
  afk <issue-number>            work a GitHub issue of the current repo
  afk --prompt "text"           work an ad-hoc task
  afk --prompt-file task.md     work a task written in a file

Options:
  --agent <name>       claude | kimi | codex | opencode | pi | cursor | copilot  (default: $AFK_AGENT or claude)
  --model <id>         model for the agent (default: $AFK_MODEL; claude: "opus", kimi: "kimi-for-coding")
  --sandbox <name>     seatbelt | bwrap | docker  (default: the OS's native sandbox)
  --branch <name>      branch for the agent's commits (default: agent/<issue>-<slug>)
  --iterations <n>     max agent passes before stopping (default: 1)
  --no-install         skip the dependency install inside the sandbox
  -h, --help

Credentials: ~/.config/afk/env (KEY=value per line; an empty value falls back to your shell env).
A repo can override the prompt with .sandcastle/prompt.md ({{TASK}} is replaced with the task),
and declare needs in .sandcastle/afk.json: { "postgres": "<image>", "setup": ["<command>", …] }.`;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    agent: { type: "string" },
    model: { type: "string" },
    sandbox: { type: "string" },
    branch: { type: "string" },
    iterations: { type: "string", default: "1" },
    prompt: { type: "string" },
    "prompt-file": { type: "string" },
    "no-install": { type: "boolean", default: false },
    help: { type: "boolean", short: "h", default: false },
  },
});

function fail(message: string): never {
  console.error(`afk: ${message}`);
  process.exit(1);
}

if (values.help) {
  console.log(HELP);
  process.exit(0);
}

const sh = (cmd: string, args: string[]) =>
  execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

let repoRoot: string;
try {
  repoRoot = sh("git", ["rev-parse", "--show-toplevel"]);
} catch {
  fail("not inside a git repository");
}

// --- the task ---------------------------------------------------------------

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

let task: string;
let defaultBranch: string;
const issue = positionals[0];

if (issue) {
  if (!/^\d+$/.test(issue)) fail(`expected an issue number, got "${issue}"`);
  // Fetched on the host with your gh login, so the agent needs no GitHub token.
  const raw = sh("gh", ["issue", "view", issue, "--json", "number,title,body,url,comments"]);
  const data = JSON.parse(raw) as {
    number: number;
    title: string;
    body: string;
    url: string;
    comments: { author: { login: string }; body: string }[];
  };
  const comments = data.comments
    .map((c) => `--- comment by ${c.author.login} ---\n${c.body}`)
    .join("\n\n");
  task = `GitHub issue #${data.number}: ${data.title}\n${data.url}\n\n${data.body}${
    comments ? `\n\n${comments}` : ""
  }`;
  defaultBranch = `agent/${data.number}-${slugify(data.title)}`;
} else if (values.prompt) {
  task = values.prompt;
  defaultBranch = `agent/${slugify(values.prompt) || Date.now()}`;
} else if (values["prompt-file"]) {
  task = readFileSync(resolve(values["prompt-file"]), "utf8");
  defaultBranch = `agent/${slugify(values["prompt-file"])}-${Date.now()}`;
} else {
  console.log(HELP);
  process.exit(1);
}

const branch = values.branch ?? defaultBranch;

const DEFAULT_PROMPT = `You are working unattended in a sandbox, on a fresh branch of this repository.

## Task

{{TASK}}

## How to work

1. Read the repository's agent instructions first: AGENTS.md or CLAUDE.md at the root and beside any directory you touch, plus any README they point to. Follow them over your own habits.
2. Make the smallest change that fully does the task, in the style of the surrounding code. Don't refactor what the task doesn't ask for.
3. Run the repository's own checks that apply to your change (typecheck, lint, tests). Some may be impossible here: the sandbox has no Docker and none of the host's credentials (when TEST_POSTGRES_URL is set, it is a disposable database provided for the tests). Say which ones you could not run and why; never fake a pass.
4. Commit your work with short imperative subjects. Do not add Co-Authored-By or any other attribution trailer. Do not push.
5. If the task is ambiguous or blocked, commit nothing risky: write what you found and the question you need answered.

When you are finished, print a short summary (what changed, what you verified, what you could not), then print exactly:
<promise>COMPLETE</promise>`;

const repoPrompt = join(repoRoot, ".sandcastle", "prompt.md");
const promptTemplate = existsSync(repoPrompt) ? readFileSync(repoPrompt, "utf8") : DEFAULT_PROMPT;
const prompt = promptTemplate.replaceAll("{{TASK}}", task);

// --- the agent --------------------------------------------------------------

const shellEscape = (s: string) => `'${s.replaceAll("'", String.raw`'\''`)}'`;

type KimiAgentEvent = ReturnType<AgentProvider["parseStreamLine"]>[number];

const parseKimiStreamLine: AgentProvider["parseStreamLine"] = (line) => {
  if (!line.startsWith("{")) return [];
  try {
    const event = JSON.parse(line);
    if (event.type === "session.resume_hint" && typeof event.session_id === "string") {
      return [{ type: "session_id", sessionId: event.session_id }];
    }
    if (event.type === "error") {
      const message = typeof event.message === "string"
        ? event.message
        : typeof event.error === "string"
          ? event.error
          : typeof event.error?.message === "string"
            ? event.error.message
            : "Kimi reported an unspecified error";
      return [{ type: "error", message }];
    }
    if (event.role !== "assistant") return [];

    const events: KimiAgentEvent[] = [];
    if (Array.isArray(event.tool_calls)) {
      for (const call of event.tool_calls) {
        const name = call.function?.name ?? call.name;
        if (typeof name !== "string") continue;
        const rawArgs = call.function?.arguments ?? call.arguments ?? "";
        events.push({
          type: "tool_call",
          name,
          args: typeof rawArgs === "string" ? rawArgs : JSON.stringify(rawArgs),
        });
      }
    }
    if (typeof event.content === "string" && event.content) {
      if (events.length) {
        events.push({ type: "text", text: event.content });
      } else {
        events.push({ type: "result", result: event.content });
      }
    }
    return events;
  } catch {
    return [];
  }
};

const kimiCode = (model: string): AgentProvider => ({
  name: "kimi",
  env: {
    KIMI_MODEL_NAME: model,
    KIMI_MODEL_PROVIDER_TYPE: "kimi",
    KIMI_CODE_WATCH: "false",
  },
  captureSessions: false,
  buildPrintCommand({ prompt, resumeSession, forkSession }) {
    if (forkSession) throw new Error("kimi cannot fork a session; resume it instead");
    const sessionFlag = resumeSession ? ` -S ${shellEscape(resumeSession)}` : "";
    return {
      command: `kimi${sessionFlag} -p ${shellEscape(prompt)} --output-format stream-json`,
    };
  },
  parseStreamLine: parseKimiStreamLine,
});

const agentName = values.agent ?? process.env.AFK_AGENT ?? "claude";
const defaultModel = agentName === "claude" ? "opus" : agentName === "kimi" ? "kimi-for-coding" : undefined;
const model = values.model ?? process.env.AFK_MODEL ?? defaultModel;
if (!model) fail(`--model is required for agent "${agentName}" (or set AFK_MODEL)`);

const agents: Record<string, (model: string) => AgentProvider> = {
  claude: (m) => claudeCode(m),
  kimi: (m) => kimiCode(m),
  codex: (m) => codex(m),
  opencode: (m) => opencode(m),
  pi: (m) => pi(m),
  cursor: (m) => cursor(m),
  copilot: (m) => copilot(m),
};
const makeAgent = agents[agentName];
if (!makeAgent) fail(`unknown agent "${agentName}" (one of: ${Object.keys(agents).join(", ")})`);

// --- credentials ------------------------------------------------------------

// Native sandboxes hide your home directory, so agent logins live here instead.
const envFile = join(homedir(), ".config", "afk", "env");
const env: Record<string, string> = {};
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const key = trimmed.slice(0, trimmed.indexOf("=")).trim();
    const raw = trimmed.slice(trimmed.indexOf("=") + 1).trim().replace(/^(['"])(.*)\1$/, "$2");
    const value = raw || process.env[key];
    if (value) env[key] = value;
  }
}

// --- the sandbox ------------------------------------------------------------

const npmCache = join(homedir(), ".npm");
const mounts = existsSync(npmCache) ? [{ hostPath: npmCache, sandboxPath: npmCache }] : [];
if (mounts.length) env.npm_config_cache = npmCache;

const sandboxName =
  values.sandbox ?? (process.platform === "darwin" ? "seatbelt" : process.platform === "linux" ? "bwrap" : "docker");

async function makeSandbox() {
  switch (sandboxName) {
    case "seatbelt": {
      const { seatbelt } = await import("@ai-hero/sandcastle/sandboxes/seatbelt");
      return seatbelt({ env, mounts });
    }
    case "bwrap": {
      const { bwrap } = await import("@ai-hero/sandcastle/sandboxes/bwrap");
      return bwrap({ env, mounts });
    }
    case "docker": {
      const { docker } = await import("@ai-hero/sandcastle/sandboxes/docker");
      return docker({ env });
    }
    default:
      fail(`unknown sandbox "${sandboxName}" (one of: seatbelt, bwrap, docker)`);
  }
}

// --- what the repo asks for (.sandcastle/afk.json) ---------------------------

interface RepoConfig {
  /** Postgres image to start on the host per run; its URL reaches the sandbox as TEST_POSTGRES_URL. */
  postgres?: string;
  /** Commands run inside the sandbox after the dependency install. */
  setup?: string[];
}
const configFile = join(repoRoot, ".sandcastle", "afk.json");
const repoConfig: RepoConfig = existsSync(configFile)
  ? (JSON.parse(readFileSync(configFile, "utf8")) as RepoConfig)
  : {};

// The sandbox can't reach Docker, but it can reach the host's localhost, so a
// throwaway database runs out here and is removed however afk exits.
if (repoConfig.postgres) {
  const password = randomBytes(16).toString("hex");
  const id = sh("docker", [
    "run", "-d", "--rm",
    "-e", `POSTGRES_PASSWORD=${password}`, "-e", "POSTGRES_DB=test",
    "-p", "127.0.0.1::5432",
    repoConfig.postgres,
    "postgres", "-c", "fsync=off", "-c", "synchronous_commit=off", "-c", "full_page_writes=off",
  ]);
  const removeDb = () => {
    try {
      execFileSync("docker", ["rm", "-f", id], { stdio: "ignore" });
    } catch {}
  };
  process.on("exit", removeDb);
  process.once("SIGINT", () => process.exit(130));
  process.once("SIGTERM", () => process.exit(143));

  const port = sh("docker", ["port", id, "5432/tcp"]).split("\n")[0]!.split(":").pop();
  // Over TCP, so initdb's socket-only bootstrap server doesn't count as ready.
  for (let attempt = 0; ; attempt++) {
    try {
      sh("docker", ["exec", id, "pg_isready", "-h", "127.0.0.1", "-U", "postgres", "-d", "test"]);
      break;
    } catch {
      if (attempt >= 60) fail(`postgres (${repoConfig.postgres}) did not become ready`);
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  env.TEST_POSTGRES_URL = `postgres://postgres:${password}@127.0.0.1:${port}/test`;
  console.log(`afk: postgres ${repoConfig.postgres} on 127.0.0.1:${port} for this run`);
}

const lockfiles: [string, string][] = [
  ["pnpm-lock.yaml", "pnpm install --frozen-lockfile"],
  ["bun.lock", "bun install --frozen-lockfile"],
  ["bun.lockb", "bun install --frozen-lockfile"],
  ["yarn.lock", "yarn install --immutable"],
  ["package-lock.json", "npm ci"],
];
const install = lockfiles.find(([file]) => existsSync(join(repoRoot, file)))?.[1];
const setupCommands = [
  ...(install && !values["no-install"] ? [install] : []),
  ...(repoConfig.setup ?? []),
].map((command) => ({ command, timeoutMs: 15 * 60_000 }));
const hooks = setupCommands.length ? { sandbox: { onSandboxReady: setupCommands } } : undefined;

// --- run ----------------------------------------------------------------------

const base = sh("git", ["rev-parse", "--abbrev-ref", "HEAD"]);
console.log(`afk: ${agentName} (${model}) in ${sandboxName} → ${branch} (from ${base})`);

let result: Awaited<ReturnType<typeof run>>;
try {
  result = await run({
    agent: makeAgent(model),
    sandbox: await makeSandbox(),
    cwd: repoRoot,
    prompt,
    name: branch,
    branchStrategy: { type: "branch", branch },
    maxIterations: Number(values.iterations),
    ...(hooks ? { hooks } : {}),
  });
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  const loginHint = /log ?in|auth|api key|token/i.test(message)
    ? `\n  The agent has no login inside the sandbox: add its token to ${envFile}`
    : "";
  fail(`${message.trim()}${loginHint}\n  branch ${branch} was left in place; delete it with: git branch -D ${branch}`);
}

console.log(`
afk: ${result.commits.length} commit(s) on ${result.branch}${
  result.completionSignal ? "" : " — the agent did not signal completion"
}`);
if (result.logFilePath) console.log(`  log:    ${result.logFilePath}`);
if (result.preservedWorktreePath) console.log(`  uncommitted work kept in: ${result.preservedWorktreePath}`);
if (result.commits.length) console.log(`  review: hunk diff ${base} ${result.branch}`);

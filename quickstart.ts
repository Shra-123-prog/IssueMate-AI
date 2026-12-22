import { EchoModelProvider, OmegaRuntime, ProviderRegistry, SkillRegistry, ToolRegistry, type AgentSpec } from "@future-agi/omega-core";
import agentJson from "./omega.agent.json" with { type: "json" };
import { scaffoldTools } from "./tools.js";
import { scaffoldSkills } from "./skills.js";
import { mkdir, appendFile, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const agent = agentJson as AgentSpec;
const providers = new ProviderRegistry().register(new EchoModelProvider());
const tools = new ToolRegistry();
for (const tool of scaffoldTools) {
  tools.register(tool);
}
// The spec's skills are registered too: a spec that declares a skill nothing registers is blocked
// by the agent contract, so the generated app must supply every capability its own spec names.
const skills = new SkillRegistry();
for (const skill of scaffoldSkills) {
  skills.register(skill);
}
const runtime = new OmegaRuntime({ providers, tools, skills });



// STEP 1: Fetch GitHub issues


const repository = "facebook/react";
const logDir = path.join(process.cwd(), "logs");
const statePath = path.join(logDir, "state.json");
const logPath = path.join(logDir, "nightshift.log");

await mkdir(logDir, { recursive: true });

async function log(message: string) {
  const entry = `[${new Date().toISOString()}] ${message}\n`;
  console.log(entry.trim());
  await appendFile(logPath, entry);
}

let state: any = null;

try {
  const saved = await readFile(statePath, "utf8");
  const previous = JSON.parse(saved);

  if (
    previous.repository === repository &&
    previous.status === "running"
  ) {
    state = previous;
    await log(`Restart recovery: resuming after step ${state.lastCompletedStep}`);
  }
} catch {
  // No previous recovery state. Start a new execution.
}

if (!state) {
  state = {
    repository,
    status: "running",
    lastCompletedStep: 0,
    issues: [],
    categorized: null,
    duplicates: null,
    report: null
  };
}

async function saveState() {
  await writeFile(statePath, JSON.stringify(state, null, 2));
}

state.status = "running";
await saveState();

try {
  // STEP 1: Fetch GitHub issues
  if (state.lastCompletedStep < 1) {
    await log("Step 1: Fetching GitHub issues");

    const fetchTool = scaffoldTools.find(
      item => item.name === "fetch_github_issues"
    );

    if (!fetchTool) throw new Error("GitHub fetch tool not found");

    const fetched = await fetchTool.execute(
      { owner: "facebook", repo: "react" },
      {} as any
    );

    state.issues = (fetched as any).issues;
    state.lastCompletedStep = 1;
    await saveState();

    await log(`Fetched ${state.issues.length} issues`);
  }

  const issues = state.issues;

  // STEP 2: Categorize issues
  if (state.lastCompletedStep < 2) {
    await log("Step 2: Categorizing issues");

    const categorizeTool = scaffoldTools.find(
      item => item.name === "categorize_issues"
    );

    if (!categorizeTool) throw new Error("Categorization tool not found");

    state.categorized = await categorizeTool.execute(
      { issues },
      {} as any
    );

    state.lastCompletedStep = 2;
    await saveState();

    await log("Issue categorization completed");
  }

  // STEP 3: Detect duplicates
  if (state.lastCompletedStep < 3) {
    await log("Step 3: Detecting possible duplicates");

    const duplicateTool = scaffoldTools.find(
      item => item.name === "detect_duplicate_issues"
    );

    if (!duplicateTool) throw new Error("Duplicate detection tool not found");

    state.duplicates = await duplicateTool.execute(
      { issues },
      {} as any
    );

    state.lastCompletedStep = 3;
    await saveState();

    await log(
      `Found ${state.duplicates.possibleDuplicatePairs} possible duplicate pairs`
    );
  }

  // STEP 4: Generate daily report
  if (state.lastCompletedStep < 4) {
    await log("Step 4: Generating daily report");

    const categories = state.categorized.categorizedIssues;

    const counts = {
      bug: 0,
      featureRequest: 0,
      documentation: 0,
      other: 0
    };

    for (const issue of categories) {
      if (issue.category === "bug") counts.bug++;
      else if (issue.category === "feature request") counts.featureRequest++;
      else if (issue.category === "documentation") counts.documentation++;
      else counts.other++;
    }

    state.report = `
========== ISSUE MATE AI ==========
          DAILY ISSUE REPORT
==================================

Repository: ${repository}
Total Issues: ${issues.length}

BUGS: ${counts.bug}
FEATURE REQUESTS: ${counts.featureRequest}
DOCUMENTATION: ${counts.documentation}
OTHER: ${counts.other}

POSSIBLE DUPLICATE PAIRS:
${state.duplicates.possibleDuplicatePairs}

Generated At: ${new Date().toISOString()}

==================================
`;

    state.lastCompletedStep = 4;
    await saveState();
  }

  console.log(state.report);

  state.status = "completed";
  await saveState();

  await log("Pipeline completed successfully");

} catch (error) {
  await log(`ERROR: ${String(error)}`);
  throw error;
}

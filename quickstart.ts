import {
  AgentWorkflowRunner,
  EchoModelProvider,
  OmegaRuntime,
  ProviderRegistry,
  SkillRegistry,
  ToolRegistry,
  type AgentSpec,
  type AgentWorkflow,
  type JsonObject
} from "@future-agi/omega-core";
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
const runner = new AgentWorkflowRunner({ runtime, agents: [agent] });
async function runToolStep(
  stepId: string,
  toolName: string,
  args: JsonObject
): Promise<any> {
  let toolResult: any;
  const registry = new ToolRegistry();
  for (const tool of scaffoldTools as any[]) {
    registry.register(
      tool.name === toolName
        ? {
            ...tool,
            execute: async (_input: any, context: any) => {
              toolResult = await tool.execute(args, context);
              return toolResult;
            }
          }
        : tool
    );
  }
  const stepRuntime = new OmegaRuntime({ providers, tools: registry, skills });
  const stepRunner = new AgentWorkflowRunner({ runtime: stepRuntime, agents: [agent] });

  const workflow: AgentWorkflow = {
    id: `issuemate-${stepId}`,
    name: `IssueMate ${stepId}`,
    entryNodeIds: ["step"],
    outputNodeId: "step",
    nodes: [
      {
        id: "step",
        kind: "tool",
        label: toolName,
        config: { tool: toolName, arguments: args }
      }
    ],
    edges: []
  };

  const result = await stepRunner.run(workflow, { input: args });
  if (result.status !== "succeeded" || toolResult === undefined) {
    console.dir(result, { depth: null });
    throw new Error(`Workflow step "${stepId}" (${toolName}) ${result.status}`);
  }

  return toolResult;
}

const repository = "facebook/react";
const logDir = path.join(process.cwd(), "logs");
const reportDir = path.join(process.cwd(), "reports");
const statePath = path.join(logDir, "state.json");
const logPath = path.join(logDir, "nightshift.log");
const reportPath = path.join(reportDir, "latest.md");

await mkdir(logDir, { recursive: true });
await mkdir(reportDir, { recursive: true });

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

    const fetched = await runToolStep("fetch-issues", "fetch_github_issues", {
      owner: "facebook",
      repo: "react"
    });

    state.issues = fetched.issues;
    state.lastCompletedStep = 1;
    await saveState();

    await log(`Fetched ${state.issues.length} issues`);
  }

  const issues = state.issues;

  // STEP 2: Categorize issues
  if (state.lastCompletedStep < 2) {
    await log("Step 2: Categorizing issues");

    state.categorized = await runToolStep("categorize-issues", "categorize_issues", {
      issues
    });

    state.lastCompletedStep = 2;
    await saveState();

    await log("Issue categorization completed");

    const demoDelayMs = Number(process.env.DEMO_DELAY_MS ?? "0");
    if (Number.isFinite(demoDelayMs) && demoDelayMs > 0) {
      await log(`DEMO_DELAY_MS: pausing for ${demoDelayMs}ms after step 2`);
      await new Promise((resolve) => setTimeout(resolve, demoDelayMs));
    }
  }

  // STEP 3: Detect duplicates
  if (state.lastCompletedStep < 3) {
    await log("Step 3: Detecting possible duplicates");

    state.duplicates = await runToolStep("detect-duplicates", "detect_duplicate_issues", {
      issues
    });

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

    const duplicatePairs: Array<{
      issue1: number;
      issue2: number;
      title1: string;
      title2: string;
      similarity: number;
    }> = Array.isArray(state.duplicates.duplicates)
      ? state.duplicates.duplicates
      : [];

    const duplicateLines =
      duplicatePairs.length > 0
        ? duplicatePairs
            .map(
              (pair) =>
                `- #${pair.issue1} ("${pair.title1}") <-> #${pair.issue2} ("${pair.title2}") (similarity: ${pair.similarity})`
            )
            .join("\n")
        : "- None";

    state.report = `# IssueMate AI — Daily Issue Report

- **Repository:** ${repository}
- **Total Issues:** ${issues.length}
- **Generated At:** ${new Date().toISOString()}

## Category Counts

- **Bugs:** ${counts.bug}
- **Feature Requests:** ${counts.featureRequest}
- **Documentation:** ${counts.documentation}
- **Other:** ${counts.other}

## Possible Duplicate Pairs (${state.duplicates.possibleDuplicatePairs})

${duplicateLines}
`;

    await writeFile(reportPath, state.report, "utf8");
    await log(`Saved report to ${reportPath}`);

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

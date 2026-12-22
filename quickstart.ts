import { EchoModelProvider, OmegaRuntime, ProviderRegistry, SkillRegistry, ToolRegistry, type AgentSpec } from "@future-agi/omega-core";
import agentJson from "./omega.agent.json" with { type: "json" };
import { scaffoldTools } from "./tools.js";
import { scaffoldSkills } from "./skills.js";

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

const fetchTool = scaffoldTools.find(
  (item) => item.name === "fetch_github_issues"
);

if (!fetchTool) {
  throw new Error("GitHub fetch tool not found!");
}

const fetched = await fetchTool.execute(
  {
    owner: "facebook",
    repo: "react"
  },
  {} as any
);

const issues = (fetched as any).issues;

console.log("\n===== GITHUB ISSUES FETCHED =====");
console.log("Total issues:", issues.length);


// STEP 2: Categorize issues

const categorizeTool = scaffoldTools.find(
  (item) => item.name === "categorize_issues"
);

if (!categorizeTool) {
  throw new Error("Categorization tool not found!");
}

const categorized = await categorizeTool.execute(
  { issues },
  {} as any
);

console.log("\n===== ISSUE CATEGORIZATION =====");
console.log(JSON.stringify(categorized, null, 2));


// STEP 3: Detect duplicate issues

const duplicateTool = scaffoldTools.find(
  (item) => item.name === "detect_duplicate_issues"
);

if (!duplicateTool) {
  throw new Error("Duplicate detection tool not found!");
}

const duplicates = await duplicateTool.execute(
  { issues },
  {} as any
);

console.log("\n===== DUPLICATE DETECTION =====");
console.log(JSON.stringify(duplicates, null, 2));


// STEP 4: Generate daily report

const categories = (categorized as any).categorizedIssues;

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

const report = `
========== ISSUE MATE AI ==========
          DAILY ISSUE REPORT
==================================

Repository: facebook/react

Total Issues: ${issues.length}

BUGS: ${counts.bug}
FEATURE REQUESTS: ${counts.featureRequest}
DOCUMENTATION: ${counts.documentation}
OTHER: ${counts.other}

POSSIBLE DUPLICATE PAIRS:
${(duplicates as any).possibleDuplicatePairs}

Generated At: ${new Date().toLocaleString()}

==================================
`;

console.log(report);
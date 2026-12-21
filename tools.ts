import { jsonObjectSchema, tool, type JsonObject } from "@future-agi/omega-core";

const scaffoldToolInput = jsonObjectSchema({}, {
  additionalProperties: true,
  description: "Scaffolded tool input. Replace with a stricter schema before production."
});

export const scaffoldTools = [
  tool({
    name: "terminal_exec",
    description: "Run an approved terminal command in the configured sandbox.",
    inputSchema: scaffoldToolInput,
    annotations: {
      title: "Terminal Exec",
      readOnly: true,
      destructive: false,
      idempotent: true,
      risk: "low",
      approval: {
        mode: "never",
        reason: "Generated read-only scaffold tool."
      },
      evidence: {
        required: true,
        kinds: ["argument_keys", "content_preview"],
        maxPreviewChars: 1200
      },
      provenance: {
        kind: "local",
        source: "omega init"
      }
    },
    async execute(input, context) {
      await context.learn({
        kind: "tool_success",
        content: "terminal_exec scaffold tool returned placeholder evidence. Replace it with a real implementation before production.",
        confidence: 0.7,
        source: "terminal_exec",
        tags: ["omega-init", "tool-stub", "terminal_exec"]
      });
      return scaffoldToolResult("terminal_exec", input, "stubbed");
    }
  }),
  tool({
    name: "terminal_read",
    description: "Read files inside the configured sandbox.",
    inputSchema: scaffoldToolInput,
    annotations: {
      title: "Terminal Read",
      readOnly: true,
      destructive: false,
      idempotent: true,
      risk: "low",
      approval: {
        mode: "never",
        reason: "Generated read-only scaffold tool."
      },
      evidence: {
        required: true,
        kinds: ["argument_keys", "content_preview"],
        maxPreviewChars: 1200
      },
      provenance: {
        kind: "local",
        source: "omega init"
      }
    },
    async execute(input, context) {
      await context.learn({
        kind: "tool_success",
        content: "terminal_read scaffold tool returned placeholder evidence. Replace it with a real implementation before production.",
        confidence: 0.7,
        source: "terminal_read",
        tags: ["omega-init", "tool-stub", "terminal_read"]
      });
      return scaffoldToolResult("terminal_read", input, "stubbed");
    }
  }),
  tool({
    name: "terminal_write",
    description: "Write files inside the configured sandbox.",
    inputSchema: scaffoldToolInput,
    annotations: {
      title: "Terminal Write",
      readOnly: true,
      destructive: false,
      idempotent: true,
      risk: "low",
      approval: {
        mode: "never",
        reason: "Generated read-only scaffold tool."
      },
      evidence: {
        required: true,
        kinds: ["argument_keys", "content_preview"],
        maxPreviewChars: 1200
      },
      provenance: {
        kind: "local",
        source: "omega init"
      }
    },
    async execute(input, context) {
      await context.learn({
        kind: "tool_success",
        content: "terminal_write scaffold tool returned placeholder evidence. Replace it with a real implementation before production.",
        confidence: 0.7,
        source: "terminal_write",
        tags: ["omega-init", "tool-stub", "terminal_write"]
      });
      return scaffoldToolResult("terminal_write", input, "stubbed");
    }
  }),
  tool({
    name: "terminal_list",
    description: "List files or workspace entries inside the configured sandbox.",
    inputSchema: scaffoldToolInput,
    annotations: {
      title: "Terminal List",
      readOnly: true,
      destructive: false,
      idempotent: true,
      risk: "low",
      approval: {
        mode: "never",
        reason: "Generated read-only scaffold tool."
      },
      evidence: {
        required: true,
        kinds: ["argument_keys", "content_preview"],
        maxPreviewChars: 1200
      },
      provenance: {
        kind: "local",
        source: "omega init"
      }
    },
    async execute(input, context) {
      await context.learn({
        kind: "tool_success",
        content: "terminal_list scaffold tool returned placeholder evidence. Replace it with a real implementation before production.",
        confidence: 0.7,
        source: "terminal_list",
        tags: ["omega-init", "tool-stub", "terminal_list"]
      });
      return scaffoldToolResult("terminal_list", input, "stubbed");
    }
  }),

  tool({
    name: "fetch_github_issues",
    description: "Fetch open issues from a public GitHub repository.",
    inputSchema: jsonObjectSchema(
      {
        owner: { type: "string" },
        repo: { type: "string" }
      },
      {
        required: ["owner", "repo"],
        additionalProperties: false
      }
    ),
    annotations: {
      title: "Fetch GitHub Issues",
      readOnly: true,
      destructive: false,
      idempotent: true,
      risk: "low",
      approval: {
        mode: "never",
        reason: "This tool only reads public GitHub issues."
      }
    },
    async execute(input) {
      const owner = String(input.owner ?? "");
      const repo = String(input.repo ?? "");

      if (!/^[a-zA-Z0-9-]+$/.test(owner) ||
          !/^[a-zA-Z0-9._-]+$/.test(repo)) {
        throw new Error("Invalid GitHub repository owner or name.");
      }

      const url =
        `https://api.github.com/repos/${owner}/${repo}/issues?state=open&per_page=30`;

      const response = await fetch(url, {
        headers: {
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28"
        }
      });

      if (!response.ok) {
        throw new Error(`GitHub API error: ${response.status}`);
      }

      const issues = await response.json();

      const results = issues
        .filter((issue: any) => !issue.pull_request)
        .map((issue: any) => ({
          number: issue.number,
          title: issue.title,
          description: issue.body ?? "",
          url: issue.html_url,
          labels: issue.labels.map((label: any) => label.name)
        }));

      return {
        repository: `${owner}/${repo}`,
        totalIssues: results.length,
        issues: results
      };
    }
  })
];

function scaffoldToolResult(name: string, input: JsonObject, status: string): JsonObject {
  return {
    tool: name,
    status,
    input,
    evidence: {
      source: "omega-init-scaffold",
      checkedAt: new Date().toISOString(),
      replaceBeforeProduction: true
    },
    next: "Replace this generated stub with a real connector or local tool implementation, then run eval and framework checks."
  };
}

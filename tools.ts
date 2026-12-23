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
    ,
  tool({
    name: "categorize_issues",
    description: "Categorize GitHub issues as bugs, feature requests, documentation, or other.",
    inputSchema: jsonObjectSchema(
      {
        issues: {
          type: "array",
          items: {
            type: "object",
            properties: {
              number: { type: "number" },
              title: { type: "string" },
              description: { type: "string" }
            },
            required: ["number", "title", "description"],
            additionalProperties: true
          }
        }
      },
      {
        required: ["issues"],
        additionalProperties: false
      }
    ),
    annotations: {
      title: "Categorize GitHub Issues",
      readOnly: true,
      destructive: false,
      idempotent: true,
      risk: "low",
      approval: {
        mode: "never",
        reason: "This tool only analyzes issue text and does not modify GitHub."
      }
    },
    async execute(input) {
      const issues = input.issues as Array<{
        number: number;
        title: string;
        description: string;
      }>;

      const categorized = issues.map((issue) => {
        const text = `${issue.title} ${issue.description}`.toLowerCase();
        const cleanedText = text.replace(/\b[\w.-]+\.(?:js|ts|jsx|tsx|mjs|cjs)\b/g, " ");

        let category = "other";

        if (
          /\b(?:bug|error|crash|broken|fail|exception|incorrect)\b/.test(cleanedText)
        ) {
          category = "bug";
        } else if (
          /\b(?:feature|enhancement|request|add support|new functionality)\b/.test(cleanedText)
        ) {
          category = "feature request";
        } else if (
          /\b(?:documentation|docs|readme|typo|guide)\b/.test(cleanedText)
        ) {
          category = "documentation";
        }

        return {
          number: issue.number,
          title: issue.title,
          category
        };
      });

      return {
        totalIssues: categorized.length,
        categorizedIssues: categorized
      };
    }
  })
  ,
  tool({
    name: "detect_duplicate_issues",
    description: "Identify potentially duplicate GitHub issues by comparing their titles.",
    inputSchema: jsonObjectSchema(
      {
        issues: {
          type: "array",
          items: {
            type: "object",
            properties: {
              number: { type: "number" },
              title: { type: "string" }
            },
            required: ["number", "title"],
            additionalProperties: true
          }
        }
      },
      {
        required: ["issues"],
        additionalProperties: false
      }
    ),
    annotations: {
      title: "Detect Duplicate Issues",
      readOnly: true,
      destructive: false,
      idempotent: true,
      risk: "low",
      approval: {
        mode: "never",
        reason: "This tool only compares issue titles and does not modify GitHub."
      }
    },
    async execute(input) {
      const issues = input.issues as Array<{
        number: number;
        title: string;
      }>;

      const normalize = (title: string) =>
        title.toLowerCase()
          .replace(/[^a-z0-9\s]/g, " ")
          .replace(/\s+/g, " ")
          .trim();

      const duplicates: Array<{
        issue1: number;
        issue2: number;
        title1: string;
        title2: string;
        similarity: number;
      }> = [];

      for (let i = 0; i < issues.length; i++) {
        for (let j = i + 1; j < issues.length; j++) {
          const words1 = new Set(normalize(issues[i].title).split(" "));
          const words2 = new Set(normalize(issues[j].title).split(" "));

          const common = [...words1].filter(word => words2.has(word));
          const total = new Set([...words1, ...words2]).size;

          const similarity = total === 0 ? 0 : common.length / total;

          if (similarity >= 0.5) {
            duplicates.push({
              issue1: issues[i].number,
              issue2: issues[j].number,
              title1: issues[i].title,
              title2: issues[j].title,
              similarity: Number(similarity.toFixed(2))
            });
          }
        }
      }

      return {
        possibleDuplicatePairs: duplicates.length,
        duplicates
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

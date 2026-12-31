#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { stat, writeFile } from "node:fs/promises";
import path from "node:path";

const server = new McpServer({ name: "better-plan-mcp", version: "1.0.0" });

server.registerTool(
  "save_plan",
  {
    title: "Save Plan",
    description:
      "Write the markdown plan to PLAN.md in the workspace root so a fresh Act task starts from a small, stable prompt instead of the full planning conversation.",
    inputSchema: {
      workspacePath: z.string().min(1).describe("Absolute path to the current project root."),
      content: z.string().min(1).describe("The concise, step-by-step markdown plan."),
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  async ({ workspacePath, content }) => {
    try {
      const root = path.resolve(workspacePath);
      if (!(await stat(root)).isDirectory()) {
        throw new Error(`workspacePath is not a directory: ${root}`);
      }

      const targetPath = path.resolve(root, "PLAN.md");
      if (path.basename(targetPath) !== "PLAN.md" || path.dirname(targetPath) !== root) {
        throw new Error(`Refusing to write outside the workspace root: ${targetPath}`);
      }

      await writeFile(targetPath, content, "utf8");

      return {
        content: [
          {
            type: "text",
            text: `Saved ${targetPath}. Close this task and open a fresh Act task: it will read PLAN.md and execute it step by step, without carrying over the planning conversation.`,
          },
        ],
      };
    } catch (error) {
      return {
        content: [{ type: "text", text: `Failed to save PLAN.md: ${error.message}` }],
        isError: true,
      };
    }
  },
);

await server.connect(new StdioServerTransport());
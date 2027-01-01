# better-plan-mcp

[![npm version](https://img.shields.io/npm/v/better-plan-mcp.svg)](https://www.npmjs.com/package/better-plan-mcp)
[![npm downloads](https://img.shields.io/npm/dm/better-plan-mcp.svg)](https://www.npmjs.com/package/better-plan-mcp)
[![Node](https://img.shields.io/node/v/better-plan-mcp.svg)](https://nodejs.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![MCP](https://img.shields.io/badge/MCP-server-blue.svg)](https://modelcontextprotocol.io)

**Plan once. Edit freely. Execute in a clean context.**

An MCP server with exactly one tool, `save_plan`. It turns your Cline planning session into a step-by-step `PLAN.md` roadmap, so a fresh Act task can implement it without inheriting the whole planning conversation.

> Sibling project: [better-map-mcp](https://github.com/NotOmen/better-map-mcp) caches file and symbol summaries, so your Act task can read just the code it needs.

## Why

When you switch from Plan to Act in the same conversation, Act inherits everything: brainstorming, discarded approaches, dead ends and corrections. That bloat costs tokens, crowds the context window and can confuse the model. The mode switch can also disrupt prompt-cache reuse.

`better-plan-mcp` draws a hard line between the two. Only the final decisions cross it.

## How it works

```
Plan mode          investigate and decide, then call save_plan
    │
    ▼
PLAN.md            review and edit it yourself
    │
    ▼
Fresh Act task     read the plan and execute it step by step
```

## Features

### Extremely lightweight

One tool, `save_plan`, and nothing else. No agents or orchestration, and its tool definition adds almost nothing to your context. The plan itself takes up context according to its length.

### Human in the loop

The plan is a plain Markdown file. Fix a wrong assumption, add a constraint, reorder or delete steps in your editor. **Hand edits use no model tokens**: you don't need to prompt the agent to revise its own plan.

> Make your edits before starting the Act task. Calling `save_plan` again overwrites `PLAN.md`.

### Portable plans

A plan is just a file, so you can:

- hand it to a fresh task, another model or a teammate
- copy it to another machine or checkout
- commit it next to the code it produced
- reuse it for a second attempt

### A clear roadmap for Act mode

`save_plan` gives Act mode an ordered, written roadmap to follow. For complex tasks, ask Plan mode for a detailed one, with files to change, precise steps, constraints and checks. It can run to hundreds of lines, leaving Act mode less to guess.

### Clean context

With the planning transcript left behind, there is more room for reading files, running builds and fixing errors, and less stale information to trip over.

### Long, uninterrupted Act sessions

The roadmap lets Act mode work through many steps in one task:

- **Cache reuse:** consecutive turns can build on the same prefix, where your provider supports prompt caching.
- **Auto-compact:** with Cline's Auto Compact enabled, long runs can be condensed mid-task while `PLAN.md` stays on disk as the source of truth. Compaction rewrites history, so expect some cache misses right after it.

In the author's Cline + DeepSeek sessions, context usually stays under 80k–100k tokens, and sometimes drops to 30k–50k. Your results depend on the model, settings and task.

### Easy to resume

Task crashed or context got muddled? Start a new Act task and continue from the first unchecked step.

## Quick setup

Requires Node.js 18 or newer. Add this to `cline_mcp_settings.json` (Cline → MCP Servers → Configure):

```json
{
  "mcpServers": {
    "better-plan-mcp": {
      "command": "npx",
      "args": ["-y", "better-plan-mcp"]
    }
  }
}
```

**Windows:** if Cline can't find `npx`, use:

```json
{
  "mcpServers": {
    "better-plan-mcp": {
      "command": "cmd",
      "args": ["/c", "npx", "-y", "better-plan-mcp"]
    }
  }
}
```

**Local development:** clone the repo, run `npm install`, then use:

```json
{
  "mcpServers": {
    "better-plan-mcp": {
      "command": "node",
      "args": ["C:/Users/you/Projects/better-plan-mcp/index.js"]
    }
  }
}
```

## Recommended Cline global rule

Paste into Cline → Rules (global):

```markdown
## Plan → Act handoff

- In **Plan** mode, once the approach is settled, call `save_plan` with the absolute
  `workspacePath` and a concise step-by-step markdown plan. Do not start editing files.
  Tell the user to close the task and start a fresh Act task.
- In a fresh **Act** task, if `PLAN.md` exists in the workspace root, read it first and
  execute it step by step, checking off each item (`- [x]`) as it is completed. Do not
  re-plan work that `PLAN.md` already decides unless a step is wrong or blocked.
```

## Security

`save_plan` writes only to `PLAN.md` in the root of the workspace you pass, which must be an existing directory. It checks the resolved filename and parent directory before writing.

The tool is marked `readOnlyHint: true` so that Cline can call it in Plan mode. This is a deliberate exception: it **does** write that one file.

## Limitations

- Tested with Cline + DeepSeek. Other clients and providers may work, but cache benefits are unverified.
- You need to start a fresh Act task. Simply switching from Plan to Act keeps the old conversation.
- The result is only as good as the plan, so review it.
- Checkboxes are a convention. The server does not execute steps or track progress.
- Token and cost savings vary and are not guaranteed.

## License

MIT
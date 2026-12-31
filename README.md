# better-plan-mcp

An MCP server with exactly one tool: `save_plan`. It writes your Cline plan to `PLAN.md` so the coding task starts fresh instead of inheriting the whole planning conversation.

## The Hook

Switching Plan → Act mid-conversation in Cline rewrites the message prefix, so the provider's prompt cache misses on every request that follows. On DeepSeek that means re-billing the entire conversation at uncached input rates — **30x–50x the cost per turn** — while the Act agent drags **80k+ tokens of brainstorming dead weight** through every edit it makes.

`better-plan-mcp` breaks that chain. Planning produces a small file; coding starts a new task with a tiny, stable prefix.

## How It Works

```
┌─────────────────────────────┐
│ 1. Plan mode                │  Agent investigates, debates options,
│    calls save_plan          │  writes the decisions to PLAN.md.
└──────────────┬──────────────┘
               │  PLAN.md on disk
               ▼
┌─────────────────────────────┐
│ 2. Close the task           │  The 80k-token planning transcript is
│                             │  discarded, not carried forward.
└──────────────┬──────────────┘
               │
               ▼
┌─────────────────────────────┐
│ 3. Fresh Act task           │  Reads PLAN.md, executes step by step.
│    ~5k token prefix         │  Cache prefix never breaks → cheap turns.
└─────────────────────────────┘
```

## Quick Setup

Add to `cline_mcp_settings.json` (Cline → MCP Servers → Configure):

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

Local development, from a clone:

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

On Windows, if `npx` is not on the PATH Cline sees, use `"command": "cmd", "args": ["/c", "npx", "-y", "better-plan-mcp"]`.

## Recommended Cline Global Rule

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

## Security Guarantee

`save_plan` is path-locked: the target is always `path.resolve(workspacePath, "PLAN.md")`, and the server asserts the basename is `PLAN.md` and the dirname is the resolved workspace root before writing. It cannot write to any other filename, follow a traversal, or touch anything outside the project root. `workspacePath` must be an existing directory.

`readOnlyHint: true` is a deliberate, narrow exception to the MCP hint's usual meaning: it is what lets Cline call the tool from Plan mode, and the only thing it can write is the `PLAN.md` it owns and rewrites idempotently.

## License

MIT

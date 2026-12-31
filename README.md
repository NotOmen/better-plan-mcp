# better-plan-mcp

An MCP server with exactly one tool: `save_plan`. It writes your Cline plan to `PLAN.md` so the coding task starts fresh instead of inheriting the whole planning conversation.

## The Hook

Switching from Plan → Act mid-conversation in Cline can rewrite the message prefix, disrupting prompt-cache reuse on subsequent requests.

On DeepSeek, losing cached-prefix reuse can mean paying the uncached input rate for conversation history that would otherwise qualify for discounted cache reads.

Worse, the Act agent inherits the entire planning conversation: brainstorming, discarded approaches, dead ends and potentially tens of thousands of tokens of irrelevant context.

`better-plan-mcp` breaks that chain. Planning produces a concise, structured `PLAN.md`. You close the planning task and start a fresh Act task that reads the plan and gets straight to implementation.

Less context baggage. Clearer instructions. More room to code. Potentially better cache economics.

## Who is this for?

- Cline users running long Plan → Act sessions.
- DeepSeek users who care about prompt-cache efficiency.
- Developers who want a hard boundary between planning and implementation.
- Anyone who wants a persistent, editable implementation plan instead of one buried in a chat log.

## Benefits

### A real plan you can hold in your hands

A conversation is hard to review systematically; it's a scroll of proposals, corrections and half-decided options. A `PLAN.md` is:

- **Editable.** Fix a step, reorder it, or drop it before the Act task ever runs.
- **Version-controllable.** Diff it, commit it, keep it in history next to the code it produced.
- **Inspectable.** Read the whole plan in a minute and catch the wrong assumption now rather than after five failed edits.
- **Reusable.** The same plan can drive another attempt, another model, or a teammate.
- **Easy to share.** Send a file, not a transcript.

This is worth having on its own, independently of token savings. The plan becomes the contract; the conversation stays disposable.

**A more stable prefix for cache reuse.** A fresh Act task starts from a small prompt that stays fixed between turns, while a mid-conversation mode switch can rewrite a large prefix. That's a better shape for prompt-cache reuse, so providers that discount cached input can serve more of each request from cache.

**Context isolation.** Act mode no longer inherits the brainstorming, discarded alternatives, dead-end exploration and back-and-forth debate from Plan mode. The previous transcript is not carried into the new task; the only thing that crosses the boundary is the decision itself.

**Cleaner implementation instructions.** Instead of reconstructing requirements from a long conversation, the agent reads one consolidated, ordered plan. That means fewer misreads and fewer "you forgot a constraint from 40 messages ago" loops.

**More room in the context window.** Leaving a long planning transcript behind means the Act task starts with far more headroom for actual work; reading files, running builds, iterating on failures, before compaction starts summarizing the things it should not have to summarize. Planning conversations routinely run to tens of thousands of tokens; a plan does not.

**Cheap to resume.** Task crashed, context got muddled, or you want to split the work across sessions? The plan is still on disk. Start another fresh task and it continues from the next unchecked step, with no planning phase to replay.

**Potentially cheaper turns.** Fewer input tokens and better cache reuse can mean lower bills, but the savings are provider-specific pricing, not a guaranteed discount. On DeepSeek, losing cached-prefix reuse means paying the uncached rate for history that would otherwise be discounted. That pricing gap is where the 30x–50x per-turn figure comes from, and it applies to that failure mode rather than to every workload. Providers with short cache TTLs or aggressive prefix rewriting will see less. Measure it on your own stack.

**One tool, no lock-in.** No agents, no orchestration, no config beyond a two-line rule. It writes exactly one file and adds nothing else to your tool list. The MCP server itself is model-agnostic; cache benefits depend on your provider.

## How It Works

```
┌─────────────────────────────┐
│ 1. Plan mode                │  Agent investigates, debates options,
│    calls save_plan          │  writes the decisions to PLAN.md.
└──────────────┬──────────────┘
               │  PLAN.md on disk
               ▼
┌─────────────────────────────┐
│ 2. Close the task           │  The planning transcript is left behind,
│                             │  not carried into the next task.
└──────────────┬──────────────┘
               │
               ▼
┌─────────────────────────────┐
│ 3. Fresh Act task           │  Reads PLAN.md, executes step by step.
│    small prompt             │  Stable prefix → better cache reuse.
└─────────────────────────────┘
```

Sizes are illustrative: a plan is far smaller than the conversation that produced it.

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

## Limitations

- Currently tested with Cline + DeepSeek. Other MCP clients, models and providers may work since the server is model-agnostic but the caching benefits have not been independently verified.
- The handoff needs a fresh Act task. Simply switching modes in the same conversation defeats the whole point.
- The plan is only as good as the planning session. A vague `PLAN.md` produces a vague implementation.
- It writes one file and nothing else: no agent orchestration, no step execution, no enforced state. The `- [x]` checkboxes are a convention, not tracked progress.

## License

MIT

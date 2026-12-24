# The Hermes Optimization Playbook

<p align="center">
  <img src="./assets/hermes-optimizer-card.png" alt="The Hermes Optimization Playbook" width="820">
</p>

**Run [Hermes Agent](https://github.com/NousResearch/hermes-agent) so it stays cheap, fast, and actually improves the longer you use it.**

The [official docs](https://hermes-agent.nousresearch.com/docs/) list what Hermes can do. This guide shows what to do with it: the settings that matter, what they cost, and the fixes that hold up. Token numbers here were measured on a real install.

> **Verified against Hermes Agent v0.21.4** (tag `v2026.9.21`). Commands, flags, config keys, and docs links are checked against that release. When Hermes moves, the [drift guard](#how-this-guide-stays-accurate) opens an issue.

## Where do we start?

| If you are… | Read |
|---|---|
| New | [01 How it works](./guide/01-how-hermes-works.md) → [02 Install](./guide/02-install.md) → [03 Models](./guide/03-models.md) → [05 Cost & speed](./guide/05-token-budget.md) |
| Daily use | [05 Cost & speed](./guide/05-token-budget.md) → [06 Personality](./guide/06-personality-and-context.md) → [07 Memory](./guide/07-memory.md) → [08 Skills](./guide/08-skills.md) |
| Running it for others or 24/7 | [13 Security](./guide/13-security.md) → [14 Running 24/7](./guide/14-production.md) → [10 Messaging](./guide/10-messaging.md) |
| Something is broken | [15 Troubleshooting](./guide/15-troubleshooting.md) |

## The changes that actually move the needle

1. **Measure first.** `hermes prompt-size` shows the fixed prefix on every call (about 13k tokens by default, mostly tool schemas). → [05](./guide/05-token-budget.md)
2. **Send housekeeping to a cheap model.** Route compression, titles, and memory review through `auxiliary.*`; by default they bill at your main model's price. Leave vision alone if your main model can see. → [05](./guide/05-token-budget.md)
3. **Drop unused toolsets.** Turning off `browser` and `tts` alone saves ~2,300 tokens per call. → [05](./guide/05-token-budget.md)
4. **Keep the cache warm.** Don't switch models mid-session. Use `/btw`, `/bg`, or a subagent for side tasks. → [05](./guide/05-token-budget.md)
5. **Keep always-on files short.** A 32 KB `AGENTS.md` added ~8,600 tokens per call. → [06](./guide/06-personality-and-context.md)
6. **Lock the door.** Use allowlists or DM pairing. Never open a shell-enabled agent to everyone. → [10](./guide/10-messaging.md), [13](./guide/13-security.md)
7. **Run the gateway as a service.** Cron only fires while it is up. → [14](./guide/14-production.md)
8. **Give subagents and cron their own model.** Set `delegation.model` and `cron.model` so research children and scheduled jobs stop using your top model. → [05](./guide/05-token-budget.md)
9. **Local models need 64K context.** Set it on the server. Hermes refuses anything smaller. → [04](./guide/04-local-models.md)
10. **Update on purpose.** `hermes update --check` and `--plan` first. Anything older than v0.21.2 should update for `state.db`. → [02](./guide/02-install.md)

## The rest of the guide

- **Foundations:** [How it works](./guide/01-how-hermes-works.md), [Install](./guide/02-install.md), [Models](./guide/03-models.md), [Local models](./guide/04-local-models.md)
- **Make it cheap and smart:** [Cost & speed](./guide/05-token-budget.md), [Personality & context](./guide/06-personality-and-context.md), [Memory](./guide/07-memory.md), [Skills](./guide/08-skills.md)
- **Make it useful:** [Tools & MCP](./guide/09-tools-mcp-plugins.md), [Messaging](./guide/10-messaging.md), [Automation](./guide/11-automation.md), [Multi-agent](./guide/12-multi-agent.md)
- **Make it solid:** [Security](./guide/13-security.md), [Running 24/7](./guide/14-production.md), [Troubleshooting](./guide/15-troubleshooting.md)
- **Put it together:** [Recipes](./guide/16-recipes.md), [Cheat sheet](./guide/cheatsheet.md)

Also in the repo: drop-in configs (`templates/config/`), example skills (`skills/`), and the checker that keeps this honest (`scripts/drift_guard.py`).

## How this guide stays accurate

Pinned to one Hermes release and checked by CI. Token numbers were measured on a real v0.21.4 install. Fixes come from the official docs or upstream, and each one is linked. A weekly job opens an issue when a newer version lands.

## Credits

Written by **Arkitect AI** ([@taylorsegell](https://x.com/taylorsegell)). Hermes is built by [Nous Research](https://nousresearch.com). Independent community guide. MIT licensed.

Measure first, then cut.
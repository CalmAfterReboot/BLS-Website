# The Elephant-Goldfish Model: design with an elephant, review with a goldfish

**Summary:** The Elephant-Goldfish Model is a design-first, spec-driven way of working with AI coding agents. It is not a new model. It is a process and orchestration layer built on one principle, context asymmetry: the agent that accumulates project memory writes the design, and agents with no memory of that conversation review it.

---

## Credit where it is due

The model is not my method. I use it, and this page explains why. The work belongs to the people below.

- **The idea:** Dave Rensin of Google set out the thinking in his essay *Elephants, Goldfish and the New Golden Age of Software Engineering* (Medium, 27 April 2026).
- **The implementation:** Google open-sourced the plugin that implements the workflow as [`google/elephant-goldfish-model`](https://github.com/google/elephant-goldfish-model), under the Apache 2.0 licence. The repository notes that it is not an officially supported Google product. The announcement, *Introducing the Elephant-Goldfish Model plugin: scaling design-driven AI software development* (Google Open Source Blog, 22 October 2026), is by Brian Suchy, Jim Quinn, Elise Ewing, Oliver Newth and Dave Rensin, on behalf of the team behind the model.
- **Independent evaluation:** Sabry E. Farrag, *The Elephant-Goldfish Model for software design review: what a fresh reviewer can see* (arXiv:2611.32668, 2026).

## The problem it addresses

**Context contamination.** In a long, single AI session the model anchors on its own earlier reasoning. The human and the model build up shared, unspoken assumptions, so the plan reads as complete to both of them even when important details are missing. Asking the same session to review its own plan gives you agreement, not review.

**Design is the new code.** This is Rensin's central point. AI can now produce code faster than anyone can audit it line by line, so the written specification becomes the main engineering artefact. It is where understanding and governance happen, and where mistakes are cheapest to catch.

**Human judgement stays in the loop.** AI drafts and AI attacks the draft. Only the human resolves trade-offs and authorises implementation.

## The three roles

| Role | What it sees | What it does |
|---|---|---|
| **Elephant** (stateful author) | Your project, requirements and earlier decisions | Explores the problem and drafts the specification |
| **Goldfish** (stateless reviewer) | The document and its referenced source material, without the earlier conversation | Finds missing assumptions, unclear requirements and implementation risks |
| **You** (decision authority) | The goals and constraints that matter | Resolve trade-offs, approve the design, decide what to build |

The reason this works is simple: a reviewer who was not in the room cannot fill gaps from memory. If a term is undefined or a dependency is implied rather than stated, the goldfish stumbles on it, and that stumble is the finding.

### Isolation is enforced, not simulated

Goldfish reviews need genuinely fresh sub-agent contexts. If the host coding agent cannot create them, the plugin stops the review rather than running a "fresh reviewer" prompt inside the same contaminated session. That refusal is the most important engineering decision in the implementation: a fake goldfish is worse than none, because it produces confident sign-off.

## The workflow

You can use each step on its own; the sequence is a default, not a rule.

| Step | Command | What happens | Output |
|---|---|---|---|
| **Brainstorm** | `/egm-brainstorm` | The elephant clarifies the idea with you, then parallel goldfish lenses challenge it, including a contrarian (does this need to exist at all?) and a cost and quota lens | `concepts_brief.md` |
| **Draft** | `/egm-draft` | The brief becomes a specification, one section at a time, pausing for your approval after each | `design_draft.md` |
| **Review** | `/egm-review` | Five fresh-context stages: initial zoom-out, a comprehension test on the document alone, critic review, a second zoom-out, and implementation readiness | A report per stage, starting with `zoom_out_report.md` |
| **Resolve** | `egm-resolve` | Work through the findings and agree what changes in the spec | Updated, approved design |
| **Drift check** | `/egm-drift-report` | Compares the approved design documents with the live code, so each divergence is a deliberate choice: fix the code or update the spec | `YYYY-MM-DD_DRIFT_REPORT.md` |

Two supporting skills round it out: **bootstrap** creates or updates documentation for an existing codebase, and **lite** fast-tracks small iterations, spec revisions, refactors and bug fixes. **Review loop** (`/egm-review-loop`) runs a configured group of reviewers against any document, which is how the pattern carries beyond software specs.

The plugin installs into several coding agents, including Claude Code, Codex and Google's Antigravity. A review does not replace code review, tests or human judgement; the project says so itself.

## Where I would use it

The pattern maps directly onto infrastructure design work, which is mostly documents before it is ever code:

- **High- and low-level designs.** An HLD for a tenant migration or a network redesign, reviewed by a goldfish that has only the document and the referenced configuration, will find the assumption I stopped seeing after the third revision.
- **Architecture decision records.** A fresh reviewer checks that the decision and its trade-offs stand up without the meeting that produced them, which is exactly the situation the next engineer will be in.
- **Change and migration runbooks.** The comprehension test is the useful stage here: can someone who was not involved follow the gates in order?
- **Drift.** Comparing documented design with what is actually deployed is the infrastructure version of the drift report, and the same discipline applies: every divergence is a decision, not an accident.

It is not worth the overhead for a one-line fix or an isolated script. The return scales with the cost of being wrong: multi-component changes, stateful migrations, anything with a large blast radius.

## Honest trade-offs

**Comprehension is not correctness.** The independent evaluation puts it plainly: *"A design can be easy to understand and still specify the wrong system."* The comprehension stage deliberately reads the target document alone. A clean spec that quietly breaks an upstream requirement, an SLA, a compliance rule or a timeout, can pass that stage. If the governing requirements matter, they have to be given to a reviewer explicitly.

**More stages are not automatically better.** In the same evaluation, the full five-stage review did not beat a single, well-directed fresh reviewer on recall across the defects in its test set (about 45% against 50%), and it took roughly five times the machine time. The value is in the fresh context and the human triage, not in the number of reviewers.

**Cost and noise.** Spawning several stateless reviewers per stage burns tokens and deliberately produces more critique than you will act on. Without disciplined triage, a team can get stuck in review loops. The human role is not optional.

**It moves effort earlier, it does not remove it.** You still need tests, code review and someone accountable for the decision.

## References

1. Dave Rensin, *Elephants, Goldfish and the New Golden Age of Software Engineering*, Medium, 27 April 2026: https://medium.com/@drensin/elephants-goldfish-and-the-new-golden-age-of-software-engineering-c33641a48874
2. Brian Suchy, Jim Quinn, Elise Ewing, Oliver Newth and Dave Rensin, *Introducing the Elephant-Goldfish Model plugin: scaling design-driven AI software development*, Google Open Source Blog, 22 October 2026: https://opensource.googleblog.com/2026/10/introducing-elephant-goldfish-model-plugin.html
3. Google, Elephant-Goldfish Model repository (Apache 2.0): https://github.com/google/elephant-goldfish-model and project site https://egm.dev
4. Sabry E. Farrag, *The Elephant-Goldfish Model for software design review: what a fresh reviewer can see*, arXiv:2611.32668, 2026: https://arxiv.org/abs/2611.32668

---

*This page summarises published work by the authors above, for readers of this site. Claims about the plugin's behaviour come from its public repository and announcement; the evaluation figures come from the cited paper.*

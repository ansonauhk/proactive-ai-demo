# A proactive AI assistant inside a bank: use cases and value

Chat assistants wait for a question. A proactive assistant watches the systems a person
depends on, notices what needs them, and brings the work to the point where one decision
finishes it. In a bank, the value is catching things earlier and closing loops, while every
consequential step stays with a human.

## What changes compared with a chat assistant

- **It starts on its own.** A schedule (the morning brief), an event (an alert, a meeting in an hour) or a deadline (a cut-off, a review date) starts the work, not a prompt.
- **It looks across systems.** Change records, monitoring, CRM, KYC, trade matching, IAM. Read-only, with the person's own entitlements.
- **It hands over work that's ready.** A draft merge request, an amendment waiting for a checker, an email in the user's drafts.
- **It follows through.** Tasks stay open until done, and it comes back at the right moment.
- **It learns how each person works.** What they care about, what to leave out, when to stay quiet.

## The products this is modelled on (checked 17 Dec 2026)

- **OpenAI dots** ([OpenAI](https://openai.com/index/introducing-dots/), [Search Engine Journal](https://www.searchenginejournal.com/openai-dots-read-only-proactive-research/591565/)): always-on agents with their own cloud computer. Background "proactive research" is read-only on connected apps and can't send messages or change content. Custom rules can allow, require approval for, or block actions, and an auto-review step checks risky actions. Reachable in ChatGPT, Slack and Teams. Available on Business plans and on by default in Enterprise workspaces since a 14 Dec 2026 update.
- **Meta Muse** ([Built In](https://builtin.com/articles/meta-muse)): consumer-first personal agent in its own app, WhatsApp and the web. Anticipates needs from habits and asks for approval on some actions. Meta announced an enterprise platform; eligibility and controls weren't described in what we could read. Meta's own announcement page failed to load for us.
- **Claude Duet** ([9to5Mac](https://9to5mac.com/2026/10/21/anthropic-takes-on-chatgpt-dots-and-meta-muse-with-claude-duet/)): morning brief, check-ins through the day, a Tasks tab, work on its own cloud computer, and it asks before it sends a message, makes a payment, signs a document or deletes anything. Launched Oct 2026 as a research preview for individuals.

We found no published bank deployment of any of the three. The bank scenarios are our own design.

## Use cases ranked by value for a bank

| Who | What starts it | What the assistant prepares | What stays human |
| --- | --- | --- | --- |
| Engineering and IT | Canary errors below the paging threshold, a vulnerable dependency, a change missing evidence | Likely cause with evidence, rollback request, draft fix, incident timeline, review draft | Approving production actions (four-eyes), merging code |
| Front office | A client meeting in an hour; notes saved afterwards | Brief, talking points, follow-up drafts, suitability pre-check | Advice, anything sent to a client |
| Operations | Unmatched trades before a cut-off; unusual instructions | Breaks grouped by cause, amendments as maker, fraud signals | Checking amendments, any change to payment details |
| Managers and control | Recertification opens; a mover or leaver | Pre-reviewed entitlements, removal requests, evidence pack | The attestation itself |
| Risk and compliance | A new regulatory circular | Mapping to policies and controls, gap list, review meetings | Interpretation and sign-off |
| Everyone | Start of the day | A short brief across mail, calendar and tickets | What to work on |

The best starting point is engineering and IT: the data is internal, the users are tolerant
of early tools, and the value (earlier detection, less context-gathering) shows up quickly.

## The value, in plain terms

- **Earlier detection:** problems surface below the paging threshold and before a cut-off, not after.
- **Less hunting across systems:** the context is gathered before the person opens the item.
- **Fewer missed deadlines:** KYC refreshes, recertifications, change evidence and cut-offs are tracked to done.
- **Better control evidence:** every read, suggestion and human decision lands in an audit trail by default.
- **Attention on decisions:** a manager sees the 2 risky entitlements out of 38, not all 38.

## Guardrails a bank would need

1. Background scanning is read-only, with the user's own entitlements and information barriers.
2. Actions go through existing workflows (deployment pipeline, IAM, matching), never around them.
3. Four-eyes and maker-checker stay intact: the assistant can be the maker, never the checker.
4. Nothing goes to clients or outside the bank from the assistant; people send external messages.
5. Hard blocks on payment details, settlement instructions, attestations and sign-offs.
6. Classification and DLP apply to everything it drafts.
7. A complete, tamper-evident audit trail; agent messages kept under the usual communications records rules.
8. A notification budget, so it only raises what changes what someone does next.
9. Model risk management, data residency and a kill switch, like any other model in production.

## A sensible rollout

1. **Read-only briefs:** morning briefs and alerts for engineering teams.
2. **Drafts:** merge requests, incident timelines, emails and amendments, all waiting for a human.
3. **Approved actions:** rollbacks and access removals through existing workflows, with two humans approving.

## Open questions to test with a pilot

- How many proactive messages per person per day before people start ignoring them.
- Whether entitlement-aware retrieval can be enforced across every source system.
- How records-retention and communications surveillance treat agent-written messages.
- Whether model hosting meets data-residency rules for each region.

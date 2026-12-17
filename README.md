# Proactive AI in the bank: Teams-style demo

A static, click-through demo of a proactive AI assistant ("Beacon") working inside a
Microsoft Teams-style chat client at a fictional bank ("Kestrel Bank"). It shows what
changes when an assistant starts work on its own (a schedule, an event, a deadline)
instead of waiting for a prompt, and which guardrails a bank would need.

Everything is fictional: the bank, people, systems, IDs and numbers. There is no
backend, no AI model call and no real data. It is a generic mock and is not affiliated
with Microsoft, OpenAI, Meta or Anthropic.

## What's in it

| Scenario | Persona | What it shows |
| --- | --- | --- |
| Technology | Application owner | Morning brief, a draft dependency upgrade, an early warning on a failing canary, a four-eyes rollback, a draft post-incident review |
| Front office | Relationship manager | Meeting brief, follow-ups drafted from notes, a blocked attempt to send an internal memo to a client |
| Operations | Settlements team lead | Cut-off watch, a look-alike domain trying to change settlement instructions, maker-checker amendments |
| Control | Engineering manager | Pre-reviewed access recertification, a mover and a leaver with production access, the attestation left to the manager |

Each step has:
- **Cards** in the chat, with the action the assistant proposes. The blue button moves the story on; the others show what would happen.
- **Agent trace** (right panel): what started the step, what it read, what it decided, the guardrails applied, the human decision, and an audit trail.
- **Tasks** tab: what the assistant is tracking to done.
- **Why proactive?** tab: the use-case and value write-up (also in [docs/use-cases.md](docs/use-cases.md)).

Presenting: pick a scenario, then use **Next** (or the → key), **Back** (←), **Restart**.
Deep links: `#tech`, `#front-office`, `#operations`, `#control`, `#why`.

## Files

```
index.html      page structure and the "Why proactive?" write-up
styles.css      Teams-style layout, light and dark (follows the OS setting)
app.js          the player: renders steps, cards, trace, tasks, activity
scenarios.js    all scenario content; edit this to change the story
docs/use-cases.md
tests/smoke.mjs Playwright smoke test that plays every scenario
.gitlab-ci.yml   GitLab Pages job
```

No build step and no dependencies. Open `index.html` through any static server, for
example `npx http-server .` and then http://localhost:8080.

## Deploy to GitLab Pages

The repository includes `.gitlab-ci.yml` with a `pages` job. It copies the four site files
into `public/`, and GitLab Pages serves that folder.

1. Push (or mirror) this repository to your GitLab instance.
2. The `pages` job runs on every push to the default branch. You can also run it from
   **Build > Pipelines > Run pipeline**.
3. Find the site address under **Deploy > Pages**. Pages must be enabled on the instance.
4. To limit who can open it, set **Settings > General > Visibility > Pages** to
   "Only project members" (needs Pages access control enabled on the instance).

If your runners can't pull `alpine` from Docker Hub, change `image` in `.gitlab-ci.yml`
to an internally approved image; any image with a shell works.

The same files also work on GitHub Pages ("Deploy from a branch", root folder) or any
static host, since there is no build step.

## Testing

```
npx http-server . -p 8123 &
node tests/smoke.mjs http://localhost:8123/ ./screenshots   # needs Playwright + Chromium
```

## Browser support

Uses CSS `light-dark()` and `color-mix()`: current Edge, Chrome, Safari and Firefox.

## Changing the story

All text lives in `scenarios.js`. A step looks like:

```js
{
  time: "10:12",
  notify: "Shown as a toast and in Activity",
  messages: [
    { from: "bot", card: { tone: "risk", label: "Early warning", title: "...", facts: [["k","v"]],
      items: [{ t: "...", d: "...", tag: "..." }], body: "...", foot: "...",
      actions: [{ label: "Request rollback", primary: true, done: "You approved" },
                { label: "Not now", toast: "Snoozed" }] } },
    { from: "system", text: "..." },
    { from: "person", name: "...", role: "...", initials: "MS", text: "..." },
    { from: "user", text: "..." }
  ],
  trace: { trigger, read: [], decided, guardrails: [], human, audit },
  tasks: [{ t: "...", s: "open|waiting|done", n: "..." }]   // optional, replaces the list
}
```

{
  const S = window.SCENARIOS;
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
  const ICON_BOT = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 4v3M12 17v3M4 12h3M17 12h3"/></svg>';
  const ICON_SHIELD = '<svg viewBox="0 0 24 24"><path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z"/></svg>';
  const ICON_CHECK = '<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>';

  const st = { s: 0, step: 0, busy: false, finished: false, activity: [], unread: 0, view: "chat", tab: "chat", log: [] };
  let runId = 0;
  // Sandboxed frames can refuse history changes; the demo works without them.
  const setHash = h => { try { history.replaceState(null, "", h); } catch { /* ignore */ } };

  const app = $("app"), feed = $("feed");

  // ---------- rendering helpers ----------
  const avatar = (who, sc) => {
    if (who.from === "bot") return `<span class="avatar bot" aria-hidden="true">${ICON_BOT}</span>`;
    if (who.from === "user") return `<span class="avatar" aria-hidden="true">${esc(sc.user.initials)}</span>`;
    return `<span class="avatar" aria-hidden="true">${esc(who.initials || "?")}</span>`;
  };

  function cardHTML(c, key) {
    const facts = c.facts ? `<dl class="facts">${c.facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>` : "";
    const items = c.items ? `<ul class="items">${c.items.map(i => `<li><b>${esc(i.t)}</b>${i.tag ? `<em>${esc(i.tag)}</em>` : ""}<span>${esc(i.d)}</span></li>`).join("")}</ul>` : "";
    const body = c.body ? `<p>${esc(c.body)}</p>` : "";
    const quote = c.quote ? `<div class="quote">${esc(c.quote)}</div>` : "";
    const foot = c.foot ? `<div class="foot">${ICON_SHIELD}<span>${esc(c.foot)}</span></div>` : "";
    const acts = c.actions ? `<div class="acts" data-key="${key}">${c.actions.map((a, i) => `<button type="button" data-act="${i}" class="${a.primary ? "primary" : ""}">${esc(a.label)}</button>`).join("")}</div>` : "";
    return `<div class="card t-${c.tone || "info"}"><div class="hd"><span class="label">${esc(c.label || "Beacon")}</span><h3>${esc(c.title)}</h3></div><div class="bd">${items}${facts}${body}${quote}${foot}</div>${acts}</div>`;
  }

  function msgHTML(m, sc, time, key) {
    if (m.from === "system") return `<div class="sys">${esc(m.text)}</div>`;
    const name = m.from === "bot" ? "Beacon" : m.from === "user" ? sc.user.name : m.name;
    const role = m.role ? ` · ${esc(m.role)}` : "";
    const inner = m.card ? cardHTML(m.card, key) : `<div class="bubble">${esc(m.text)}</div>`;
    return `<div class="msg ${m.from}">${avatar(m, sc)}<div class="body"><div class="meta"><b>${esc(name)}</b>${time}${role}</div>${inner}</div></div>`;
  }

  const sc = () => S[st.s];

  function appendHTML(html) {
    const t = document.createElement("template");
    t.innerHTML = html.trim();
    const el = t.content.firstElementChild;
    feed.appendChild(el);
    feed.scrollTop = feed.scrollHeight;
    return el;
  }

  function resolveActs(el, label, time) {
    if (!el) return;
    el.className = "acts done";
    el.innerHTML = `${ICON_CHECK}<span>${esc(label)} · ${esc(sc().user.name)} · ${esc(time)}</span>`;
  }

  // ---------- panes ----------
  function renderList() {
    const l = $("list");
    if (st.view === "activity") {
      l.innerHTML = `<h2>Activity</h2>` + (st.activity.length
        ? st.activity.slice().reverse().map(a => `<button class="item" data-goto="chat"><span class="avatar bot" aria-hidden="true">${ICON_BOT}</span><span class="t"><strong>${esc(a.text)}</strong><small>Beacon · ${esc(sc().title)}</small></span><time>${esc(a.time)}</time></button>`).join("")
        : `<p class="empty">No notifications yet.</p>`);
      return;
    }
    const s = sc();
    const last = st.activity.length ? st.activity[st.activity.length - 1] : null;
    l.innerHTML = `<h2>Chat</h2><p class="sec">Pinned</p>
      <button class="item on" data-goto="chat"><span class="avatar bot" aria-hidden="true">${ICON_BOT}</span><span class="t"><strong>Beacon</strong><small>${esc(last ? last.text : "Proactive assistant")}</small></span><time>${esc(last ? last.time : "")}</time></button>
      <p class="sec">Recent</p>` +
      s.chats.map(c => `<button class="item" data-other="${esc(c.name)}"><span class="avatar" aria-hidden="true">${esc(c.initials)}</span><span class="t"><strong>${esc(c.name)}</strong><small>${esc(c.sub)}</small></span></button>`).join("");
  }

  function renderTrace() {
    const s = sc(), step = s.steps[st.step], t = step.trace;
    $("trace").innerHTML = `<h2>Agent trace</h2><p class="sub">Step ${st.step + 1} at ${esc(step.time)}: what Beacon did and why</p>
      <section><h3>What started it</h3><p>${esc(t.trigger)}</p></section>
      <section><h3>What it read</h3><ul>${t.read.map(r => `<li>${esc(r)}</li>`).join("")}</ul></section>
      <section><h3>What it decided</h3><p>${esc(t.decided)}</p></section>
      <section><h3>Guardrails applied</h3>${t.guardrails.map(g => `<span class="pill">${esc(g)}</span>`).join("")}</section>
      <section class="human"><h3>Human decision</h3><p>${esc(t.human)}</p></section>
      <section class="log"><h3>Audit trail</h3><ul>${st.log.map(e => `<li><code>${esc(e.time)} ${esc(e.id)}</code> ${esc(e.text)}</li>`).join("")}</ul></section>`;
  }

  function renderTasks() {
    let tasks = [];
    const steps = sc().steps;
    for (let i = 0; i <= st.step; i++) if (steps[i].tasks) tasks = steps[i].tasks;
    const label = { open: "Open", waiting: "Waiting", done: "Done" };
    const tone = { open: "info", waiting: "warn", done: "ok" };
    $("tasksPane").innerHTML = `<h2>Tasks Beacon is tracking for ${esc(sc().user.name)}</h2>` +
      (tasks.length ? tasks.map(t => `<div class="task ${t.s} t-${tone[t.s]}"><span class="st">${label[t.s]}</span><div><strong>${esc(t.t)}</strong><small>${esc(t.n)}</small></div></div>`).join("") : `<p class="empty">No tasks yet.</p>`);
    const open = tasks.filter(t => t.s !== "done").length;
    $("taskCount").textContent = open ? String(open) : "";
  }

  function renderChips() {
    const t = sc().steps[st.step].trace;
    const chips = [
      ["What did you look at?", "I read: " + t.read.join(", ") + ". All read-only, with your access rights."],
      ["Why are you telling me this?", t.decided],
      ["What needs me?", t.human]
    ];
    $("chips").innerHTML = chips.map(([q], i) => `<button type="button" data-chip="${i}">${esc(q)}</button>`).join("");
    $("chips").onclick = e => {
      const b = e.target.closest("[data-chip]");
      if (!b || st.busy) return;
      const [q, a] = chips[+b.dataset.chip];
      say(q, a);
    };
  }

  function renderPresenter() {
    const s = sc();
    $("stepInfo").textContent = `Step ${st.step + 1} of ${s.steps.length}`;
    $("prevBtn").disabled = st.step === 0 || st.busy;
    $("nextBtn").textContent = st.finished ? (st.s < S.length - 1 ? "Next scenario ›" : "Back to start ›") : "Next ›";
    $("nextBtn").disabled = st.busy;
    $("scenarioSel").value = String(st.s);
  }

  function refresh() {
    renderList(); renderTrace(); renderTasks(); renderChips(); renderPresenter();
    const b = $("activityBadge");
    b.hidden = !st.unread; b.textContent = st.unread;
  }

  function toast(title, text) {
    const el = document.createElement("div");
    el.className = "toast";
    el.innerHTML = `<span class="avatar bot" aria-hidden="true">${ICON_BOT}</span><div><strong>${esc(title)}</strong><small>${esc(text)}</small></div>`;
    $("toasts").appendChild(el);
    setTimeout(() => el.remove(), 4200);
  }

  async function say(q, a) {
    const s = sc(), time = s.steps[st.step].time;
    appendHTML(msgHTML({ from: "user", text: q }, s, time));
    const ty = appendHTML(`<div class="msg bot"><span class="avatar bot" aria-hidden="true">${ICON_BOT}</span><div class="body"><div class="bubble typing"><i></i><i></i><i></i></div></div></div>`);
    await wait(600);
    ty.remove();
    appendHTML(msgHTML({ from: "bot", text: a }, s, time));
  }

  // ---------- steps ----------
  function logStep(i) {
    const step = sc().steps[i];
    st.log.push({ time: step.time, id: step.trace.audit, text: step.trace.trigger });
    if (step.notify) {
      st.activity.push({ time: step.time, text: step.notify });
    }
  }

  async function showStep(i, animate) {
    const s = sc(), step = s.steps[i];
    const my = runId;
    st.step = i;
    logStep(i);
    if (animate) {
      st.busy = true; renderPresenter();
      if (step.notify) {
        toast("Beacon", step.notify);
        if (st.view !== "activity") st.unread++;
      }
      for (const m of step.messages) {
        if (m.from === "bot") {
          const ty = appendHTML(`<div class="msg bot"><span class="avatar bot" aria-hidden="true">${ICON_BOT}</span><div class="body"><div class="bubble typing"><i></i><i></i><i></i></div></div></div>`);
          await wait(700);
          if (my !== runId) return;
          ty.remove();
        } else await wait(350);
        if (my !== runId) return;
        appendHTML(msgHTML(m, s, ` ${step.time}`, `${i}`));
      }
      st.busy = false;
    } else {
      for (const m of step.messages) appendHTML(msgHTML(m, s, ` ${step.time}`, `${i}`));
    }
    refresh();
  }

  function pendingActs() {
    const all = feed.querySelectorAll(".acts:not(.done)");
    return all.length ? all[all.length - 1] : null;
  }

  async function advanceFrom(actsEl, action) {
    const s = sc();
    const nextStep = s.steps[st.step + 1];
    resolveActs(actsEl, action.done || action.label, nextStep ? nextStep.time : s.steps[st.step].time);
    if (nextStep) {
      await showStep(st.step + 1, true);
    } else {
      st.finished = true;
      appendHTML(`<div class="sys">Scenario complete. Choose another one with Scenarios, or press Next for the next one.</div>`);
      refresh();
    }
  }

  function findAction(actsEl, idx) {
    const s = sc();
    const stepIdx = +actsEl.dataset.key;
    for (const m of s.steps[stepIdx].messages) if (m.card && m.card.actions) return m.card.actions[idx];
    return null;
  }

  feed.addEventListener("click", e => {
    const b = e.target.closest("[data-act]");
    if (!b || st.busy) return;
    const acts = b.closest(".acts");
    const a = findAction(acts, +b.dataset.act);
    if (!a) return;
    if (a.primary) advanceFrom(acts, a);
    else if (a.toast) toast("Beacon", a.toast);
  });

  function next() {
    if (st.busy) return;
    if (st.finished) { load(st.s < S.length - 1 ? st.s + 1 : 0); return; }
    const acts = pendingActs();
    if (acts) {
      const idx = [...acts.querySelectorAll("[data-act]")].findIndex(b => b.classList.contains("primary"));
      const a = findAction(acts, idx);
      if (a) { advanceFrom(acts, a); return; }
    }
    if (st.step < sc().steps.length - 1) showStep(st.step + 1, true);
  }

  // Render a scenario with steps 0..upTo-1 already played, then play step upTo.
  function load(sIdx, upTo = 0, animate = true) {
    runId++;
    st.s = sIdx; st.step = 0; st.busy = false; st.finished = false;
    st.activity = []; st.log = []; st.unread = 0;
    const s = sc();
    $("meAvatar").textContent = s.user.initials;
    feed.innerHTML = `<div class="daysep">Today · signed in as ${esc(s.user.name)}, ${esc(s.user.role)}</div>`;
    for (let i = 0; i < upTo; i++) {
      showStep(i, false);
      const next = s.steps[i + 1];
      feed.querySelectorAll(".acts:not(.done)").forEach(el => {
        const idx = [...el.querySelectorAll("[data-act]")].findIndex(b => b.classList.contains("primary"));
        const a = findAction(el, idx);
        resolveActs(el, a ? (a.done || a.label) : "Done", next ? next.time : s.steps[i].time);
      });
    }
    if (location.hash.slice(1) !== s.id && location.hash !== "#why") setHash("#" + s.id);
    setTab("chat");
    refresh();
    if (animate) setTimeout(() => showStep(upTo, true), reduce ? 0 : 300);
    else showStep(upTo, false);
  }

  function prev() {
    if (st.busy || st.step === 0) return;
    load(st.s, st.step - 1, false);
  }

  // ---------- chrome ----------
  function setTab(tab) {
    st.tab = tab;
    document.querySelectorAll(".tabs [data-tab]").forEach(b => { b.classList.toggle("on", b.dataset.tab === tab); b.setAttribute("aria-selected", b.dataset.tab === tab); });
    $("chatPane").hidden = tab !== "chat";
    $("tasksPane").hidden = tab !== "tasks";
    $("whyPane").hidden = tab !== "why";
  }

  function setView(v) {
    st.view = v;
    document.querySelectorAll(".rail [data-view]").forEach(b => b.classList.toggle("on", b.dataset.view === v));
    if (v === "activity") st.unread = 0;
    refresh();
  }

  document.querySelector(".tabs").addEventListener("click", e => {
    const b = e.target.closest("[data-tab]");
    if (!b) return;
    setTab(b.dataset.tab);
    if (b.dataset.tab === "why") setHash("#why");
    else if (location.hash === "#why") setHash("#" + sc().id);
  });

  document.querySelector(".rail").addEventListener("click", e => {
    const b = e.target.closest("[data-view]");
    if (!b) return;
    const v = b.dataset.view;
    if (v === "activity" || v === "chat") setView(v);
    else if (v === "beacon") { setView("chat"); setTab("chat"); }
    else toast("Demo", "Only Activity, Chat and Beacon are part of this demo.");
  });

  $("list").addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.goto) { setView("chat"); setTab("chat"); }
    else if (b.dataset.other) toast("Demo", `The chat with ${b.dataset.other} isn't part of this demo.`);
  });

  $("traceBtn").addEventListener("click", () => {
    const on = app.classList.toggle("notrace");
    $("traceBtn").setAttribute("aria-pressed", String(!on));
  });
  if (innerWidth <= 1200) { app.classList.add("notrace"); $("traceBtn").setAttribute("aria-pressed", "false"); }

  $("compose").addEventListener("submit", e => {
    e.preventDefault();
    const v = $("msg").value.trim();
    if (!v || st.busy) return;
    $("msg").value = "";
    setTab("chat");
    say(v, "This is a scripted demo, so I can't answer free text. Use the buttons on the cards, the suggestions above the message box, or Next at the bottom.");
  });

  $("scenarioSel").innerHTML = S.map((s, i) => `<option value="${i}">${esc(s.tab)}: ${esc(s.title)}</option>`).join("");
  $("scenarioSel").addEventListener("change", e => load(+e.target.value));
  $("nextBtn").addEventListener("click", next);
  $("prevBtn").addEventListener("click", prev);
  $("resetBtn").addEventListener("click", () => load(st.s));

  const intro = $("intro");
  $("picks").innerHTML = S.map((s, i) => `<button type="button" data-pick="${i}"><b>${esc(s.tab)}</b><strong>${esc(s.title)}</strong><span>${esc(s.blurb)}</span></button>`).join("");
  $("picks").addEventListener("click", e => {
    const b = e.target.closest("[data-pick]");
    if (!b) return;
    intro.hidden = true;
    load(+b.dataset.pick);
  });
  $("introBtn").addEventListener("click", () => { intro.hidden = false; intro.querySelector("[data-pick]").focus(); });
  $("whyLink").addEventListener("click", () => { intro.hidden = true; load(0, 0, false); setTab("why"); setHash("#why"); });
  intro.addEventListener("click", e => { if (e.target === intro) intro.hidden = true; });

  document.addEventListener("keydown", e => {
    if (e.target.closest("input,select,textarea")) return;
    if (e.key === "Escape" && !intro.hidden) { intro.hidden = true; if (!feed.querySelector(".msg")) load(st.s); return; }
    if (!intro.hidden) return;
    if (e.key === "ArrowRight") { e.preventDefault(); next(); }
    if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
  });

  function fromHash() {
    const h = location.hash.slice(1);
    if (h === "why") { intro.hidden = true; if (!feed.querySelector(".msg")) load(0, 0, false); setTab("why"); return true; }
    const i = S.findIndex(s => s.id === h);
    if (i >= 0) { intro.hidden = true; if (i !== st.s || !feed.querySelector(".msg")) load(i); return true; }
    return false;
  }
  addEventListener("hashchange", fromHash);

  // Boot: a deep link opens a scenario directly; otherwise show the picker
  // over a quiet first scenario.
  if (!fromHash()) {
    load(0, 0, false);
    setHash(location.pathname + location.search);
  }
}

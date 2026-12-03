// The online lobby and the chat drawer, ready to drop into any game.
// Styling comes from lobby.css and a few colour variables the game sets (see that file).
//
//   const lobby = mountLobby(el, session, { options, onLeave });
//   lobby.update()           call this from the session's `room` handler
//
// options: the game's own lobby settings, described rather than drawn, e.g.
//   [{ key: "expansions", label: "Expansions", choices: [{ value: [], label: "Base game" },
//                                                         { value: ["river"], label: "With the river" }] }]
// The host gets a dropdown for each; everyone else sees the chosen label.
//
//   const chat = mountChat(document.body, session);  chat.update()  (a button + slide-up drawer)

import { t } from "./strings.js";
import { inviteLink } from "./online.js";
import { qrSVG } from "./qr.js";
import { controlLabel } from "./clock.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function mountLobby(el, s, { options = [], onLeave = () => {} } = {}) {
  el.classList.add("kit-lobby");
  let nameDraft = null;

  function render() {
    // Keep typing in the name box undisturbed when the room updates.
    const typing = document.activeElement?.dataset?.act === "rename" && el.contains(document.activeElement);
    const caret = typing ? document.activeElement.selectionStart : 0;
    draw();
    if (typing) { const i = el.querySelector('[data-act="rename"]'); if (i) { i.focus(); i.setSelectionRange(caret, caret); } }
  }

  function draw() {
    const r = s.room;
    if (!r) { el.innerHTML = `<p class="kit-muted">${esc(t("net.reconnecting"))}</p>`; return; }
    const me = s.mySeat, host = s.isHost, link = s.invite ?? inviteLink(r.code), g = r.game;
    const playing = r.settings.couch ? r.seats.filter((x) => !x.host) : r.seats;
    const canStart = playing.length >= g.minPlayers;
    const clockChoices = [{ value: null, label: t("lobby.noClock") },
      ...(g.timeControls ?? []).map((tc) => ({ value: { base: tc.base, inc: tc.inc }, label: controlLabel(tc) }))];
    const levelSel = (seat) => `<select data-act="level" data-seat="${seat.id}">${g.aiLevels.map((l) => `<option value="${l}" ${l === seat.level ? "selected" : ""}>${esc(t("level." + l))}</option>`).join("")}</select>`;

    el.innerHTML = `
      <div class="kit-lobby-head">
        <div>
          <div class="kit-label">${esc(t("lobby.code"))}</div>
          <div class="kit-code">${esc(r.code)}</div>
          <div class="kit-row">
            <button data-act="copy">${esc(t("lobby.copy"))}</button>
            ${navigator.share ? `<button data-act="share">${esc(t("lobby.share"))}</button>` : ""}
          </div>
        </div>
        <figure class="kit-qr" title="${esc(link)}">${qrSVG(link, { size: r.settings.couch ? 220 : 128 })}<figcaption>${esc(t("lobby.scan"))}</figcaption></figure>
      </div>

      <h3>${esc(t("lobby.players", { n: playing.length, max: g.maxSeats - (r.settings.couch ? 1 : 0) }))}</h3>
      <ul class="kit-seats">
        ${r.seats.map((seat) => `
          <li class="${seat.online ? "" : "away"} ${r.settings.couch && seat.host ? "board" : ""}">
            <span class="kit-dot ${playing.includes(seat) ? "p" + playing.indexOf(seat) : "none"}"></span>
            <span class="kit-name">${esc(seat.name)}</span>
            <span class="kit-tags">
              ${seat.id === s.me ? `<em>${esc(t("lobby.you"))}</em>` : ""}
              ${seat.host ? `<em>${esc(t("lobby.host"))}</em>` : ""}
              ${seat.type === "ai" ? (host && !r.started ? levelSel(seat) : `<em>${esc(t("lobby.computer"))} · ${esc(t("level." + seat.level))}</em>`) : ""}
              ${seat.type === "human" && !seat.online ? `<em class="kit-warn">${esc(t("lobby.offline"))}</em>` : ""}
              ${seat.type === "human" && !seat.host && seat.ready && !r.started ? `<em class="kit-ok">✓ ${esc(t("lobby.ready"))}</em>` : ""}
            </span>
            ${g.teams && !r.started ? (host
              ? `<select data-act="team" data-seat="${seat.id}">${[0, 1].map((n) => `<option value="${n}" ${seat.team === n ? "selected" : ""}>${esc(t("lobby.team", { n: n + 1 }))}</option>`).join("")}</select>`
              : `<em>${esc(t("lobby.team", { n: (seat.team ?? 0) + 1 }))}</em>`) : ""}
            ${host && !r.started && !seat.host ? `<button class="kit-x" data-act="remove" data-seat="${seat.id}" title="${esc(t("lobby.remove"))}">✕</button>` : ""}
            ${host && r.started && !r.over && seat.type === "human" && !seat.host && g.aiLevels.length ? `<button data-act="takeover" data-seat="${seat.id}">${esc(t("lobby.takeover"))}</button>` : ""}
          </li>`).join("")}
      </ul>

      ${!r.started && host && g.aiLevels.length && r.seats.length < g.maxSeats ? `
        <div class="kit-row"><button data-act="addAI">${esc(t("lobby.addComputer"))}</button>
          <select data-act="newLevel">${g.aiLevels.map((l) => `<option value="${l}" ${l === "normal" ? "selected" : ""}>${esc(t("level." + l))}</option>`).join("")}</select></div>` : ""}

      ${!r.started && me ? `
        <label class="kit-field">${esc(t("lobby.rename"))}
          <input data-act="rename" maxlength="18" value="${esc(nameDraft ?? me.name)}"></label>` : ""}

      ${!r.started ? `
        <h3>${esc(t("lobby.settings"))}</h3>
        <div class="kit-settings">
          ${g.modes?.length > 1 ? setting(t("lobby.mode"), "mode", g.modes.map((m) => ({ value: m, label: t("mode." + m) })), r.settings.mode, host) : ""}
          ${options.map((o) => setting(o.label, o.key, o.choices, r.settings[o.key], host)).join("")}
          ${clockChoices.length > 1 ? setting(t("lobby.clock"), "clock", clockChoices, r.settings.clock ?? null, host) : ""}
          ${g.turnTimes.length && !r.settings.clock ? setting(t("lobby.turnTime"), "turnTime",
            [{ value: null, label: t("lobby.noTimer") }, ...g.turnTimes.map((sec) => ({ value: sec, label: t("lobby.minutes", { n: sec / 60 }) }))],
            r.settings.turnTime, host) : ""}
          ${host ? `<label class="kit-check"><input type="checkbox" data-act="couch" ${r.settings.couch ? "checked" : ""}> ${esc(t("lobby.couch"))}</label>` : ""}
          ${g.joinLate ? `<p class="kit-muted">${esc(t("lobby.joinLate"))}</p>` : ""}
        </div>` : ""}

      <div class="kit-row kit-actions">
        ${!r.started && host ? `<button class="kit-primary" data-act="start" ${canStart ? "" : "disabled"}>${esc(t("lobby.start"))}</button>
           ${canStart ? "" : `<span class="kit-muted">${esc(t("lobby.needMore", { n: g.minPlayers }))}</span>`}` : ""}
        ${!r.started && !host && me ? `<button class="${me.ready ? "" : "kit-primary"}" data-act="ready">${esc(me.ready ? t("lobby.notReady") : t("lobby.imReady"))}</button>
           <span class="kit-muted">${esc(t("lobby.waitHost"))}</span>` : ""}
        ${me?.tookOver ? `<button class="kit-primary" data-act="reclaim">${esc(t("lobby.reclaim"))}</button>` : ""}
        ${!me ? `<span class="kit-muted">${esc(t("lobby.watching"))}</span>` : ""}
        <button class="kit-quiet" data-act="leave">${esc(t("lobby.leave"))}</button>
      </div>`;

    function setting(label, key, choices, current, editable) {
      const i = Math.max(0, choices.findIndex((c) => same(c.value, current)));
      if (!editable) return `<div class="kit-field">${esc(label)} <b>${esc(choices[i]?.label)}</b></div>`;
      return `<label class="kit-field">${esc(label)}
        <select data-act="setting" data-key="${esc(key)}">${choices.map((c, j) => `<option value="${j}" ${j === i ? "selected" : ""}>${esc(c.label)}</option>`).join("")}</select></label>`;
    }
    el._choices = Object.fromEntries([...options.map((o) => [o.key, o.choices]),
      ["turnTime", [{ value: null }, ...g.turnTimes.map((v) => ({ value: v }))]], ["clock", clockChoices],
      ["mode", (g.modes ?? []).map((m) => ({ value: m }))]]);
  }

  el.addEventListener("click", async (e) => {
    const b = e.target.closest("button[data-act]"); if (!b) return;
    const seat = b.dataset.seat, act = b.dataset.act;
    if (act === "copy") { try { await navigator.clipboard.writeText(s.invite ?? inviteLink(s.code)); b.textContent = t("lobby.copied"); } catch {} }
    if (act === "share") navigator.share?.({ title: s.room?.game.name, url: s.invite ?? inviteLink(s.code) }).catch(() => {});
    if (act === "addAI") s.host.addAI(el.querySelector('[data-act="newLevel"]')?.value);
    if (act === "remove") s.host.remove(seat);
    if (act === "takeover") s.host.takeover(seat);
    if (act === "start") s.host.start();
    if (act === "ready") s.setReady(!s.mySeat?.ready);
    if (act === "reclaim") s.reclaim();
    if (act === "leave") { s.leave(); onLeave(); }
  });
  el.addEventListener("change", (e) => {
    const x = e.target, act = x.dataset.act;
    if (act === "level") s.host.setLevel(x.dataset.seat, x.value);
    if (act === "team") s.host.setTeam(x.dataset.seat, Number(x.value));
    if (act === "setting") s.host.settings({ [x.dataset.key]: el._choices[x.dataset.key][Number(x.value)].value });
    if (act === "couch") s.host.settings({ couch: x.checked });
    if (act === "rename") { s.rename(x.value); nameDraft = null; }
  });
  el.addEventListener("input", (e) => { if (e.target.dataset.act === "rename") nameDraft = e.target.value; });

  render();
  return { update: render };
}

export function mountChat(container, s) {
  const wrap = document.createElement("div");
  wrap.className = "kit-chat";
  wrap.innerHTML = `
    <button class="kit-chat-btn" aria-label="${esc(t("chat.title"))}">💬<span class="kit-badge" hidden></span></button>
    <section class="kit-chat-panel" hidden>
      <header>${esc(t("chat.title"))}<button class="kit-x" data-close>✕</button></header>
      <ol></ol>
      <form><input maxlength="200" placeholder="${esc(t("chat.placeholder"))}"><button>${esc(t("chat.send"))}</button></form>
    </section>
    <div class="kit-toast" hidden></div>`;
  container.appendChild(wrap);
  const panel = wrap.querySelector(".kit-chat-panel"), list = wrap.querySelector("ol"), badge = wrap.querySelector(".kit-badge");
  const form = wrap.querySelector("form"), input = form.querySelector("input"), toast = wrap.querySelector(".kit-toast");
  let unread = 0, toastTimer = null;

  const open = (on) => { panel.hidden = !on; if (on) { unread = 0; draw(); input.focus(); } };
  wrap.querySelector(".kit-chat-btn").onclick = () => open(panel.hidden);
  wrap.querySelector("[data-close]").onclick = () => open(false);
  form.onsubmit = (e) => { e.preventDefault(); const v = input.value.trim(); if (v) s.chatSay(v); input.value = ""; };

  function draw() {
    list.innerHTML = s.chat.length
      ? s.chat.map((l) => `<li class="${l.from === s.me ? "mine" : ""}"><b>${esc(l.name)}</b> ${esc(l.text)}</li>`).join("")
      : `<li class="kit-muted">${esc(t("chat.empty"))}</li>`;
    list.scrollTop = list.scrollHeight;
    badge.hidden = !unread; badge.textContent = unread;
    form.hidden = s.watching;
  }
  function update(line) {
    if (line && line.from !== s.me && panel.hidden) {
      unread++;
      toast.textContent = `${line.name}: ${line.text}`; toast.hidden = false;
      clearTimeout(toastTimer); toastTimer = setTimeout(() => (toast.hidden = true), 5000);
    }
    draw();
  }
  draw();
  return { update, open, remove: () => wrap.remove() };
}

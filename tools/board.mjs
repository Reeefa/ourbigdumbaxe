#!/usr/bin/env node
// The Axe message board: how sessions hand work to each other without the owner copying prompts.
// It lives on its own branch, "board", checked out next to the repo at ../axe-board.
//
//   board/<who>/NEXT.md         the session's to-do list, in order (the lead writes it; the
//                               session ticks its own boxes)
//   board/<who>/HANDOVER.md     where that session stands (only that session writes it)
//   board/<who>/inbox/*.md      notes to that session, one file each (never clash)
//   board/<who>/inbox/read/     notes it has dealt with
//
// Sessions: lead, research, fight, art, ui.
//
//   node tools/board.mjs start <who>          sync, then print NEXT, unread notes, everyone's status
//   node tools/board.mjs note <to> <from>     a note to <to> (text on stdin)
//   node tools/board.mjs handover <who>       replace your HANDOVER.md (text on stdin)
//   node tools/board.mjs read <who>           move your unread notes to inbox/read/
//   node tools/board.mjs tick <who> <n>       tick item n (1 = first box) in your NEXT.md
//   node tools/board.mjs next <who>           replace <who>'s NEXT.md (lead only; text on stdin)

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

export const WHO = ["lead", "research", "fight", "art", "ui"];
const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const dir = process.env.AXE_BOARD ?? path.resolve(repo, "..", "axe-board");
const git = (args, cwd = dir) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const tryGit = (args, cwd) => { try { return git(args, cwd); } catch { return null; } };
const stamp = () => new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const stdin = () => { try { return fs.readFileSync(0, "utf8").trim(); } catch { return ""; } };
const need = (who) => { if (!WHO.includes(who)) { console.error(`Who? One of: ${WHO.join(", ")}`); process.exit(1); } return who; };

// Session clones are shallow and single-branch: they only track origin/main. Then
// "git push origin fight" leaves origin/fight stale, and the end-of-session check counts
// commits GitHub already has as unpushed (a false alarm, every session). Track every branch.
function trackAllBranches() {
  const all = "+refs/heads/*:refs/remotes/origin/*";
  const specs = (tryGit(["config", "--get-all", "remote.origin.fetch"], repo) ?? "").split("\n");
  if (!specs.includes(all)) {
    git(["config", "--replace-all", "remote.origin.fetch", all], repo);
    tryGit(["fetch", "-q", "--depth=50", "origin"], repo);
  }
}

function sync() {
  trackAllBranches();
  if (!fs.existsSync(path.join(dir, ".git"))) {
    git(["fetch", "--depth=50", "origin", "board:refs/remotes/origin/board"], repo);
    git(["worktree", "add", "-B", "board", dir, "origin/board"], repo);
  }
  git(["config", "user.name", process.env.GIT_AUTHOR_NAME ?? "Claude"]);
  git(["config", "user.email", process.env.GIT_AUTHOR_EMAIL ?? "noreply@anthropic.com"]);
  tryGit(["pull", "--rebase", "-q", "origin", "board"]);
}

function save(message) {
  git(["add", "-A", "board"]);
  if (tryGit(["diff", "--cached", "--quiet"]) !== null) return console.log("Nothing to save.");
  git(["commit", "-q", "-m", message]);
  for (let i = 0; i < 5; i++) {
    if (tryGit(["-c", "push.negotiate=true", "push", "-q", "origin", "board"]) !== null) return console.log(`Saved to the board: ${message}`);
    tryGit(["pull", "--rebase", "-q", "origin", "board"]);
  }
  console.error("Couldn't push the board after 5 tries. Run the same command again."); process.exit(1);
}

const file = (...p) => path.join(dir, "board", ...p);
const read = (f) => (fs.existsSync(f) ? fs.readFileSync(f, "utf8").trim() : "");
const unread = (who) => (fs.existsSync(file(who, "inbox")) ? fs.readdirSync(file(who, "inbox")).filter((f) => f.endsWith(".md")).sort() : []);
const status = (who) => (read(file(who, "HANDOVER.md")).split("\n").find((l) => /^status:/i.test(l)) ?? "Status: (no handover yet)").replace(/^status:\s*/i, "");

const [cmd, a, b] = process.argv.slice(2);
if (import.meta.url === `file://${process.argv[1]}`) {
  if (cmd === "start") {
    const who = need(a); sync();
    console.log(`# ${who}: NEXT\n\n${read(file(who, "NEXT.md")) || "(empty: ask the lead)"}\n`);
    const notes = unread(who);
    console.log(`# Unread notes (${notes.length})\n`);
    for (const n of notes) console.log(`## ${n}\n${read(file(who, "inbox", n))}\n`);
    console.log("# Everyone\n");
    for (const w of WHO) console.log(`- ${w}: ${status(w)}`);
    console.log(`\n(Your handover: board/${who}/HANDOVER.md in ${dir})`);
  } else if (cmd === "note") {
    const to = need(a), from = need(b), text = stdin();
    if (!text) { console.error("Put the note's text on stdin."); process.exit(1); }
    sync(); fs.mkdirSync(file(to, "inbox"), { recursive: true });
    fs.writeFileSync(file(to, "inbox", `${stamp()}-${from}.md`), `From: ${from}\n\n${text}\n`);
    save(`note ${from} -> ${to}`);
  } else if (cmd === "handover" || cmd === "next") {
    const who = need(a), text = stdin();
    if (!text) { console.error("Put the text on stdin."); process.exit(1); }
    sync(); fs.mkdirSync(file(who), { recursive: true });
    fs.writeFileSync(file(who, cmd === "next" ? "NEXT.md" : "HANDOVER.md"), `${text}\n`);
    save(`${who} ${cmd}`);
  } else if (cmd === "read") {
    const who = need(a); sync();
    fs.mkdirSync(file(who, "inbox", "read"), { recursive: true });
    for (const n of unread(who)) fs.renameSync(file(who, "inbox", n), file(who, "inbox", "read", n));
    save(`${who} read notes`);
  } else if (cmd === "tick") {
    const who = need(a), n = Number(b); sync();
    let k = 0; const f = file(who, "NEXT.md");
    fs.writeFileSync(f, read(f).replace(/^(\s*[-*] )\[[ x]\]/gm, (m, p) => (++k === n ? `${p}[x]` : m)) + "\n");   // n counts every box, ticked or not
    save(`${who} ticked ${n}`);
  } else {
    console.log(fs.readFileSync(new URL(import.meta.url), "utf8").split("\n").filter((l) => l.startsWith("//")).map((l) => l.slice(3)).join("\n"));
  }
}

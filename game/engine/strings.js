// Every word the shared kit shows on screen, in English. A game can replace any of them
// (for a different tone, or a translation) with setStrings({ key: "text" }).
// Keys starting with "room." match the refusals the server sends (server/room.js).

const EN = {
  // connection
  "net.createFailed": "Couldn't make a room just now. Try again.",
  "net.unreachable": "Couldn't reach the server. Check your connection.",
  "net.lost": "The connection dropped.",
  "net.notConnected": "Not connected. Reconnecting…",
  "net.reconnecting": "Reconnecting…",
  "net.noRoom": "There's no room with that code.",
  // lobby
  "lobby.title": "Game room",
  "lobby.code": "Room code",
  "lobby.invite": "Invite link",
  "lobby.copy": "Copy link",
  "lobby.copied": "Copied",
  "lobby.share": "Share",
  "lobby.scan": "Scan to join",
  "lobby.players": "Players ({n}/{max})",
  "lobby.host": "host",
  "lobby.you": "you",
  "lobby.computer": "Computer",
  "lobby.ready": "ready",
  "lobby.offline": "away",
  "lobby.imReady": "I'm ready",
  "lobby.notReady": "Not ready",
  "lobby.addComputer": "Add a computer",
  "lobby.remove": "Remove",
  "lobby.team": "Team {n}",
  "lobby.rename": "Your name",
  "lobby.start": "Start the game",
  "lobby.waitHost": "Waiting for the host to start…",
  "lobby.needMore": "At least {n} players are needed.",
  "lobby.settings": "Settings",
  "lobby.turnTime": "Turn timer",
  "lobby.noTimer": "Off",
  "lobby.minutes": "{n} min",
  "lobby.clock": "Clock",
  "lobby.noClock": "No clock",
  "lobby.couch": "This screen is the shared board (TV)",
  "lobby.leave": "Leave room",
  "lobby.takeover": "Let the computer play",
  "lobby.reclaim": "Take my seat back",
  "lobby.watching": "You're watching this game.",
  "lobby.mode": "Play",
  "lobby.joinLate": "Friends can join while the game is on.",
  "mode.coop": "Together (co-op)",
  "mode.versus": "Against each other",
  "level.easy": "Easy",
  "level.normal": "Normal",
  "level.hard": "Hard",
  // chat
  "chat.title": "Chat",
  "chat.placeholder": "Say something…",
  "chat.send": "Send",
  "chat.empty": "No messages yet.",
  "chat.watchers": "Only players can chat.",
  // pass-and-play
  "handoff.pass": "Pass to {name}",
  "handoff.ready": "I'm {name}: show my turn",
  // turn timer
  "clock.left": "{time} left",
  "clock.flagged": "Your time ran out.",
  "room.flagged": "Your time ran out.",
  "room.cantAct": "You can't do that right now.",
  "room.tooFast": "Slow down a little.",
};

let table = { ...EN };

export function setStrings(overrides) { table = { ...table, ...overrides }; }

// t("lobby.players", { n: 2, max: 4 }) -> "Players (2/4)"
export function t(key, vars = {}) {
  const s = table[key] ?? EN[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ""));
}

// Text for a refusal from the server or the rules: its key if we know it, else its English text.
export function errorText(e) {
  if (!e) return "";
  if (e.key && (table[e.key] || EN[e.key])) return t(e.key, e.vars);
  return e.error ?? e.msg ?? e.message ?? String(e);
}

// This game's Cloudflare Worker: the shared room and routing from the kit, plus this game's rules.
import { BaseRoom, makeWorker } from "./engine/worker.js";
import game from "../game/rules.js";

export class GameRoom extends BaseRoom {
  constructor(ctx, env) { super(ctx, env, game); }
}

export default makeWorker({ base: "/api" });

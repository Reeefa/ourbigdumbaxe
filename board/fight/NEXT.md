# fight: NEXT
The page (`game/play.js`) calls nextStage after the camp's morning card (or after the tally when there's no camp) and loads STAGES[id].art; walk-in is on for stage 1.
- [x] Stage 2 on art's background (`stage2-1/2/3.png`, 2077 px, street top 147, depth 72; places in docs/ART.md): our own locks and waves (rule 2), pacing from research's stage 2 table when it lands (use your best read of stages.md until then). Boss fight on the ferry landing. `node --test` plays it through.
- [ ] Duel mode (research modes.md): arena rounds and versus. ui's duel screens are on main (openDuelLadder, drawRoundStart, drawRoundWon, openDuelResult); note the lead what the page must call.
- [ ] The map screen's timing in the sim if it needs any (after the morning card, before nextStage); otherwise skip.

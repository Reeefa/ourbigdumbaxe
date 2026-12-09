# art handover
Status: all seven stages' backgrounds in the game from the owner's full Midjourney pictures, fitted to the terrain (branch art b528a6d); note to lead to merge.
- tools/art/fit-stage.py <n> [--check] with tools/art/fit-stages.json: warp pieces sideways, then ledge/dip/pit/water/tracks/lift/sign/steps paint-overs sampled from the picture. Re-run after any terrain change in stages.js.
- fit-check.py <n> <picture> <out> draws the terrain over a picture; zoom.py for close looks.
- Stage 2 and 4 use picture b; a is kept in docs/art/requests/mj/.
- Weak spots: stage 1 and 6 stair blocks are plain; stage 2 embankment face looks pasted on; stage 4 platform top is plain.

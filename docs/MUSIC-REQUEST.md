# Music request

What the game needs, by mood, for whoever makes the music. The library (`_audio-library`, checked
2026-12-04) has no music of its own, only a few short stings, so every track here is new and ours.

## The sound of the game
The owner likes this fusion (2026-12-03). Music is made on the PC with local generation.
- A 16-bit arcade brawler's drive: punchy drums, a bass that pushes, a lead you can hum.
- Set in Africa (the owner's story): hand drums (djembe, talking drum, shakers), kalimba, call-and-response
  lines, guitar in a highlife or soukous style where it fits.
- The animatronics' own tune: a cheesy pizza-parlour show-band motif (wobbly organ, toy brass, a
  banjo-ish pluck, slightly out of tune). It turns up in their stages and boss fights, often fighting the
  African band for the lead. That clash is the joke.
- Comic and big, not grim.

## How to deliver
- Stereo, 44.1 kHz, .ogg and .mp3. Music at about −16 LUFS, peaks under −1 dBFS (the house level, same as
  the other games).
- Loops loop end to start with no gap (whole-file loops). Jingles play once.
- Name files by the id below. They go in `game/music/`; `game/sound.js` plays them, and a missing one is
  just silent.

## Tracks
Stage settings aren't fixed yet (art draws them; the lead lists them), so stages are asked for by mood and
by how far into the run they are. When the settings are fixed, the moods stay and the colours can follow.

| id | for | mood | tempo | length | loop |
|---|---|---|---|---|---|
| `title` | title and menus | the main theme, bold and grinning: drums and the hero tune | 120–130 | 1:00–1:30 | yes |
| `opening` | the portal scene before stage 1 | starts in the pizza parlour (the robot tune), a whoosh, then the drums of Africa take over | free | 0:30–0:45 | no |
| `stage1` | stage 1 | setting out: bright, confident, the hero tune on guitar | 128 | 1:15–1:45 | yes |
| `stage2` | stage 2 | travelling on: busier drums, a second tune | 132 | 1:15–1:45 | yes |
| `stage3` | stage 3 | the robots get thicker on the ground: the robot tune creeps in under the band | 132 | 1:15–1:45 | yes |
| `stage4` | stage 4 | strange and tense: the aliens' land; low, odd harmonies | 120 | 1:15–1:45 | yes |
| `stage5` | stage 5 | hard going: driving, darker, the hero tune in minor | 138 | 1:15–1:45 | yes |
| `stage6` | stage 6 | the last long march: everything at once, both bands fighting | 144 | 1:15–1:45 | yes |
| `stage7` | the final stage (one screen, the last boss's lair) | an uneasy hush before the fight | 90 | 0:45–1:00 | yes |
| `boss` | every stage's boss wave (starts with it) | big and urgent: the robot tune turned menacing over war drums | 150 | 1:00–1:15 | yes |
| `finalboss` | the last boss | the biggest piece: both themes, choir-like chant | 150–160 | 1:15–1:30 | yes |
| `clear` | stage cleared | short win: the hero tune's first line | — | 0:04–0:06 | no |
| `continue` | the continue countdown | ticking, hopeful | 100 | 0:10–0:12 | yes |
| `gameover` | game over | a comic sad trombone-ish fall in the robot band's voice | — | 0:05–0:08 | no |
| `score` | the score and grade screen | relaxed groove | 100 | 0:45–1:00 | yes |
| `ending` | the ending and credits | the hero tune in full, warm and big, ending on a cheer | free | 2:00–2:30 | no |
| `duel` | the duel arena | a fighting-pit crowd: drums and stomps, little melody | 140 | 1:00–1:15 | yes |
| `duelwin` | a duel round won | a drum flourish and shout | — | 0:03–0:04 | no |

18 tracks in all. If time is short, make these first: `title`, `stage1`, `boss`, `clear`, `gameover`.

## Things to keep
- The hero tune and the robot tune should each be a short phrase (four to eight notes), so they can be
  quoted in jingles and boss music.
- `boss` starts on the beat where the boss wave appears; an intro of up to two bars is fine.
- `stage3` to `stage6` are each the same length as one loop of the stage itself if that's easy, but
  it doesn't matter much: stages take 2–4 minutes.

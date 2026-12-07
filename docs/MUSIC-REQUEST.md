# Music request

What the game needs, by mood, for whoever makes the music. The library (`_audio-library`, checked
2026-12-04) has no music of its own, only a few short stings, so every track here is new and ours.

## The sound of the game
Music is made on the PC with local generation. Draft for the owner (2026-12-06): the new setting (today,
Paradise Valley in Detroit, Eatonville in Florida, Harlem in New York; `docs/LEVELS.md`) swaps the old
African band for **each town's own band**, so every stage sounds like where it is. The clash stays the joke.
- A 16-bit arcade brawler's drive: punchy drums, a bass that pushes, a lead you can hum (the hero tune).
- **The town's band** (changes by stage, today's sound with its roots showing):
  - Detroit: Motown soul and the old Paradise Valley jazz clubs over a Detroit techno pulse: tambourine,
    funk bass, horn stabs, a four-on-the-floor kick.
  - Eatonville: Southern soul and juke-joint blues on a hot afternoon: slide guitar, harmonica, handclaps
    and a church choir's call and response, washboard and stomp.
  - Harlem: a hip-hop beat with swing and big-band horns chopped over it (boom-bap drums, stride piano,
    a walking bass, scratches).
  - Prince George's County, Maryland: go-go, the Washington area's own: congas, cowbell and roto-toms in a
    nonstop pocket, a horn section, the crowd shouting back.
  - Randallstown (Baltimore): Baltimore club: fast chopped breakbeats, stabs and vocal chops, park-party
    energy.
  - Olympia Fields (Chicago): Chicago house with a gospel choir and an organ, plus a footwork beat when it
    gets frantic.
  - Barrett (Houston): slowed-down Houston sound (heavy, syrupy, pitched-down) with a blues guitar and a
    zydeco accordion; the robots' tune dragged down with it.
- **The robots' tune**: a cheesy pizza-parlour show-band motif (wobbly organ, toy brass, a banjo-ish pluck,
  slightly out of tune). It turns up whenever the robots are thick on the ground and in every pizza
  restaurant, fighting the town's band for the lead.
- Comic and big, not grim.

## How to deliver
- Stereo, 44.1 kHz, .ogg and .mp3. Music at about −16 LUFS, peaks under −1 dBFS (the house level, same as
  the other games).
- Loops loop end to start with no gap (whole-file loops). Jingles play once.
- Name files by the id below. They go in `game/music/`; `game/sound.js` plays them, and a missing one is
  just silent.

## Tracks
All seven places are set (`docs/LEVELS.md`); each stage ends in the robots' pizza restaurant, and stage 7
is the overlord's own. Drafts for the owner.

| id | for | mood | tempo | length | loop |
|---|---|---|---|---|---|
| `title` | title and menus | the main theme, bold and grinning: drums and the hero tune | 120–130 | 1:00–1:30 | yes |
| `opening` | the portal scene before stage 1 | starts in the pizza parlour (the robot tune), a whoosh, then Detroit takes over: a soul horn line over a techno kick | free | 0:30–0:45 | no |
| `stage1` | stage 1, Paradise Valley, Detroit | setting out: bright and confident; the hero tune on funk guitar and horns, Motown tambourine over a techno pulse; the robot tune creeps in near the pizza restaurant | 124 | 1:15–1:45 | yes |
| `stage2` | stage 2, Eatonville, Florida | hot and loose: a juke-joint shuffle, slide guitar and harmonica take the hero tune, handclaps and a choir answering; the robot tune on toy brass tries to join in | 116 | 1:15–1:45 | yes |
| `stage3` | stage 3, Harlem, New York | the robots get thicker on the ground: boom-bap drums and chopped big-band horns, a walking bass; the robot tune plays under the beat like a bad sample | 92 (feels double) | 1:15–1:45 | yes |
| `stage4` | stage 4, Prince George's County, Maryland (harbour, the big wheel, train platform) | halfway, the fun is wearing thin: a go-go pocket that never stops, horns on the hero tune, the crowd shouting it back; the robot tune wheezes from the observation wheel's speakers | 108 | 1:15–1:45 | yes |
| `stage5` | stage 5, Randallstown, Baltimore (strip malls, park, reservoir) | hard going: Baltimore club breaks, darker, the hero tune in minor chopped into stabs | 130 | 1:15–1:45 | yes |
| `stage6` | stage 6, Olympia Fields, Chicago (station, lawns, creek, golf course) | the last long march: Chicago house with a choir and organ building to a footwork rush, quotes of every town's band, all against the robots | 126, then double time | 1:15–1:45 | yes |
| `stage7` | the final stage, Barrett, Houston (one screen, the overlord's pizza restaurant) | an uneasy hush before the fight: slowed-down and heavy, the robot tune pitched down and dragging, a lonely blues guitar | 70 | 0:45–1:00 | yes |
| `boss` | every stage's last fight in the pizza restaurant (starts with it) | big and urgent: the robot tune turned menacing over the town's drums, the town's band fighting back; one track for all, or one per town if time allows (`boss1`, `boss2`, `boss3`) | 150 | 1:00–1:15 | yes |
| `finalboss` | the overlord | the biggest piece: the robot tune at full show-band blast against all seven towns' bands taking turns, choir and chant; drops into the slowed Houston sound at the overlord's low health | 150–160 | 1:15–1:30 | yes |
| `clear` | stage cleared | short win: the hero tune's first line | — | 0:04–0:06 | no |
| `continue` | the continue countdown | ticking, hopeful | 100 | 0:10–0:12 | yes |
| `gameover` | game over | a comic sad trombone-ish fall in the robot band's voice | — | 0:05–0:08 | no |
| `score` | the score and grade screen | relaxed groove | 100 | 0:45–1:00 | yes |
| `ending` | the ending and credits | the hero tune in full, warm and big, ending on a cheer | free | 2:00–2:30 | no |
| `duel` | the duel arena (a pizza restaurant cleared for a brawl) | a street-brawl crowd: stomps, claps and drums, the robot band's organ out of tune in the corner, little melody | 140 | 1:00–1:15 | yes |
| `duelwin` | a duel round won | a drum flourish and shout | — | 0:03–0:04 | no |

18 tracks in all. If time is short, make these first: `title`, `stage1`, `boss`, `clear`, `gameover`.

## Things to keep
- The hero tune and the robot tune should each be a short phrase (four to eight notes), so they can be
  quoted in jingles and boss music.
- `boss` starts on the beat where the pizza restaurant's last fight begins; an intro of up to two bars is fine.
- `stage3` to `stage6` are each the same length as one loop of the stage itself if that's easy, but
  it doesn't matter much: stages take 2–4 minutes.

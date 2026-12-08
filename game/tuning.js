// Gameplay numbers. The baseline is the original's spec (owner's rule 1), from
// docs/research/numbers.json; the owner tunes from here by feel. Every number has a line in
// docs/TUNING.md saying where it came from. Frames are at 60 per second; speeds in px per frame.
// Each session changes only its own groups (docs/SESSIONS.md); a new group goes at the end under a
// comment with the session's name.

export const tuning = {
  // hero: Movement: walking, running, jumping, the dash.
  hero: {
    walkX: 1.25,
    walkDepth: 0.75,
    run: {"amazon":4,"fighter":4,"dwarf":4.5},
    runTapWindow: 20,
    jumpLaunch: {"amazon":6,"fighter":6.5,"dwarf":6},
    runJumpLaunch: {"amazon":8.5,"fighter":8,"dwarf":8},
    airSteer: 1.5,
    gravity: 0.25,
    maxFall: 6,
    dashHop: {"amazon":28,"fighter":10,"dwarf":10},
    dashFrames: 20,
    dashBounce: {"up":1.5,"backOfRun":0.25},
    walkAnim: {"poses":4,"frames":12},
    runAnimFrames: {"amazon":7,"fighter":8,"dwarf":4},
    body: {"amazon":[-4,32,7,28],"fighter":[0,32,8,30],"dwarf":[0,28,8,24]},
  },

  // move: Attacks: ranges, the combo string, each move's frames, hit box and power.
  move: {
    rangeClose: 22,
    rangeReach: 42,
    grabDepth: 8,
    comboWindow: 60,
    comboHitsBeforeFinisher: 3,
    finisherIfTargetPointsBelow: 3,
    chainFromStep: 4,
    moves: {"slash":{"frames":{"amazon":19,"fighter":19,"dwarf":19},"box":{"amazon":[22,40,18,24],"fighter":[28,40,20,24],"dwarf":[32,20,20,20]},"power":2,"type":1},"jab":{"frames":{"amazon":8,"fighter":11,"dwarf":16},"box":{"amazon":[28,36,20,36],"fighter":[36,40,20,24],"dwarf":[34,20,24,12]},"power":2,"type":1},"comboHit":{"frames":{"amazon":16,"fighter":16,"dwarf":16},"box":{"amazon":[12,48,16,16],"fighter":[24,52,16,20],"dwarf":[30,36,16,10]},"power":2,"type":3},"finisher":{"frames":{"amazon":23,"fighter":23,"dwarf":23},"box":{"amazon":[7,36,24,8],"fighter":[28,40,28,8],"dwarf":[32,40,22,10]},"power":4,"type":4},"heavySwing":{"frames":{"amazon":15,"fighter":15,"dwarf":15},"box":{"amazon":[32,30,24,8],"fighter":[24,36,28,8],"dwarf":[36,28,24,12]},"power":{"amazon":4,"fighter":2,"dwarf":4},"type":4},"grab":{"frames":{"amazon":52,"fighter":52,"dwarf":52},"box":{"amazon":[16,20,20,24],"fighter":[16,20,30,24],"dwarf":[20,20,24,24]},"power":4,"type":5},"jumpAttack":{"box":{"amazon":[20,40,24,32],"fighter":[28,36,24,32],"dwarf":[28,32,24,36]},"power":6,"type":4},"dashAttack":{"box":{"amazon":[30,16,12,8],"fighter":[20,24,8,24],"dwarf":[28,20,10,18]},"power":4,"type":4},"dashJumpThrust":{"box":{"amazon":[8,16,8,20],"fighter":[12,16,6,16],"dwarf":[8,12,12,18]},"power":12,"type":4},"backAttack":{"power":6,"type":4,"note":"amazon: leap, hits front and behind; fighter: spin then short jump; dwarf: behind then front"}},
    throwFlight: {"x":3.25,"up":4},
    active: {"slash":{"amazon":[3,3],"fighter":[3,3],"dwarf":[6,13]},"jab":{"amazon":[0,3],"fighter":[0,3],"dwarf":[3,3]},"comboHit":{"amazon":[7,9],"fighter":[7,9],"dwarf":[7,9]},"finisher":{"amazon":[11,12],"fighter":[11,12],"dwarf":[11,12]},"heavySwing":{"amazon":[4,11],"fighter":[4,11],"dwarf":[4,11]},"grab":{"amazon":[0,12],"fighter":[0,12],"dwarf":[0,12]}},
    hitDepth: 8,
    grabHitDepth: 12,
    grabPhases: [12,20,20],
    holdOffset: 16,
    throwPower: 0,
    jumpAttackMaxRise: 5,
    jumpAttackSteps: {"windUp":2,"hit":4},
    dashAttackActive: [0,20],
    back: {"amazon":{"launch":{"up":5,"back":1.5},"hits":[{"frames":[5,12],"box":[16,32,24,30]},{"frames":[27,28],"box":[-16,30,24,30],"sendsBack":true}],"scriptFrames":33,"endsOnLanding":true},"fighter":{"hits":[{"frames":[7,9],"box":[8,32,16,32]},{"frames":[10,12],"box":[8,32,16,32]},{"frames":[13,15],"box":[32,48,26,24]},{"frames":[22,24],"box":[8,32,16,32],"turnsRoundAt":22}],"hopAt":28,"hop":{"up":5.5,"forward":1.25},"airHit":{"afterFalling":3,"frames":10,"box":[28,36,24,32]},"endsOnLanding":true},"dwarf":{"hits":[{"frames":[8,10],"box":[-36,40,36,16],"sendsBack":true},{"frames":[20,22],"box":[36,40,36,16]},{"frames":[26,28],"box":[-36,40,36,16],"sendsBack":true}],"frames":37}},
    downStab: {"range":36,"depth":8,"frames":24,"active":[8,4],"box":[20,8,20,10],"power":4,"type":1,"oncePerKnockdown":true,"lyingBody":[0,8,20,8]},
    thrown: {"flight":{"x":4,"up":3},"hitsOthers":{"power":8,"type":4,"depthBelow":12},"landingDamage":0,"lieFrames":30},
  },

  // magic: Pots and spells.
  magic: {
    potCap: {"amazon":8,"fighter":5,"dwarf":4},
    pickupPots: 1,
    power: {"amazon":[4,6,8,12,20,28,36,48],"fighter":[4,6,8,16,24],"dwarf":[4,8,12,20]},
    spendAllByDefault: false,
    chooseFirstStep: 20,
    chooseNextStep: 10,
    enemySpellPower: 8,
    stage1StartPots: 1,
    castTimeline: {"freezeAt":0,"start":1,"dim":17,"pause":10,"restore":1,"brighten":15,"end":3},
    effectsWait: 60,
    sceneDamageAt: {"amazon":[251,251,251,240,290,300,430,334],"fighter":[240,240,336,300,91],"dwarf":[270,270,270,240]},
    sceneAfterDamage: {"amazon":[60,60,60,60,60,60,1,0],"fighter":[60,60,20,20,0],"dwarf":[60,60,60,90]},
    throwerPots: 2,
    pickupDrift: 0.5,
    pickupBody: [0,8,8,8],
  },

  // mount: The three beasts and riding them.
  mount: {
    health: {"bars":3,"points":6},
    power: 8,
    tailBeast: {"frames":19,"hitBox":[-32,32,24,26],"turnsFirst":true},
    breathBeast: {"frames":33,"reach":[76,92,108],"halfHeight":10},
    sweepBeast: {"frames":26,"hitBox":[-52,4,24,12],"bothSides":true},
    mountFrames: 20,
    mountNeedsSameHeight: true,
    riderHitDamage: 0,
    idleWait: 300,
    leaveAfterKnockoffs: 3,
    runAwaySpeed: 4,
    riddenJumpLaunch: 3.5,
    body: {"tailBeast":[0,24,24,16],"breathBeast":[0,24,24,16],"sweepBeast":[0,24,24,24]},
    enemyClaim: {"onScreenFrom":16,"onScreenTo":304,"onePerBeast":true,"walkSpeed":1.25,"pick":"nearest eligible enemy (sideways + depth gap)"},
    enemyRider: {"near":48,"attackUnder":80,"far":115,"lineUp":8,"walk":[1,1]},
    // Research: mounts.md "Beast hit frames" (scripts 00681A, 006824, 006846): [first frame, frames(, breath reach step)].
    attackHits: {"tailBeast":[[6,5]],"breathBeast":[[0,3,0],[3,3,1],[6,2,2],[8,1,1],[9,1,2],[10,1,1],[11,1,2],[12,1,1],[13,1,2],[14,1,1],[15,1,2],[16,1,1],[17,2,2],[19,3,1],[22,3,0]],"sweepBeast":[[2,2],[9,2],[15,2],[22,2]]},
    sweepTurnAt: 13,
  },

  // enemy: Enemy kinds, health by variant, ranges.
  enemy: {
    kinds: {"soldierA":{"kind":0,"bars":[2,2,3,3,3,4],"body":[0,32,12,24],"score":1},"soldierB":{"kind":1,"bars":[2,2,3,3,3,4],"body":[0,32,10,24],"score":1},"tallSoldier":{"kind":2,"bars":[4,5,5],"body":[0,32,10,28],"score":1},"giant":{"kind":3,"bars":[5,7,7],"body":[0,48,12,48],"score":4},"thrower":{"kind":4,"bars":[2,1,1],"body":[0,24,10,24],"score":1},"hulk":{"kind":5,"bars":[7,8,10,10,10,10],"body":[0,40,16,40],"score":4},"thief":{"kind":6,"bars":[100],"body":[0,24,10,24],"score":1},"knight":{"kind":7,"bars":[2,3,5],"body":[0,28,12,28],"score":2},"overlord":{"kind":8,"bars":[16,16,16],"body":[0,48,18,48],"score":16}},
    easierSettingBars: -1,
    attackersPerHero: 2,
    spacing: {"soldierA":{"near":36,"attackUnder":56,"far":[140,130,80,130,100,140],"lineUp":[4,4,5,5,7,7]},"soldierB":{"near":36,"attackUnder":56,"far":[160,160,160,160,160,160],"lineUp":[4,4,5,5,7,7]},"tallSoldier":{"near":36,"attackUnder":56,"far":[160,100,140],"lineUp":[4,5,7]},"giant":{"near":50,"attackUnder":70,"far":[140,140,140],"lineUp":[6,7,8]},"thrower":{"near":36,"attackUnder":56,"far":120,"lineUp":6},"thief":{"near":36,"attackUnder":56,"far":120,"lineUp":6},"knight":{"near":36,"attackUnder":56,"far":120,"lineUp":6},"hulk":{"near":70,"attackUnder":120,"far":160,"lineUp":8,"lineUpAtEdge":9},"overlord":{"near":50,"attackUnder":140,"far":300,"lineUp":8,"lineUpAtEdge":9},"riding":{"near":48,"attackUnder":80,"far":115,"lineUp":8}},
    walkSpeeds: {"soldierA":[[0.5,0.375],[0.6875,0.4375],[0.6875,0.4375],[0.6875,0.4375],[0.8125,0.5625],[0.6875,0.4375]],"soldierB":[[0.5,0.375],[0.6875,0.4375],[0.6875,0.4375],[0.6875,0.4375],[0.8125,0.5625],[0.6875,0.4375]],"tallSoldier":[[0.5,0.375],[0.8125,0.5625],[0.6875,0.4375]],"giant":[[0.5,0.375],[0.8125,0.5625],[0.6875,0.4375]],"thrower":[[0.8125,0.5625],[0.5,0.375],[0.6875,0.4375]],"thief":[[0.5,0.375],[0.6875,0.4375],[0.6875,0.4375]],"hulk":[[0.5,0.375],[0.6875,0.4375],[0.6875,0.4375],[0.5,0.375],[0.6875,0.4375],[0.5,0.375]],"knight":[[0.6875,0.4375],[0.8125,0.5625],[0.9375,0.6875]],"overlord":[[0.625,0.8125]],"riding":[[1,1]]},
    movement: {"stopDepthUnder":4,"backOffDepthSpeed":0.5,"wrongSide":{"stepOutToDepth":26,"rushIfDepthAtLeast":10,"rushIfSidewaysAtLeast":88,"rushSpeed":2,"rushPast":30},"waiting":{"repickEvery":60,"speed":1,"keepOut":140},"backAway":{"fromThrustWithinDepth":12,"speedFactor":1.25},"keepSidesIfDistanceGapUnder":48,"targetLockAfterSwitches":{"switches":3,"lockFrames":60},"difficultyChangesMovement":false,"spawnFlag":{"0":"always","1":"easy only","2":"normal and hard","3":"hard only"}},
    hitsByVariant: {"overlord":{"anim5":[{"total":19,"hits":[[8,5,8,4]]}]},"soldierA":{"anim5":[{"total":85,"hits":[[38,8,2,1],[62,8,2,1]]},{"total":85,"hits":[[38,8,2,1],[62,8,2,1]]},{"total":46,"hits":[[21,4,2,1],[33,4,2,1]]},{"total":65,"hits":[[30,6,2,1],[48,6,2,1]]},{"total":46,"hits":[[21,4,2,1],[33,4,2,1]]},{"total":85,"hits":[[38,8,2,1],[62,8,2,1]]}]},"soldierB":{"anim5":[{"total":69,"hits":[[22,8,2,1],[46,8,2,1]]},{"total":69,"hits":[[22,8,2,1],[46,8,2,1]]},{"total":38,"hits":[[13,4,2,1],[25,4,2,1]]},{"total":54,"hits":[[18,6,2,1],[36,6,2,1]]},{"total":38,"hits":[[13,4,2,1],[25,4,2,1]]},{"total":54,"hits":[[18,6,2,1],[36,6,2,1]]}]},"tallSoldier":{"anim5":[{"total":61,"hits":[[21,5,2,1],[44,5,2,1]]},{"total":46,"hits":[[14,3,2,1],[32,3,2,1]]},{"total":46,"hits":[[14,3,2,1],[32,3,2,1]]}],"anim15":[{"total":34,"hits":[[12,6,8,4]]},{"total":27,"hits":[[10,5,8,4]]},{"total":22,"hits":[[8,4,8,4]]}],"anim16":[{"total":52,"hits":[[12,6,8,4],[30,6,8,4]]},{"total":42,"hits":[[10,5,8,4],[25,5,8,4]]},{"total":34,"hits":[[8,4,8,4],[20,4,8,4]]}]},"giant":{"anim5":[{"total":28,"hits":[[13,5,8,4]]},{"total":20,"hits":[[9,3,8,4]]},{"total":28,"hits":[[13,5,8,4]]}],"anim16":[{"total":70,"hits":[[0,24,8,5]]},{"total":70,"hits":[[0,24,8,5]]},{"total":70,"hits":[[0,24,8,5]]}]},"thrower":{"anim5":[{"total":67,"hits":[[19,6,2,4],[49,6,2,4]]},{"total":85,"hits":[[23,8,2,4],[62,8,2,4]]},{"total":85,"hits":[[23,8,2,4],[62,8,2,4]]}],"anim15":[{"total":120,"hits":[[108,12,2,4]]},{"total":102,"hits":[[92,10,2,4]]},{"total":78,"hits":[[70,8,2,4]]}],"anim16":[{"total":32,"hits":[[22,10,2,4]]},{"total":40,"hits":[[28,12,2,4]]},{"total":40,"hits":[[28,12,2,4]]}]},"hulk":{"anim5":[{"total":34,"hits":[[19,5,8,4]]},{"total":34,"hits":[[19,5,8,4]]},{"total":34,"hits":[[19,5,8,4]]},{"total":23,"hits":[[13,3,8,4]]},{"total":23,"hits":[[13,3,8,4]]},{"total":23,"hits":[[13,3,8,4]]}],"anim15":[{"total":34,"hits":[[16,6,8,4]]},{"total":34,"hits":[[16,6,8,4]]},{"total":34,"hits":[[16,6,8,4]]},{"total":26,"hits":[[12,4,8,4]]},{"total":26,"hits":[[12,4,8,4]]},{"total":26,"hits":[[12,4,8,4]]}]},"knight":{"anim5":[{"total":50,"hits":[[9,7,4,1],[26,7,2,1]]},{"total":43,"hits":[[8,5,4,1],[23,5,2,1]]},{"total":34,"hits":[[7,3,4,1],[19,3,2,1]]}],"anim15":[{"total":26,"hits":[[7,12,2,4]]},{"total":26,"hits":[[7,12,2,4]]},{"total":26,"hits":[[7,12,2,4]]}],"anim16":[{"total":26,"hits":[[7,12,2,4]]},{"total":19,"hits":[[5,9,2,4]]},{"total":14,"hits":[[3,8,2,4]]}],"anim17":[{"total":56,"hits":[[8,5,4,1],[23,5,2,1],[41,5,4,1]]},{"total":46,"hits":[[6,4,4,1],[18,4,2,1],[33,4,4,1]]},{"total":37,"hits":[[5,3,4,1],[15,3,2,1],[27,3,4,1]]}]}},
    moveAnims: {"soldierA":{"doubleSwing":"anim5"},"soldierB":{"doubleSwing":"anim5"},"tallSoldier":{"doubleSwing":"anim5","backHit":"anim15","doubleBackHit":"anim16"},"giant":{"bigSwing":"anim5","grab":"anim16"},"thrower":{"doubleSwipe":"anim5","throw":"anim15","quickSwipe":"anim16"},"hulk":{"longSwing":"anim5","closeSwing":"anim15"},"knight":{"doubleCut":"anim5","lowThrust":"anim15","lowThrust2":"anim16","tripleCut":"anim17"},"overlord":{"sweep":"anim5"}},
    charge: {"runSpeed":5,"leapAtShortOfHero":88,"leapUp":3.75,"keepsForward":true,"hitDuringRun":false,"hitDuringLeap":"close-hit pose until landing"},
    attackTimings: {"soldierA":{"doubleSwing":{"hits":[[38,8],[62,8]],"total":[85,85,46,65,46,85]}},"soldierB":{"doubleSwing":{"hits":[[22,8],[46,8]],"total":[69,69,38,54,38,54]}},"tallSoldier":{"doubleSwing":{"hits":[[21,5],[44,5]],"total":[61,46,61]},"backHit":{"hits":[[12,6]],"total":[34,27,22]},"doubleBackHit":{"hits":[[12,6],[30,6]],"total":[52,42,34]}},"giant":{"bigSwing":{"hits":[[13,5]],"total":[28,20,28]},"grab":{"hits":[[0,24]],"total":[70]}},"thrower":{"doubleSwipe":{"hits":[[19,6],[49,6]],"total":[67,85,85]},"throw":{"hits":[[108,12]],"total":[120,102,78]},"quickSwipe":{"hits":[[22,10]],"total":[32,40,32]}},"hulk":{"longSwing":{"hits":[[19,5]],"total":[34]},"closeSwing":{"hits":[[16,6]],"total":[34]}},"knight":{"doubleCut":{"hits":[[9,7],[26,7]],"total":[50,43,34]},"lowThrust":{"hits":[[7,12]],"total":[26,19,14]},"tripleCut":{"hits":[[8,5],[23,5],[41,5]],"total":[56]}}},
    attackBoxes: {"soldierA":[{"box":[32,44,24,20],"power":2,"type":1},{"box":[32,40,24,20],"power":2,"type":1},{"box":[0,24,16,20],"power":4,"type":4}],"soldierB":[{"box":[30,44,24,28],"power":2,"type":1},{"box":[30,44,24,24],"power":2,"type":1},{"box":[16,16,16,16],"power":4,"type":4}],"tallSoldier":[{"box":[32,40,28,24],"power":2,"type":1},{"box":[32,32,28,8],"power":2,"type":1},{"box":[24,28,16,12],"power":4,"type":4},{"box":[-32,24,20,20],"power":8,"type":4}],"giant":[{"box":[0,48,24,40],"power":8,"type":4,"move":"stomp"},{"box":[40,60,40,60],"power":8,"type":4,"move":"big swing"},{"box":[24,24,20,20],"power":8,"type":5,"move":"grab"}],"thrower":[{"box":[28,28,20,4],"power":2,"type":4}],"thief":[{"box":[28,28,20,4],"power":2,"type":4}],"hulk":[{"box":[40,64,56,64],"power":8,"type":4,"move":"long swing"},{"box":[28,60,30,44],"power":8,"type":4}],"knight":[{"box":[28,-4,24,16],"power":4,"type":1},{"box":[40,0,24,16],"power":2,"type":1},{"box":[20,32,16,10],"power":2,"type":4},{"box":[16,12,8,24],"power":4,"type":4},{"box":[12,12,16,14],"power":12,"type":4},{"box":[20,20,20,24],"power":4,"type":4}],"overlord":[{"box":[40,68,66,68],"power":8,"type":4}]},
    moveBoxes: {"soldierA":{"doubleSwing":[0,1],"dash":[2]},"soldierB":{"doubleSwing":[0,1],"dash":[2]},"thrower":{"doubleSwipe":[0,0],"quickSwipe":[0],"throw":[0]},"giant":{"bigSwing":[1],"grab":[2],"dash":[0]},"overlord":{"sweep":[0]},"tallSoldier":{"doubleSwing":[0,1],"backHit":[3],"doubleBackHit":[3,3],"dash":[2]},"hulk":{"longSwing":[0],"closeSwing":[1]},"knight":{"doubleCut":[0,1],"lowThrust":[2],"lowThrust2":[2],"tripleCut":[0,1,0],"dash":[3],"leap":[4],"hopAttack":[5]}},
    // Moves that turn round before a hit (hit numbers from 0): the tall soldier's spin.
    moveTurns: {"tallSoldier":{"doubleBackHit":[1]}},
    tallSpin: {"behindUnder":56,"bothSidesUnder":58},
    knight: {"attackUnder":55,"alternatesLowThrust":true,"randomOf8":{"doubleCut":4,"tripleCut":2,"hopAttack":2},"leapChance":0.5,"leapRunsPast":56,"leapUp":7.5,"leapSidewaysFactor":0.25,"hopCrouch":10,"hopUp":4},
    braces: ["hulk","overlord"],
    nearEdge: 32,
    // An enemy that gets up at the screen edge (off it, or within nearEdge of it) can't be hit for this many
    // frames more (research: enemies.md "Getting hit", ROM 005C30-005C5A).
    edgeGuardFrames: 40,
    // Ours: px inside the screen's edges an enemy that has come on stays within while it fights (enemy.js
    // keepOnScreen); a hero backed against an edge is attacked from the side with room (ai.js).
    keepOnScreen: 8,
    pauseAfterFlinch: 20,
    giantHoldOffset: 24,
    farFramesBeforeDash: 12,
    throwerRanges: {"throw":[80,159],"doubleSwipe":[44,53],"quickSwipeUnder":44},
    shot: {"speed":3,"power":0,"type":4,"release":[108,92,70],"height":28,"box":[0,0,8,8],"range":320},
    lineUpDepth: 4,
    dashSpeed: 5,
    dashOvershoot: 88,
    giantAttackRange: 72,
    giantGrabRange: 34,
    throwerThrowRange: [80,159],
    hulkRanges: {"swing":50,"longSwing":100},
    knightLeapRange: [118,149],
    overlordCastEvery: 180,
    scoreStageMultiplier: [1,1,2,2,3,3,3,3],
    flinchFrames: 15,
    knockdownFlight: {"x":3.5,"up":4,"thiefX":1},
    lieFrames: 60,
    getUpFrames: 20,
  },

  // stage: Stage pacing: spawns, pickups, thieves. Layouts and lock positions are our own (rule 2).
  stage: {
    // fight: beaten locals (owner, 2026-12-06): lie still 10 s, then fade out over about 1 s.
    local: {"lieFrames":600,"fadeFrames":60},
    spawnWhenCameraPlus: 320,
    // fight: stage start (research: modes.md "Before stage 1", mode.stageStart).
    walkInUntil: 64,
    walkInLocked: 10,
    startSpots: [[24,30],[8,50],[16,64]],
    // fight: the portals (owner's story, 2026-12-06; ours): open and close match art's gate (game/art/gate.js).
    portal: {"openFrames":32,"closeFrames":24,"stepGap":14,"clear":16,"start":[40,28],"endInset":64,"endZ":28,"reach":3,"reachZ":2,"timeout":360},
    maxRegularEnemies: 4,
    bossSlots: 2,
    stageEndDelay: 60,
    thiefSpeeds: [1.25,1.375,1.5],
    sleepingThiefWait: 600,
    foodHeal: {"bars":1,"refillBar":true},
    pickupPopUp: 7,
    screenWidth: 320,
    goMarkerFrames: 55,
    scrollFrom: 160,
    scrollGapUnder: 224,
    scrollSpeed: 1,
    riddenBeastScreen: [48,272],
    spawnOffscreen: 40,
    // Fleeing villagers (research: stages.md gap list, actors 52-58): scenery that can't be hit, running across the
    // screen; speed by setting (easy, normal, hard: a guess at which of the three goes with what).
    fleeSpeeds: [1.25,1.375,1.5],
  },

  // score: Rules of the run: lives, health, continues, scoring, difficulty.
  score: {
    deathBlinkFrames: 125,
    respawnHealthBonus: 3,
    respawnInvincibleFrames: 120,
    livesOnContinue: 3,
    startCredits: 3,
    healthPointsPerBar: {"hero":16,"enemy":8},
    knockdownFlight: {"x":2,"up":4},
    flinchFrames: 12,
    startLives: 3,
    lifeOption: {"choices":[3,4,5],"default":3},
    difficulty: {"levels":["easy","normal","hard"],"default":"normal"},
    continues: 3,
    magicFinishMultiplier: 3,
    strength: {"perKill":10,"barBonus":{"3":200,"4":100,"5":0}},
    lieFrames: 30,
    getUpFrames: 20,
    guardAfterGetUp: 20,
    hittableAgainAfterFlinch: 10,
    knockdownFlightStage7: 3,
  },

  // mode: Two players and the duel.
  mode: {
    friendlyFire: false,
    duelRounds: 15,
    duelEnemyBars: [2,2,4,2,3,2,4,7,5,5,3,5,7,5,8],
    duelHeroBars: 10,
    // fight: the duel in full (research: modes.md "Duel, in full", numbers.json mode.duel, mode.duelLineups, mode.duelVariants).
    duel: {"lives":1,"pots":0,"continues":0,"scoreAddsBarsLeft":true},
    duelLineups: [
      [{"variant":0,"kind":"soldierA"}],
      [{"variant":1,"kind":"soldierB","beast":"tailBeast"}],
      [{"variant":0,"kind":"tallSoldier"}],
      [{"variant":1,"kind":"soldierB"},{"variant":1,"kind":"soldierB"}],
      [{"variant":2,"kind":"soldierA","beast":"breathBeast"},{"variant":2,"kind":"soldierA","beast":"breathBeast"}],
      [{"variant":0,"kind":"knight"},{"variant":0,"kind":"knight"}],
      [{"variant":3,"kind":"soldierA","beast":"tailBeast"},{"variant":3,"kind":"soldierA","beast":"breathBeast"}],
      [{"variant":0,"kind":"hulk"}],
      [{"variant":1,"kind":"tallSoldier"},{"variant":1,"kind":"tallSoldier"}],
      [{"variant":0,"kind":"giant"},{"variant":0,"kind":"giant"}],
      [{"variant":4,"kind":"soldierA"},{"variant":4,"kind":"soldierA"},{"variant":4,"kind":"soldierB"}],
      [{"variant":2,"kind":"tallSoldier"},{"variant":2,"kind":"tallSoldier"}],
      [{"variant":2,"kind":"giant"},{"variant":2,"kind":"giant"}],
      [{"variant":2,"kind":"knight"},{"variant":2,"kind":"knight"},{"variant":2,"kind":"knight"}],
      [{"variant":2,"kind":"hulk"},{"variant":2,"kind":"hulk"}]
    ],
    // The arena is ours: one 320 px screen with the stages' floor depth; the original's start spots are 96 px in
    // from its left edge and 96 px in from its right (x 800 and 944 of 704-1024).
    duelArena: {"width":320,"xMin":8,"xMax":312,"depth":72,"startX":[96,224],"startDepth":36,"enterOff":24,"enterDepths":[30,50,16]},
  },

  // boss: Boss line-ups are our own (rule 2). Strength curve to match: docs/research/bosses.md.
  boss: {
  },

  // ui: Owned by ui.
  ui: {
    stickDeadZone: 0.5,
    // Continue countdown in seconds (guess: research found the counter, not its start).
    continueSeconds: 10,
    // Grades from the top: strength (×10) at least this much (research, rules.md). Below the last: the last name.
    gradeAt: [1000, 900, 800, 700, 600, 500, 400],
    // Top and bottom names from research; the six between are stand-ins until the owner names them.
    gradeNames: ["SA", "S", "A", "B", "C", "D", "E", "F"],
    // Canvas moments (game/screens/scenes.js), in frames. Our feel, not the original's numbers.
    scenes: { goBlink: 16, titleIn: 20, titleHold: 90, titleOut: 30, tallyDelay: 30, tallyFrames: 60, tallyHold: 90, campHintFrames: 240, campEndFrames: 150, duelIntro: 180, roundWon: 120, duelResults: 300,
      // The ending (research, modes.md "Ending"): burst 180, glow 120, rise 180, hush 60, fades about 21, text 800,
      // epilogue 180 + 60 + 180 + fade + 60 = about 501. Credit pages: research says about 7-10 s each (likely); ours 420.
      ending: { burst: 180, glow: 120, rise: 180, hush: 60, fade: 21, text: 800, party: 501, creditPage: 420 },
      easyEnd: { fade: 21, letter: 4, text: 800 }, // research, modes.md "Easy setting"
      // The map between stages (research, modes.md "Between stages"): typing starts after 10 frames, a letter
      // every 4, then held 180. The marker's walk is ours (the original has no marker; it pans the map).
      map: { letter: 4, hold: 180, delay: 10, walk: 90 } },
    // duelIntro and duelResults are the original's (research, modes.md "Duel, in full"); the rest are ours.
  },
  // fight: camp: the rest between stages 1-4, when thieves come for the sacks (research: stages.md "Thieves in full").
  camp: {
    // Items each thief carries, by the stage just finished (confirmed, ROM 07EDF4). No camp after 5 and 6.
    after: {"1":[["pot"],["pot"]],"2":[["pot"],["pot","pot"],["meat"]],"3":[["pot","pot"],["meat"],["bread"]],"4":[["pot"],["pot"],["bread","bread"],["meat"]]},
    maxFrames: 1500,
    hop: {"speeds":[1.25,1.5,1.75,2],"firstSpeed":2,"up":3,"rest":[14,20,26,30],"firstRest":10},
    becomeThiefWait: 20,
    runToPots: 2.5,
    wander: {"sideways":[1.25,1.5],"depth":[0.75,1],"frames":[30,80]},
    standFrames: [30,80],
    leaveSpeed: 2.5,
    entryGap: 60,
    enterX: -24,
    depth: 72,
    sleepSpots: [[64,40],[256,40],[160,60]],
  },
  // fight: overlord: the final boss's summons and spell (research: bosses.md "The Overlord, corrected").
  overlord: {
    summonEvery: 180,
    orbHold: 35,
    throwPose: 20,
    orb: {"x":3,"up":3,"gravity":0.25,"startHeight":112,"inFront":24},
    knightVariant: 2,
    castAfterLinedUpFar: 25,
    castMinDistance: 100,
    castOnScreen: [16,304],
    closeUnder: 100,
    spell: {"damageAt":60,"after":60},
    // Ours: its entrance (the original's scripted entrances walk in to a set x, then it stands still until the
    // final-stage sequence lets it act): out of its headquarters to screen x `to`, then still for `hold` frames;
    // nobody can hit it until then. Its knocked fall when beaten is at `fallGravity` × gravity (original: half).
    entrance: {"to":232,"hold":90},
    fallGravity: 0.5,
  },
  // fight: terrain: high ground, steps, drops, pits and water (research: terrain.md "Measured from the ROM").
  terrain: {
    stepUp: 0,          // px a body walks straight up without a jump: none, every raised area is a jump up
    pitFrames: 30,      // frames falling in a pit or the water before the body is gone (feet 52 px below the screen)
    pitHidden: 60,      // a hero who fell out: frames hidden before the life is lost and they come back
    comeBackX: 152,     // screen x where that hero comes back, standing mid-floor (8 px further left while no floor)
    enemyJump: {"up":6,"sideways":2,"wait":40,"reach":72,"landShort":20}, // chasers jumping up at a hero on high ground
  },
};

export default tuning;

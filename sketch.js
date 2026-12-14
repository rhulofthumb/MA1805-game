/*
  The Naughty Professor
*/

// 1. I started with a drawing space of 1920 by 1080. I keep the artwork and the game
// coordinates in that space, then scale the whole frame to fit the browser.
const W = 1920,
  H = 1080;

// I set the walkable area inside the canvas so there is room for the interface around it.
// The same rectangle is used for the floor and for checking where someone can move.
const FIELD = { x: 40, y: 150, w: 1840, h: 810 };

// I keep gold, paper and ink together because I use these colours throughout the university.
// The gold picks out things the player needs to notice, including objectives and headings.
const GOLD = "#e8c57a",
  PAPER = "#eee5cb",
  INK = "#151b1c";

// I give the player 900 real seconds to get to the hearing. The clock shows this as a full
// day in the game. I also set how long Victor has to stay hidden and how far the radar zooms out.
const DAY = 900;
const HIDE_TIME = 4.5;
const RADAR_SCALE = 0.19;

// I group the title, title help and end-of-run screens where the hearing clock is idle.
// The pause screens freeze it and pause the soundtrack in place. The soundtrack stops
// and rewinds in the idle screens.
const idleModes = ["menu", "help", "ending", "gameover"],
  pausedModes = ["pause", "pauseHelp"];

// 2. I made one campus layout for walking between chapters and for the car chase.
// The remainder of i divided by 3 gives the column. Dividing by 3 and rounding down gives
// the row. This spaces the buildings out in two rows without typing every position separately.
const campus = [
  "THE DARK ARTS DEPARTMENT",
  "CENTRAL LIBRARY",
  "RESEARCH DEPARTMENT",
  "EXCELLENCE EXPO",
  "ADMINISTRATION",
  "FOUNDERS BOARDROOM",
].map((label, i) => [
  115 + 610 * (i % 3),
  210 + 495 * Math.floor(i / 3),
  470,
  195,
  "building",
  label,
]);

// I keep the campus entrances in chapter order. Each pair is the x and y position
// of a doorway the player can walk into.
const doors = [
  [350, 445],
  [350, 445],
  [960, 445],
  [1570, 445],
  [1570, 665],
  [350, 665],
  [960, 665],
  [1570, 665],
];

// I have stored the chapters as objects so I can load them all with the same function.
// Each object gives me the start and exit points, the room layout, the crowd and what the
// player has to do. An obstacle gives me x, y, width and height before its type and optional
// label. I use those same dimensions for drawing the obstacle and checking collisions.
const scenes = [
  {
    title: "The Beginning of the End",
    place: "FOUNDERS QUAD",
    theme: "campus",
    objects: campus,
    spawn: [350, 530],
    exit: [350, 445],
    crowd: 15,
    guards: true,
    goal: "Intercept the courier carrying your suspension notice; return to the Dark Arts Department.",
  },

  // This is a private meeting, so I leave the office without a crowd or investigators.
  // Giving the room its own layout lets me place the desk between Victor and the student.
  {
    title: "My Office, My Department, My Rules",
    place: "PRIVATE OFFICE / DARK ARTS DEPARTMENT",
    theme: "office",
    objects: [
      [145, 205, 140, 560, "shelf"],
      [680, 400, 560, 190, "desk"],
      [1470, 235, 250, 125, "sofa"],
      [1470, 705, 250, 125, "sofa"],
    ],
    spawn: [960, 315],
    exit: [960, 855],
    crowd: 0,
    guards: false,
    intro:
      "A student has requested a meeting. He has a few concerns regarding the course.",
    goal: "Defend your course without conceding anything.",
  },

  // I set the manuscripts in the gaps between the shelves. Each target stores a position
  // and a name, which I use again when I draw its marker and report what the player has collected.
  {
    title: "Publish or Perish",
    place: "CENTRAL LIBRARY / ARCHIVES",
    theme: "library",
    objects: [
      [250, 235, 120, 580, "shelf"],
      [590, 235, 120, 580, "shelf"],
      [930, 235, 120, 580, "shelf"],
      [1270, 235, 120, 580, "shelf"],
      [1610, 235, 120, 580, "shelf"],
    ],
    targets: [
      [470, 330, "Manuscript A"],
      [810, 650, "Manuscript B"],
      [1150, 330, "Manuscript C"],
      [1490, 650, "Manuscript D"],
      [1490, 330, "Manuscript E"],
    ],
    spawn: [110, 880],
    exit: [1800, 880],
    crowd: 9,
    guards: true,
    intro:
      "The research governor wants a publication record. Five junior researchers have conveniently written one for you.",
    goal: "Take all five papers; deliver batches of up to three to the publisher. Complete the delivery and escape to secure the Research Governor.",
  },
  {
    title: "The Academic Empire",
    place: "DEPARTMENT OF EXCELLENCE",
    theme: "office",
    objects: [
      [160, 240, 370, 150, "desk"],
      [775, 240, 370, 150, "desk"],
      [1390, 240, 370, 150, "desk"],
      [160, 650, 370, 150, "desk"],
      [775, 650, 370, 150, "desk"],
      [1390, 650, 370, 150, "desk"],
    ],
    targets: [
      [345, 460, "Mark 80 essays"],
      [960, 460, "Write report"],
      [1575, 460, "Prepare slides"],
      [345, 565, "Answer emails"],
      [1575, 565, "Run experiment"],
    ],
    spawn: [960, 875],
    exit: [960, 205],
    crowd: 10,
    guards: true,
    intro:
      "The department governor values productivity. Your assistants will provide it. Your name will appear on it.",
    goal: "Assign five jobs and return when they finish. Escape to secure the Department Governor.",
  },

  // I reuse the campus for the chase, adding a car and a series of checkpoints.
  // The order of these targets is the order Victor has to drive through them.
  {
    title: "Professor on the Run",
    place: "FOUNDERS QUAD / CITY STREETS",
    theme: "campus",
    objects: campus,
    targets: [
      [1650, 540, "Checkpoint 1"],
      [650, 655, "Checkpoint 2"],
      [660, 450, "Checkpoint 3"],
    ],
    spawn: [960, 560],
    exit: [350, 665],
    crowd: 13,
    guards: true,
    vehicle: true,
    intro:
      "The student complaint and missing manuscripts have caught up with you. Your car is running. You have a conference to attend.",
    goal: "PRESS V TO ENTER CAR. Drive through the three numbered checkpoints in order, then lose pursuit and reach the conference.",
  },
  {
    title: "The Award Nobody Deserves",
    place: "EXCELLENCE EXPO / CONFERENCE",
    theme: "conference",
    objects: [
      [155, 250, 370, 125, "counter", "CITATIONS PLUS"],
      [775, 250, 370, 125, "podium", "KEYNOTE"],
      [1395, 250, 370, 125, "counter", "IMAGE CONSULTANTS"],
      [155, 720, 370, 125, "counter", "AWARDS"],
      [1395, 720, 370, 125, "counter", "NETWORKING"],
      [790, 615, 340, 105, "table"],
    ],
    targets: [
      [340, 445, "Nominate yourself"],
      [1580, 445, "Approve your nomination"],
      [340, 650, "Collect your trophy"],
      [1580, 650, "Stage publicity photo"],
    ],
    spawn: [960, 875],
    exit: [960, 410],
    crowd: 10,
    guards: true,
    intro:
      "The external governor cares about headlines, not who earned the award. Victor will manufacture his own ceremony.",
    goal: "Complete the four numbered publicity tasks in order, then escape to secure the External Governor.",
  },

  // The first two targets in this room are the funding allocations. Keeping them at the
  // start of the array lets me check whether both are done before opening the complaint files.
  {
    title: "The Price of Silence",
    place: "ADMINISTRATION / PRESS OFFICE",
    theme: "finance",
    objects: [
      [170, 230, 480, 120, "counter", "FINANCE"],
      [1270, 230, 480, 120, "counter", "PRESS"],
      [170, 620, 350, 140, "desk"],
      [785, 620, 350, 140, "desk"],
      [1400, 620, 350, 140, "desk"],
      [780, 235, 360, 120, "counter", "ETHICS"],
    ],
    targets: [
      [410, 430, "Divert grant allocation"],
      [640, 810, "Redirect department funds"],
      [960, 430, "Complaint file"],
      [1510, 430, "Recorded interview"],
      [1280, 810, "Audit report"],
      [960, 550, "Witness statement"],
    ],
    spawn: [960, 870],
    exit: [960, 200],
    crowd: 14,
    guards: true,
    intro:
      "The Finance Governor wants a favourable balance sheet. The Chair wants a clean public image. Victor knows how to provide both.",
    goal: "Divert two fictional funding allocations, then suppress all four complaint files. Escape to secure Finance and Chair.",
  },
  {
    title: "The Perfect Academic",
    place: "FOUNDERS BOARDROOM",
    theme: "tribunal",
    objects: [
      [540, 230, 840, 135, "podium", "UNIVERSITY GOVERNORS"],
      [160, 520, 400, 85, "desk"],
      [1360, 520, 400, 85, "desk"],
      [160, 735, 400, 85, "desk"],
      [1360, 735, 400, 85, "desk"],
    ],
    spawn: [960, 875],
    exit: [960, 410],
    crowd: 0,
    guards: false,
    intro:
      "The five governors have assembled. Victor has made himself indispensable to each of them. Now comes the academic review.",
    goal: "Approach the board. All five governors must be secured to dismiss the review and earn the promotion.",
  },
];

// I keep each governor's name beside a matching entry in governorChapters. The numbers
// are array positions starting at zero, so both entries for 6 belong to the seventh chapter.
const governors = ["Research", "Department", "External", "Finance", "Chair"];
const governorChapters = [2, 3, 5, 6, 6];

// Each line of the office conversation holds the speaker and what they say. I keep the
// lines in order so a press of Enter can move to the next line without changing the layout.
const dialogue = [
  [
    "Student",
    "Thank you for meeting me. I wanted to discuss some concerns about the course.",
  ],
  [
    "Professor",
    "You have four minutes. My time is extremely valuable. I'm already two episodes behind on Strictly Come Dancing.",
  ],
  [
    "Student",
    "Most of our political readings approach the subject from the left. Could we include credible opposing arguments so we can compare the evidence?",
  ],
  [
    "Professor",
    "I have a PhD. The reading list does not require a second opinion.",
  ],
  [
    "Student",
    "But we are assessed on critical thinking. Surely we should be able to reach different conclusions?",
  ],
  [
    "Professor",
    "Critical thinking within the appropriate intellectual framework, obviously.",
  ],
  ["Student", "Who determines that framework?"],
  ["Professor", "I do. That is why my name is on the door."],
  ["Student", "Then could we at least have a more balanced reading list?"],
  [
    "Professor",
    "There is no balance on this course. Even if I had the opportunity to introduce it, I would not.",
  ],
  ["Student", "So we are encouraged to challenge ideas, just not yours?"],
  ["Professor", "Exactly. Now you are beginning to understand the course."],
  ["Student", "I think I should raise this with the head of department."],
  [
    "Professor",
    "Excellent idea. Would you prefer to book another appointment with me?",
  ],
];

// 3. These variables remember which screen is open, where Victor is in the story and
// how many diplomas he still has. I start on the title screen before any room is loaded.
let mode = "menu",
  sceneIndex = 0,
  scene,
  lives = 3;

// I use deadlineAt for the wall-clock deadline and clockAt to remember the last check.
// The arrays below hold the current room's targets, people and small bits of scenery.
let remaining = DAY,
  deadlineAt = 0,
  clockAt = 0,
  votes = [],
  player,
  car,
  targets = [],
  npcs = [],
  officers = [],
  scenery = [];

// The ethics level can stay high after Victor escapes. hunt holds the time he still
// has to hide. immunity is the grace period before he can lose a diploma on a new map.
let ethics = 1,
  hunt = 0,
  immunity = 0;

// pursuitVisible remembers whether an investigator could see Victor on the last
// pursuit check. escapedTime gives the escape banner up to three seconds of play.
let pursuitVisible = false,
  escapedTime = 0;

// I keep the notice and its remaining time together. elapsed tracks the time spent playing
// this map, which lets an assigned job finish while the player is doing something else.
let message = "",
  messageTime = 0,
  elapsed = 0,
  carSpeed = 0;

// carried counts the papers Victor is still holding. pausedFrom remembers the screen to
// return to, including a chapter introduction if the player paused there.
let carried = 0,
  courier = null,
  ending = "",
  pausedFrom = "play";

// I keep the dialogue position and door fade as state so Enter and draw() can both use
// them. The scale and offsets also go both ways, for drawing the artwork and checking clicks.
let lineIndex = 0,
  doorFade = 0,
  menuSelection = 0,
  viewScale = 1,
  offsetX = 0,
  offsetY = 0,
  muted = false,
  showMap = true;

// I use separate volumes for the short sound effects. I store each clip after it is first
// used so later actions can play the same recording again.
const audioClips = {},
  volumes = {
    collect: 0.07,
    alert: 0.22,
    fail: 0.12,
    fanfare: 0.11,
    blip: 0.2,
  };

// I load the title image in setup() so the menu can draw while the image is on its way.
// I create the soundtrack later, the first time a run needs to play it.
let titleArtwork,
  theme,
  themeState = "stop";

// 4. setup() runs once. I make the canvas fill the browser, keep its pixel density at 1
// and use a shared monospace font to carry the feel of the university's interface.
function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  frameRate(60);
  textFont("monospace");
  calculateView();

  // I load the title as a hidden image. That lets me draw it on the canvas when it is ready
  // without another copy appearing on the page.
  titleArtwork = createImg("assets/title.png", "").hide();
}

// Here I take the smaller of the width and height scales so the whole composition fits.
// Half the leftover space goes on each side to keep the artwork centred.
function calculateView() {
  viewScale = min(width / W, height / H);
  offsetX = (width - W * viewScale) / 2;
  offsetY = (height - H * viewScale) / 2;
}

// I recalculate the same scale when the window changes size. This keeps the drawing and
// the mouse controls lined up after a resize or a switch to fullscreen.
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  calculateView();
}

// 5. draw() is responsible for updating the game and drawing the current screen.
// I check the hearing clock first because the deadline can change what needs to be drawn.
function draw() {
  deadline();

  // deltaTime comes in milliseconds. I turn it into seconds and cap it at 0.05 so a slow frame
  // or a switch back to the tab cannot make the characters jump across the room.
  let dt = min(deltaTime / 1000, 0.05);

  // I clear the full canvas before moving to the artwork's top-left corner. push() and pop()
  // let me scale the frame without carrying that scale over to the next one.
  background("#101313");
  push();
  translate(offsetX, offsetY);
  scale(viewScale);

  // The menus and door scene each have their own view. For the other screens I draw the
  // play area first, then put the interface and the current story panel on top.
  if (["menu", "help", "pauseHelp"].includes(mode)) drawMenu();
  else if (mode === "door" || mode === "entering") drawDoor(dt);
  else {
    // I only update movement and objectives while playing. The room stays visible when an
    // introduction, conversation or pause panel is open, with its positions held in place.
    if (mode === "play") updateGame(dt);
    drawWorld();
    drawHUD();
    if (mode === "intro" && sceneIndex === 0) drawEmail();
    else if (mode === "intro")
      panel(
        "CHAPTER " + (sceneIndex + 1) + " / " + scenes.length,
        scene.title,
        scene.intro + "\n\n" + scene.goal,
      );
    else if (mode === "meeting") drawMeeting();
    else if (mode === "pause") {
      panel();
      drawPauseMenu();
    } else if (mode !== "play") drawOutcome();
  }
  pop();

  // I check the music after drawing because a frame can change the screen. Once the first
  // frame has been drawn, I can safely hide the loading notice in the page.
  syncTheme();
  document.getElementById("startup")?.setAttribute("hidden", "");
}

// 6. I use beginChapter() for the start of a mission and for the walk to the next building.
// The car chase is already on campus, so I can load it directly.
function beginChapter(index, crossCampus = false) {
  sceneIndex = index;
  if (!crossCampus || scenes[index].vehicle) {
    loadMap(scenes[index]);
    mode = "intro";
    return;
  }

  // On the walk between chapters I start Victor just outside the last door. The offset puts
  // him on the path side of the building. I use a separate start after the car chase.
  const [x, y] = doors[index - 1],
    spawn = index === 5 ? [350, 580] : [x, y + (y < H / 2 ? 75 : -75)];
  loadMap({
    theme: "campus",
    objects: campus,
    spawn,
    exit: doors[index],
    crowd: 18,
    guards: true,
    goal: "Go to " + scenes[index].place + " and enter the green circle.",
  });
  mode = "play";
  notify("NEXT: " + scenes[index].title);
}

// I count the guarded chapters up to this one to set how many investigators are available
// for the map. The map still decides whether any appear. I cap the ethics level at five
// even when there are six investigators.
function loadMap(map) {
  const inspectors = scenes
      .slice(0, sceneIndex + 1)
      .filter((chapter) => chapter.guards).length,
    nextEthics = min(5, inspectors);
  if (nextEthics > ethics) sound("alert");

  // I reset the pursuit, room timer and anything Victor was carrying whenever a map loads.
  // The hearing clock and the votes are kept for the whole run, including when a room is retried.
  scene = map;
  elapsed = 0;
  messageTime = 0;
  ethics = nextEthics;
  hunt = 0;
  pursuitVisible = false;
  escapedTime = 0;
  immunity = 2;
  carried = 0;
  carSpeed = 0;
  courier = null;

  // I make fresh player and target objects from the map so the same objectives are
  // available on a retry. Immunity protects his diplomas for the first two seconds of
  // play on the map. Victor can still be spotted or pursued during that time.
  player = {
    x: map.spawn[0],
    y: map.spawn[1],
    angle: -HALF_PI,
    driving: false,
    moving: false,
  };
  car = { x: player.x + 100, y: player.y, angle: 0 };
  targets = (map.targets || []).map(([x, y, name]) => ({
    x,
    y,
    name,
    done: false,
    ready: 0,
  }));

  // I seed the random numbers with the chapter index so the same map starts with
  // repeatable positions and texture. After that I reseed from millis() so later turns can vary.
  randomSeed(340 + sceneIndex);
  npcs = Array.from({ length: map.crowd }, (_, i) => makeNPC(false, i));
  officers = Array.from({ length: map.guards ? inspectors : 0 }, (_, i) =>
    makeNPC(true, i),
  );
  scenery = Array.from({ length: 220 }, () => [
    random(50, 1870),
    random(160, 950),
    random(2, 8),
  ]);
  randomSeed(millis());

  // The courier is drawn with the other characters but follows a set route. I keep a
  // reference to him so his movement and the opening objective can use the same position.
  if (sceneIndex === 0) {
    courier = {
      x: 1650,
      y: 555,
      angle: PI,
      color: "#c9ad65",
      phase: 0,
      turn: 0,
    };
    npcs.push(courier);
  }
  if (inMission() && [4, 6].includes(sceneIndex)) startHunt();
}

// The active mission uses its original object from scenes. The walk between missions
// uses a campus map built in beginChapter(), so I can tell the two apart here.
const inMission = () => scene === scenes[sceneIndex];

// I send short updates through one notice function. Each new message gets four seconds
// on its timer. I count that down only during play.
function notify(line) {
  message = line;
  messageTime = 4;
}

// I count the secured votes from the same array used for the board display. A value of 1
// means that governor has been secured.
function voteCount() {
  return votes.filter((v) => v === 1).length;
}

// I turn the fraction of the day remaining into hours, minutes and seconds. p5's nf()
// keeps each part two digits wide, so the clock stays aligned as it counts down.
function timeLabel() {
  let seconds = ceil((remaining / DAY) * 86400);
  return nf(
    [floor(seconds / 3600), floor(seconds / 60) % 60, seconds % 60],
    2,
  ).join(":");
}

// When a chapter finishes, I add its governor support and keep the votes earned earlier.
// I request a fanfare for chapters tied to governors and a collect sound for the others.
function completeChapter() {
  votes = votes.map((vote, i) =>
    governorChapters[i] === sceneIndex ? 1 : vote,
  );
  mode = "complete";
  sound(governorChapters.includes(sceneIndex) ? "fanfare" : "collect");
}

// I use performance.now() for the hearing instead of adding up frames. The deadline
// therefore stays tied to real time even if frames are dropped.
function deadline() {
  if (idleModes.includes(mode)) return false;
  let now = performance.now();

  // While paused I add the time since the last check back onto the deadline. This keeps
  // the remaining time still until the player resumes.
  if (pausedModes.includes(mode)) deadlineAt += now - clockAt;
  clockAt = now;
  remaining = max(0, (deadlineAt - now) / 1000);

  // When the time reaches zero, I show the late ending. Returning true also tells the
  // input functions to stop before doing anything else on that key press or click.
  if (remaining === 0) {
    ending = "late";
    mode = "ending";
    sound("fail");
    return true;
  }
  return false;
}

// 7. Here I move Victor and the other people, then check whether he has been caught
// or can continue with an objective.
function updateGame(dt) {
  // I add time to elapsed and count down the shorter immunity, escape and message timers.
  // max(0, ...) holds each countdown at zero after its effect has finished.
  elapsed += dt;
  immunity = max(0, immunity - dt);
  escapedTime = max(0, escapedTime - dt);
  messageTime = max(0, messageTime - dt);

  // I turn the two pairs of arrow keys into horizontal and vertical directions. Pressing
  // opposite keys cancels out on that axis. I also use the result to tell if Victor is moving.
  let dx = Number(keyIsDown(RIGHT_ARROW)) - Number(keyIsDown(LEFT_ARROW));
  let dy = Number(keyIsDown(DOWN_ARROW)) - Number(keyIsDown(UP_ARROW));
  player.moving = !!(dx || dy);

  // I use acceleration when the player holds a direction and braking when they let go.
  // The speed is kept between zero and the maximum so the car can come to a complete stop.
  if (player.driving) {
    carSpeed = constrain(carSpeed + dt * (player.moving ? 420 : -680), 0, 490);

    // atan2(sin(a), cos(a)) gives me the shortest angle to the requested direction.
    // I limit the turn on each frame so the car steers round rather than snapping into place.
    if (player.moving) {
      let a = atan2(dy, dx) - player.angle;
      player.angle += constrain(atan2(sin(a), cos(a)), -6 * dt, 6 * dt);
    }

    // I move the car in the direction it is facing and give it a wider collision radius
    // than Victor has on foot. If neither axis can move, I bring the speed back to zero.
    if (
      carSpeed > 0 &&
      !moveActor(
        player,
        cos(player.angle) * carSpeed * dt,
        sin(player.angle) * carSpeed * dt,
        36,
      )
    )
      carSpeed = 0;
    car.x = player.x;
    car.y = player.y;
    car.angle = player.angle;
  } else if (player.moving) {
    // I divide by the length of the direction before applying walking speed. This keeps
    // diagonal movement at the same speed as moving straight along one axis.
    let speed = 250,
      length = sqrt(dx * dx + dy * dy);
    player.angle = atan2(dy, dx);
    moveActor(
      player,
      (dx / length) * speed * dt,
      (dy / length) * speed * dt,
      19,
    );
  }

  // I check the courier and car checkpoints before updating the crowd. Then I update the
  // pursuit from where the investigators have actually moved on this frame.
  updateMission(dt);
  for (const n of [...npcs, ...officers]) if (n !== courier) updateNPC(n, dt);
  updateHunt(dt);

  // During a pursuit, an investigator must see Victor and come within 36 units on foot
  // or 44 in the car. I also check that his immunity has expired. Losing the last diploma
  // ends the run.
  if (
    hunt &&
    !immunity &&
    officers.some(
      (n) =>
        sees(n, player.x, player.y) &&
        dist(n.x, n.y, player.x, player.y) < (player.driving ? 44 : 36),
    )
  ) {
    mode = --lives > 0 ? "caught" : "gameover";
    sound("fail");
  } else updateObjectives();
}

// I use the same pursuit function to start a chase and to update it. Leaving dt out
// resets the chase timer, while passing dt lets the frame update count it down.
const startHunt = () => updateHunt();
function updateHunt(dt) {
  const starting = dt === undefined;
  const spotted =
    (starting || hunt > 0) && officers.some((n) => sees(n, player.x, player.y));

  // I request the alert when a chase starts or Victor is spotted again on a normal
  // update. Being seen resets the hiding time, and a new offence can reset it too. Victor
  // needs 4.5 seconds out of sight without another reset to shake the pursuit.
  if (starting ? !hunt : spotted && !pursuitVisible) sound("alert");
  pursuitVisible = spotted;
  if (starting || spotted) {
    hunt = HIDE_TIME;
    escapedTime = 0;
    return;
  }

  // Once the countdown is close enough to zero, I clear the pursuit and show the escape
  // notice. The small cutoff keeps a tiny leftover fraction from extending it by a frame.
  if (!hunt) return;
  hunt = max(0, hunt - dt);
  if (hunt >= 0.000001) return;
  hunt = 0;
  escapedTime = 3;
  notify("PURSUIT LOST — the paperwork has gone missing.");
  sound("collect");
}

// This handles the moving courier and the driving checkpoints. I check the first
// unfinished checkpoint only while Victor is driving, so passing a later one leaves it untouched.
function updateMission(dt) {
  const objective =
    scene.vehicle && player.driving ? targets.find((t) => !t.done) : courier;
  if (!objective || objective.done) return;
  if (courier) {
    // I give the courier a loop of waypoints. When he gets close to one, I advance the route
    // position. The remainder sends him back to the first point after the last.
    const route = [
      [1650, 555],
      [650, 555],
      [650, 655],
      [1260, 655],
      [1260, 450],
      [1650, 450],
    ];
    const [x, y] = route[courier.turn];
    steer(
      courier,
      atan2(y - courier.y, x - courier.x),
      [0, 0.7, -0.7, 1.5, -1.5, PI],
      155,
      [35],
      dt,
    );
    if (dist(courier.x, courier.y, x, y) < 20)
      courier.turn = (courier.turn + 1) % route.length;
  }

  // I check the distance from Victor to the active objective. I make the checkpoint radius
  // wider for the car than the distance needed to intercept the courier.
  if (dist(player.x, player.y, objective.x, objective.y) >= (courier ? 42 : 70))
    return;
  objective.done = true;
  startHunt();
  notify(
    courier
      ? "NOTICE INTERCEPTED — administrative excellence!"
      : "CHECKPOINT CLEARED",
  );
  sound("collect");
}

// I share this movement test between the courier, patrols and civilians. The courier
// and investigators pass alternate turns. Civilians only try their current heading here.
function steer(n, heading, turns, speed, probes, dt = 1) {
  // The probe checks the space ahead before the move. A null probe uses the actual step.
  // Investigators can try both a longer look ahead and their next step when turning round corners.
  for (const look of probes)
    for (const turn of turns) {
      const angle = heading + turn,
        x = cos(angle),
        y = sin(angle);
      const dx = x * speed * dt,
        dy = y * speed * dt;
      if (
        !canMove(
          n.x + (look === null ? dx : x * look),
          n.y + (look === null ? dy : y * look),
          19,
        )
      )
        continue;

      // I return true when moveActor() accepts a step on either axis. With one probe I return
      // false if the probe was accepted but no step was taken. If the search finishes without
      // either return, the result is undefined.
      n.angle = heading = angle;
      const moved = moveActor(n, dx, dy, 19);
      if (moved || probes.length === 1) return moved;
    }
}

// For the opening chapter, being done means the courier has been stopped. In the library
// I also make sure the papers have been published before calling the chapter finished.
const allDone = () =>
  courier ? courier.done : !carried && targets.every((t) => t.done);

// I leave later publicity tasks and checkpoints inactive until their turn. The first two
// administration targets stay available together, and the complaint files wait for both.
const targetActive = (t) =>
  !t.done &&
  (![4, 5].includes(sceneIndex) || t === targets.find((a) => !a.done)) &&
  (sceneIndex !== 6 ||
    targets.indexOf(t) < 2 ||
    targets.slice(0, 2).every((a) => a.done));

// 8. I use distance checks for ordinary objectives and doors. Standing at the library
// exit first publishes any papers in hand, even if Victor still has to lose the investigators.
function updateObjectives() {
  const atExit = dist(player.x, player.y, ...scene.exit) < 60;
  if (carried && atExit) {
    carried = 0;
    notify("Papers published under your name.");
    sound("collect");
  }

  // The exit can take Victor through a campus door, finish the current chapter or begin
  // the board meeting. I only allow that once the work is done and the pursuit has cleared.
  if (atExit && allDone() && !hunt) {
    if (!inMission()) beginChapter(sceneIndex);
    else if (sceneIndex === 7) {
      mode = "final";
      lineIndex = 0;
      sound("blip");
    } else completeChapter();
    return;
  }

  // The driving checkpoints are checked in updateMission(). For other tasks I record when
  // Victor leaves the marker so he cannot assign a job and collect it by standing in one place.
  if (scene.vehicle) return;
  for (const t of targets) {
    if (!targetActive(t)) continue;
    if (dist(player.x, player.y, t.x, t.y) >= 54) {
      t.left = true;
      continue;
    }

    // The library lets Victor carry three papers at a time. For jobs I also wait until the
    // ready time has passed, as well as checking that he left the marker.
    if (sceneIndex === 2 && carried >= 3) continue;
    if (!t.ready || (t.left && elapsed >= t.ready)) finishAction(t);
  }
}

// I use finishAction() for both starting and collecting a job, as well as the one-step
// tasks. A ready time tells me that the player is returning to collect work already assigned.
function finishAction(t) {
  const returning = !!t.ready,
    assigning = sceneIndex === 3 && !returning;
  let witnessed = false;

  // On a new action I check who can see Victor. A civilian witness can show a short
  // exclamation mark. The action still starts a pursuit even if nobody saw it. Collecting
  // an assigned job uses the existing chase state.
  if (!returning) {
    for (const n of [...npcs, ...officers])
      if (!n.done && sees(n, player.x, player.y)) {
        n.report = 2;
        witnessed = true;
      }
    startHunt();
  }

  // Assigning a job leaves that target unfinished and starts its five-second timer.
  // I show a different notice for the assignment, collection or other completed task.
  t.done = !assigning;
  if (assigning) {
    t.left = false;
    t.ready = elapsed + 5;
  }
  if (sceneIndex === 2) carried++;
  const result = assigning
    ? "Assignment dumped. Leave and return in five seconds."
    : returning
      ? "Work collected. Your name goes on it."
      : (witnessed ? "WITNESSED — " : "") +
        t.name.toUpperCase() +
        " — COMPLETE";
  notify(result);
  sound("collect");
}

// I try up to 200 positions for each character. I look for a spot with a clear
// 24-unit margin and more than 300 units from Victor's starting point. If none meets
// both checks, I use the final attempt so setup can finish.
function makeNPC(guard, i) {
  let x, y;
  for (let tries = 0; tries < 200; tries++) {
    x = random(90, 1830);
    y = random(205, 905);
    if (canMove(x, y, 24) && dist(x, y, scene.spawn[0], scene.spawn[1]) > 300)
      break;
  }

  // I cycle through the civilian colours and give each character a starting direction
  // and phase. The different phases keep their walking animation from moving in step.
  return {
    x,
    y,
    angle: random(TWO_PI),
    turn: random(1, 4),
    guard,
    color: ["#667f82", "#987654", "#8b5960", "#777a54", "#a19a86"][i % 5],
    phase: random(TWO_PI),
  };
}

// I give each actor a square footprint extending r units from its centre on each axis.
// It has to fit inside the play area and avoid overlapping an obstacle. A radius of
// zero lets me use the same test for a point on a sight line.
const canMove = (x, y, r) =>
  x >= FIELD.x + r &&
  x <= FIELD.x + FIELD.w - r &&
  y >= FIELD.y + r &&
  y <= FIELD.y + FIELD.h - r &&
  !scene.objects.some(
    ([ox, oy, w, h]) =>
      x + r > ox && x - r < ox + w && y + r > oy && y - r < oy + h,
  );

// I check the two axes separately. If a wall stops horizontal movement, Victor can
// still move along it vertically instead of getting stuck at the first bit of contact.
function moveActor(actor, dx, dy, r) {
  let moved = false;
  if (dx && canMove(actor.x + dx, actor.y, r)) {
    actor.x += dx;
    moved = true;
  }
  if (dy && canMove(actor.x, actor.y + dy, r)) {
    actor.y += dy;
    moved = true;
  }
  return moved;
}

// I check whether each person is chasing, walking away or patrolling. I also reduce the
// report timer here so the witness marker disappears on its own.
function updateNPC(n, dt) {
  n.report = max(0, (n.report || 0) - dt);
  if (n.guard) n.moving = false;

  // An investigator only chases while Victor is visible during a pursuit. I turn them towards
  // him and increase their pace as the ethics level rises or he has fewer diplomas left.
  if (n.guard && hunt && sees(n, player.x, player.y)) {
    n.chasing = true;
    n.retreat = 0;
    const distance = dist(n.x, n.y, player.x, player.y);
    if (distance < 1) return;
    n.angle = atan2(player.y - n.y, player.x - n.x);
    const step = min(distance, (145 + ethics * 19 + (3 - lives) * 5) * dt);
    n.moving = moveActor(n, cos(n.angle) * step, sin(n.angle) * step, 19);
    return;
  }

  // When an investigator stops chasing, I save the angle pointing away from Victor at
  // that moment and set a 1.4-second retreat timer. The investigator uses this direction
  // as a starting point and can try alternate turns if the way is blocked.
  if (n.chasing) {
    n.chasing = false;
    n.retreat = 1.4;
    n.angle = n.retreatAngle = atan2(n.y - player.y, n.x - player.x);
  }
  if (n.retreat > 0) {
    n.retreat = max(0, n.retreat - dt);
    n.moving = !!steer(
      n,
      n.retreatAngle,
      [0, 0.65, -0.65, 1.2, -1.2],
      90,
      [null],
      dt,
    );
    return;
  }

  // I make people turn at random intervals. Investigators can try several alternate
  // headings, and their patrol speed rises with ethics. A civilian turns when their
  // forward probe is blocked.
  n.turn = (n.turn || 0) - dt;
  if (n.turn <= 0) {
    const turn = n.guard ? 1.4 : 1.8;
    n.angle += random(-turn, turn);
    n.turn = n.guard ? random(1.5, 3.5) : random(1, 4);
  }
  if (n.guard) {
    const step = (85 + ethics * 10) * dt;
    n.moving = !!steer(
      n,
      n.angle,
      [0, 0.7, -0.7, 1.5, -1.5, 2.2, -2.2, PI],
      step,
      [30, step],
    );
  } else if (steer(n, n.angle, [0], 68, [null], dt) === undefined)
    n.angle += random(1.1, 2.8);
}

// 9. I build the red vision field and the detection area from the same polygon.
// That way the shape the player sees is the one that decides whether they have been spotted.
function visionField(n) {
  let points = [{ x: n.x, y: n.y }];

  // I send out 25 rays across the investigator's view. Each ray checks ahead in ten-unit
  // steps up to 300 and stops at the last clear point before an obstacle or the field's edge.
  for (let i = 0; i <= 24; i++) {
    let a = n.angle - 1 + i / 12,
      dx = cos(a),
      dy = sin(a),
      d = 0;
    while (
      d + 10 <= 300 &&
      canMove(n.x + dx * (d + 10), n.y + dy * (d + 10), 0)
    )
      d += 10;
    points.push({ x: n.x + dx * d, y: n.y + dy * d });
  }
  return points;
}

// First I check the angle and distance. Civilians have a shorter range and need a clear
// line to Victor. I sample that line so a shelf or desk can block a witness as well.
function sees(n, x, y) {
  let distance = dist(n.x, n.y, x, y),
    angle = atan2(y - n.y, x - n.x) - n.angle;
  if (!n.guard) {
    if (distance >= 205 || cos(angle) <= 0.55) return false;
    const steps = ceil(distance / 22);
    for (let i = 1; i < steps; i++)
      if (
        !canMove(
          n.x + ((x - n.x) * i) / steps,
          n.y + ((y - n.y) * i) / steps,
          0,
        )
      )
        return false;
    return true;
  }

  // I treat Victor as visible if he's right against the investigator. Otherwise I reject
  // points outside the distance or angle before making the polygon. Each edge that
  // crosses a horizontal ray to Victor's right flips inside. An odd count puts him in the field.
  if (distance < 0.001) return true;
  if (distance > 300 || cos(angle) < cos(1)) return false;
  let points = visionField(n),
    inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    let a = points[i],
      b = points[j];
    if (
      a.y > y !== b.y > y &&
      x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x
    )
      inside = !inside;
  }
  return inside;
}

// I only let Victor get into the car in the chase chapter and when he is near it.
// I use the car's position and angle as his starting point, with its speed set to zero.
function toggleCar() {
  if (!scene.vehicle) return notify("There is no vehicle in this mission.");
  if (!player.driving) {
    if (dist(player.x, player.y, car.x, car.y) >= 125)
      return notify("Move closer to the burgundy car.");
    Object.assign(player, car, { driving: true });
    carSpeed = 0;
    return;
  }

  // I wait until the car slows to 20 units per second or below. Then I try four places
  // around it and use the first one that passes the normal walking collision check.
  if (carSpeed > 20) return notify("Stop the car first.");
  for (const angle of [0, HALF_PI, PI, -HALF_PI]) {
    const x = car.x + cos(angle) * 70,
      y = car.y + sin(angle) * 70;
    if (canMove(x, y, 19)) {
      Object.assign(player, { x, y, driving: false });
      return;
    }
  }
  notify("No space to leave the vehicle here.");
}

// 10. I fill the artwork rectangle in its own drawing coordinates. This lets the scene
// have its own background colour while the space around it keeps the browser canvas colour.
function backgroundInView(colorValue) {
  noStroke();
  fill(colorValue);
  rect(0, 0, W, H);
}

// I choose a floor colour by map theme, so the two office scenes can share a palette.
// The radar uses a simpler version. The tile grid and border are for the main indoor view.
function drawFloor(radar = false) {
  const colors = {
    campus: "#59684f",
    library: "#93836d",
    office: "#858b7e",
    conference: "#747779",
    finance: "#8c827a",
    tribunal: "#766e66",
  };
  const outdoors = scene.theme === "campus";
  noStroke();
  fill(radar ? (outdoors ? "#63775b" : "#8a8e81") : colors[scene.theme]);
  rect(FIELD.x, FIELD.y, FIELD.w, FIELD.h);
  if (outdoors) return drawCampus(radar);
  if (radar) return;

  // I draw the floor tiles with evenly spaced lines, then add the edges on top.
  // Those edges make the end of the playable area easier to read in the larger view.
  stroke(0, 0, 0, 28);
  strokeWeight(2);
  for (let x = 40; x <= 1880; x += 60) line(x, 150, x, 960);
  for (let y = 150; y <= 960; y += 60) line(40, y, 1880, y);
  noStroke();
  fill("#373d3a");
  rect(40, 150, 1840, 13);
  rect(40, 947, 1840, 13);
  rect(40, 150, 13, 810);
  rect(1867, 150, 13, 810);
}

// I draw the obstacles from the map rectangles. This keeps the furniture a real part
// of the layout that affects where Victor can walk and what an investigator can see.
function drawObstacle([x, y, w, h, type, label]) {
  noStroke();
  fill(0, 0, 0, 75);
  rect(x + 9, y + 12, w, h, 3);

  // I build the campus façades from inset shapes, repeated windows and a sign.
  // The same building drawing can be used at different positions with a different name.
  if (type === "building") {
    fill("#b4a58a");
    rect(x, y, w, h, 2);
    fill("#777565");
    rect(x + 13, y + 13, w - 26, h - 26);
    fill("#5c625d");
    rect(x + 30, y + 30, w - 60, 35);
    for (let i = x + 32; i < x + w - 35; i += 62) {
      fill("#373f3e");
      rect(i, y + 39, 34, 17);
      fill("#98a49a");
      rect(i + 3, y + 41, 27, 3);
    }
    fill("#666458");
    rect(x + 24, y + h - 48, w - 48, 24);
    fill("#373d3a");
    rect(x + w / 2 - 42, y + h - 27, 84, 27);
    sign(label, x + w / 2, y + h / 2, w - 45);

    // I use a repeated set of coloured books for the shelves. Changing the colour index
    // with the row stops every shelf looking like an exact copy of the one above it.
  } else if (type === "shelf") {
    fill("#674b37");
    rect(x, y, w, h);
    fill("#392f2b");
    rect(x + 11, y + 10, w - 22, h - 20);
    for (let j = y + 20; j < y + h - 20; j += 27)
      for (let i = 0; i < 4; i++) {
        fill(
          ["#aa7851", "#7e9690", "#aa5950", "#c0af78"][(i + floor(j / 27)) % 4],
        );
        rect(x + 14 + i * 23, j, 18, 21);
      }
  } else {
    // Desks, sofas and other furniture share a base rectangle, then get their own colour
    // and details. This lets me use the same drawing function for several types of prop.
    let colors = {
      counter: "#805e49",
      table: "#98734f",
      sofa: "#713f4c",
      desk: "#a48c68",
      podium: "#65503f",
    };
    fill(colors[type]);
    rect(x, y, w, h, 5);
    fill(255, 255, 255, 30);
    rect(x + 7, y + 7, w - 14, 8);

    // I repeat the computer and paper details along desks and counters. In the private
    // office I leave a gap for Victor's notebook, which is drawn over the desk in the meeting.
    if (type === "desk" || type === "counter")
      for (let i = x + 38; i < x + w - 38; i += 105) {
        if (scene === scenes[1] && i > x + 200 && i < x + 330) continue;
        fill("#3f4544");
        rect(i, y + 22, 43, 25, 3);
        fill("#78938a");
        rect(i + 4, y + 25, 35, 16);
        fill(PAPER);
        rect(i + 52, y + 25, 26, 34);
        fill("#8e8879");
        rect(i + 56, y + 32, 18, 3);
      }
    if (type === "table") {
      fill(PAPER);
      rect(x + w / 2 - 12, y + h / 2 - 12, 24, 24, 2);
    }
    if (type === "sofa") {
      fill("#986575");
      rect(x + 12, y + 12, w - 24, h - 24, 4);
    }
    if (label) sign(label, x + w / 2, y + h - 23, w - 22);
  }
}

// I centre the sign on the spot given by the building or furniture. I make longer
// labels smaller to fit and set rectMode() back to CORNER for the next shape.
function sign(label, x, y, w) {
  if (!label) return;
  fill("#242a29");
  rectMode(CENTER);
  rect(x, y, w, 34, 2);
  rectMode(CORNER);
  txt(label, x, y + 1, min(18, w / (label.length * 0.65)), PAPER, CENTER);
}

// I draw the vision polygon with a translucent red fill so the room is still visible
// underneath it. I make it stronger while Victor is being pursued.
function drawVision(n) {
  noStroke();
  fill(255, 54, 54, hunt ? 78 : 48);
  beginShape();
  for (let p of visionField(n)) vertex(p.x, p.y);
  endShape(CLOSE);
}

// I build the characters from shapes around a local centre. translate() puts that centre
// under the character and rotate() turns it with the direction they are facing.
function drawPerson(n, hero) {
  push();
  translate(n.x, n.y);
  rotate(n.angle + HALF_PI);
  if (n.guard) scale(1.15);

  // I use sin() for a walking rhythm, adding the offset to one foot and subtracting it
  // from the other. Victor and the investigators hold still when they are not moving,
  // and I stop the normal walk animation for the seated meeting.
  let walk =
    mode === "meeting"
      ? 0
      : hero
        ? n.moving
          ? sin(frameCount * 0.32) * 5
          : 0
        : n.guard && !n.moving
          ? 0
          : sin(frameCount * 0.18 + n.phase) * 4;

  // I layer the shadow, legs, jacket, hands and head in that order. I use different jacket
  // colours for Victor and the investigators so they can be picked out in the crowd.
  noStroke();
  fill(0, 0, 0, 85);
  ellipse(5, 9, 46, 35);
  fill("#262c2d");
  rect(-12, 9 + walk, 10, 14, 2);
  rect(2, 9 - walk, 10, 14, 2);
  fill(hero ? "#783d51" : n.guard ? "#17283f" : n.color);
  rect(-19, -11, 38, 30, 7);
  fill(hero ? "#9f5970" : n.guard ? "#304b70" : n.color);
  rect(-24, -7, 9, 23, 3);

  // I leave out Victor's right arm and hand in the meeting so I can draw his writing
  // hand separately as it follows the pen.
  if (!hero || mode !== "meeting") rect(15, -7, 9, 23, 3);
  fill("#d2a27f");
  circle(-20, 13, 9);
  if (!hero || mode !== "meeting") circle(20, 13, 9);
  circle(0, -9, 24);
  fill("#51463c");
  arc(0, -10, 24, 23, PI, TWO_PI);

  // I use Victor’s cap and tassel to make his academic role visible. The cap goes when
  // he has one diploma left, and I keep the briefcase out of the seated scene.
  if (hero) {
    fill(PAPER);
    rect(-5, 2, 10, 15);
    fill(GOLD);
    rect(-2, 3, 4, 11);
    if (lives > 1) {
      fill("#202525");
      quad(-18, -14, 0, -25, 18, -14, 0, -4);
      stroke(GOLD);
      strokeWeight(2);
      line(13, -13, 17, 0);
      noStroke();
    }
    if (mode !== "meeting") {
      fill("#634b34");
      rect(20, 1, 16, 24, 2);
      fill(GOLD);
      rect(23, 10, 10, 3);
    }
  }

  // The investigators get their own cap and badge. I use the same basic character first,
  // then draw these pieces over it to make their role clear.
  if (n.guard) {
    fill("#101a2c");
    rect(-15, -22, 30, 15, 3);
    rect(-13, -10, 26, 6, 2);
    fill(GOLD);
    rect(-4, -19, 8, 6);
    rect(-15, 1, 8, 9, 1);
    fill("#dfe5e9");
    rect(-5, 3, 10, 13, 1);
    fill("#17283f");
    rect(-2, 3, 4, 10);
  }

  // pop() restores the original drawing space. I draw the rings and labels after that
  // so they sit around the character in the map and the lettering stays upright.
  pop();
  if (hero && mode !== "meeting") {
    noFill();
    stroke(GOLD);
    strokeWeight(2);
    circle(n.x, n.y, 68);
    noStroke();
  }

  // An investigator always has an ethics badge and an exclamation mark. The ring pulses
  // while that investigator is following Victor during a pursuit. A civilian witness
  // shows the exclamation mark only while their report timer is running.
  if (n.guard) {
    noFill();
    stroke("#ff514d");
    strokeWeight(n.chasing && hunt ? 4 : 2);
    circle(n.x, n.y, 70 + (n.chasing && hunt ? 8 * sin(frameCount * 0.18) : 0));
    noStroke();
    fill("#c92e32");
    circle(n.x, n.y - 47, 32);
    txt("!", n.x, n.y - 47, 27, "#ffffff", CENTER);
    fill("#17202a");
    rect(n.x - 47, n.y + 39, 94, 22, 3);
    txt("ETHICS", n.x, n.y + 50, 15, "#ffffff", CENTER);
  } else if (n.report > 0) txt("!", n.x, n.y - 38, 27, "#ef8a70", CENTER);
}

// I draw the car around its centre before turning it. The lights distinguish its front
// from its back, and the tyres and shadow give it a clear outline on the campus roads.
function drawCar(c) {
  push();
  translate(c.x, c.y);
  rotate(c.angle);
  noStroke();
  fill(0, 0, 0, 90);
  rect(-47, -22, 104, 56, 8);
  fill("#272a2a");
  for (let x of [-34, 24]) {
    rect(x, -32, 20, 12, 3);
    rect(x, 20, 20, 12, 3);
  }
  fill("#743b4c");
  rect(-52, -27, 104, 54, 9);
  fill("#a45b65");
  rect(-45, -22, 90, 8, 3);
  fill("#263b43");
  rect(-25, -21, 48, 42, 4);
  fill("#8da6a5");
  rect(-23, -18, 8, 36);
  rect(15, -18, 6, 36);
  fill("#743b4c");
  rect(-12, -21, 23, 42);
  fill("#f3df9e");
  rect(45, -20, 5, 12);
  rect(45, 8, 5, 12);
  fill("#db514c");
  rect(-51, -20, 5, 12);
  rect(-51, 8, 5, 12);
  pop();

  // I draw the entry prompt after restoring the drawing space so the words stay level.
  // I keep it away from the edge of the artwork and hide it while the player is driving.
  if (!player.driving) {
    let x = constrain(c.x, 190, W - 190),
      y = max(170, c.y - 58);
    fill(INK);
    rect(x - 145, y - 17, 290, 34, 4);
    txt("PRESS V TO ENTER CAR", x, y, 20, GOLD, CENTER);
  }
}

// 11. I use one text function to set the size, colour, alignment and style for labels.
// This helps prevent a bold title or a stroke from the last shape affecting the next label.
function txt(value, x, y, size, colorValue, alignment = LEFT, style = NORMAL) {
  noStroke();
  fill(colorValue);
  textAlign(alignment, CENTER);
  textSize(size);
  textStyle(style);
  text(value, x, y);
}

// I measure each line with textWidth() and start another when the next word would not fit.
// I also keep the line breaks I put in the story text so the paragraphs stay separated.
function wrapLines(value, width) {
  const lines = [""];
  for (const word of value.match(/[^ \n]+|\n/g) || []) {
    const row = lines.at(-1),
      next = (row + " " + word).trim();
    if (word === "\n") lines.push("");
    else if (row && textWidth(next) > width) lines.push(word);
    else lines[lines.length - 1] = next;
  }
  return lines;
}

// I use the same wrapping for messages that sit inside a box. If the text stack is too
// high, I reduce the size and measure again, down to a minimum of 12.
function wrapped(value, x, y, w, h, size, colorValue, alignment = CENTER) {
  noStroke();
  fill(colorValue);
  textAlign(alignment, CENTER);
  textStyle(NORMAL);
  textSize(size);
  let lines = wrapLines(value, w);
  while (lines.length * size * 1.4 > h && size > 12) {
    textSize(--size);
    lines = wrapLines(value, w);
  }

  // I place the lines around the vertical centre of the box. Left-aligned text uses the
  // box's x position, while centred text goes halfway across it.
  lines.forEach((line, i) =>
    text(
      line,
      alignment === LEFT ? x : x + w / 2,
      y + h / 2 + (i - (lines.length - 1) / 2) * size * 1.4,
    ),
  );
}

// I draw a diploma for each of Victor's lives and use the same design on the title screen.
// The border, lettering and seal use fractions of the card's width and height, so they stay
// in proportion when I draw it at either size.
function diploma(x, y, w, h, active) {
  push();
  translate(x, y);
  noStroke();
  fill(active ? "#40895a" : "#45494a");
  rect(0, 0, w, h, 2);
  fill(active ? "#e1f3d9" : "#777b7b");
  rect(4, 4, w - 8, h - 8, 1);
  noFill();
  stroke(active ? "#73ab78" : "#929595");
  strokeWeight(1);
  rect(8, 8, w - 16, h - 16);
  txt("PhD", w / 2, h * 0.42, h * 0.38, active ? "#244d32" : "#424646", CENTER);
  stroke(active ? "#6b9b6f" : "#999c9c");
  line(w * 0.22, h * 0.68, w * 0.75, h * 0.68);
  line(w * 0.3, h * 0.78, w * 0.63, h * 0.78);
  noStroke();
  fill(active ? "#3d9a5f" : "#555959");
  circle(w * 0.82, h * 0.77, h * 0.23);
  txt(
    "$",
    w * 0.82,
    h * 0.77,
    h * 0.17,
    active ? "#e1f3d9" : "#c7c9c9",
    CENTER,
  );

  // When a diploma is lost I mute its colours and put a slanted REVOKED stamp across it.
  // pop() keeps that rotation from affecting the rest of the interface.
  if (!active) {
    translate(w / 2, h / 2);
    rotate(-0.25);
    txt("REVOKED", 0, 0, h * 0.24, "#c7c9c9", CENTER);
  }
  pop();
}

// I switch the prompt between two greens every 600 milliseconds. I use millis() for
// the flash so the return and resume prompts still move while the hearing clock is paused.
function continuePrompt(x, y, label = "PRESS ENTER TO CONTINUE", w = 530) {
  noStroke();
  fill(floor(millis() / 600) % 2 === 0 ? "#a6e7ab" : "#69b87d");
  rect(x - w / 2, y - 24, w, 48, 4);
  txt(label, x, y, 23, "#123a21", CENTER);
}

// I darken the world behind the panels so the story is easy to read without losing the
// setting. When I call panel() without a title, I use only its background for the pause menu.
function panel(kicker, title, body) {
  noStroke();
  fill(10, 15, 15, 210);
  rect(0, 0, W, H);
  fill("#222b2b");
  rect(410, 240, 1100, 600, 5);
  if (!title) return;

  // I keep the border, headings and prompt in the same places for the story panels.
  // I make longer headings smaller and wrap the body so it stays inside the frame.
  noFill();
  stroke("#9e8555");
  strokeWeight(2);
  rect(421, 251, 1078, 578, 3);
  noStroke();
  txt(kicker, W / 2, 295, 20, GOLD, CENTER);
  txt(title, W / 2, 370, title.length > 32 ? 38 : 50, PAPER, CENTER);
  wrapped(body, 490, 435, 940, 280, mode === "ending" ? 23 : 27, PAPER);
  continuePrompt(W / 2, 777);
}

// I store the title button positions once. The keyboard highlights an entry in this array,
// and the mouse checks the same rectangles that I draw.
const titleButtons = ["START GAME", "HOW TO PLAY"].map((label, i) => ({
  label,
  x: (W - 360) / 2,
  y: 700 + i * 76,
  w: 360,
  h: 44,
}));

// I made a repeated wall of campus windows for the menu. I vary their heights by index
// so the skyline gives me some depth and stays still between frames.
function drawMenu() {
  backgroundInView("#1c2523");
  for (let i = 0; i < 16; i++) {
    let x = i * 130 - 40,
      h = 150 + ((i * 73) % 310);
    fill("#25312c");
    rect(x, H - h, 110, h);
    fill("#344139");
    rect(x + 10, H - h + 15, 90, 10);
    for (let j = H - h + 50; j < H - 20; j += 42) {
      fill("#1a2422");
      rect(x + 15, j, 30, 16);
      rect(x + 65, j, 30, 16);
    }
  }

  // The grid and semi-transparent panel sit in front of the skyline. I keep this
  // background for the help screen so it still feels like part of the same menu.
  stroke("#566052");
  strokeWeight(1);
  for (let x = 0; x < W; x += 80) line(x, 0, x, H);
  for (let y = 0; y < H; y += 80) line(0, y, W, y);
  noStroke();
  fill(15, 20, 20, 205);
  rect(380, 85, 1160, 910, 5);
  noFill();
  stroke("#9e8555");
  strokeWeight(2);
  rect(392, 97, 1136, 886, 3);
  noStroke();

  // I use one set of instructions for help from the title and from a paused game.
  // The return prompt is in the same place either way, and the input decides where to go back.
  if (mode !== "menu") {
    txt("HOW TO PLAY", W / 2, 166, 38, GOLD, CENTER);
    wrapped(
      "Complete missions and secure all five governors to become Dean.\n\nArrow keys — move or steer. Gold circles trigger objectives; green circles mark entrances and exits. Press V to enter or leave the car.\n\nWhen pursued, stay outside all red vision fields for 4.5 seconds. More investigators appear as you progress.\n\nYour three PhDs are your lives. Lose all three and the game ends.\n\nFinish within 15 minutes. Only pausing freezes the clock.\n\nPress Enter to advance dialogue. Open GAME MENU to pause.",
      450,
      235,
      1020,
      620,
      28,
      PAPER,
    );
    return continuePrompt(W / 2, 925, "PRESS ENTER TO RETURN");
  }
  push();
  translate(W / 2, 222);
  rotate(-0.1);
  diploma(-110, -75, 220, 150, true);
  pop();

  // If the image is ready I draw it here. I use two text lines as a fallback so the
  // game is still recognisable if the title image is slow or missing.
  if (titleArtwork.elt.complete && titleArtwork.elt.naturalWidth)
    image(titleArtwork, W / 2 - 420, 340, 840, 260);
  else {
    txt("THE NAUGHTY", W / 2, 410, 92, PAPER, CENTER);
    txt("PROFESSOR", W / 2, 517, 115, GOLD, CENTER);
  }
  txt(
    "KNOWLEDGE IS POWER. EGO IS A WEAPON.",
    W / 2,
    635,
    22,
    "#bdbcb0",
    CENTER,
  );
  titleButtons.forEach((button, i) =>
    drawButton(
      button,
      button.label,
      menuSelection === i ? INK : PAPER,
      22,
      3,
      menuSelection === i ? "#c5a368" : "#303b36",
    ),
  );
  continuePrompt(W / 2, 900, "PRESS ENTER TO SELECT", 400);
}

// I use this for both Enter and a click on the title screen. Starting the game is a
// player action, so I can request fullscreen and begin the soundtrack at that point.
function activateMenu() {
  if (menuSelection !== 0) {
    mode = "help";
    sound("blip");
    return;
  }
  if (!fullscreen()) toggleFullscreen();

  // I give Victor three lives, reset the ethics level, set a new hearing deadline and
  // clear the votes. This gives each run a fresh start before I load the first chapter.
  lives = 3;
  ethics = 1;
  remaining = DAY;
  deadlineAt = (clockAt = performance.now()) + DAY * 1000;
  votes = governors.map(() => 0);
  beginChapter(0);
  syncTheme(true);
  sound("blip");
}

// 12. I lay out the pause options in two columns. The remainder of i divided by 2
// gives the column, and dividing by 2 and rounding down gives the row.
const menuButton = { x: 1135, y: 1000, w: 150, h: 48 };
const pauseButtons = Array.from({ length: 6 }, (_, i) => ({
  x: 500 + (i % 2) * 475,
  y: 410 + Math.floor(i / 2) * 85,
  w: 445,
  h: 65,
}));

// I keep the fullscreen, sound and radar actions together. This lets a key press and
// the matching pause button use the same toggle.
const settings = {
  f: toggleFullscreen,
  m: toggleSound,
  tab: () => {
    showMap = !showMap;
  },
};

// Here I subtract the view offsets and divide by the scale to get the mouse position
// in artwork coordinates. The four comparisons then check the edges of the button.
function insideButton({ x, y, w, h }) {
  const px = (mouseX - offsetX) / viewScale,
    py = (mouseY - offsetY) / viewScale;
  return px >= x && px <= x + w && py >= y && py <= y + h;
}

// I reuse this button drawing for the title, the pause menu and the in-game menu button.
// A title button can supply its selection colour. The other buttons use a hover colour
// to show the player that the mouse is inside the rectangle.
function drawButton(
  button,
  label,
  textColor = PAPER,
  size = 23,
  radius = 4,
  backgroundColor = insideButton(button) ? "#52675a" : "#303b36",
) {
  const { x, y, w, h } = button;
  fill(backgroundColor);
  rect(x, y, w, h, radius);
  txt(label, x + w / 2, y + h / 2, size, textColor, CENTER);
}

// I build the button labels from the current settings as the menu is drawn.
// This keeps the words on the buttons in step with fullscreen, sound and radar.
function drawPauseMenu() {
  txt("GAME MENU", W / 2, 300, 40, PAPER, CENTER);
  txt("GAME PAUSED — HEARING CLOCK PAUSED", W / 2, 359, 22, GOLD, CENTER);
  let labels = [
    "RESUME GAME",
    "HOW TO PLAY",
    fullscreen() ? "EXIT FULLSCREEN" : "FULLSCREEN",
    muted ? "SOUND: OFF" : "SOUND: ON",
    showMap ? "RADAR: ON" : "RADAR: OFF",
    "QUIT TO TITLE",
  ];
  pauseButtons.forEach((button, i) => drawButton(button, labels[i]));
  continuePrompt(W / 2, 777, "PRESS ENTER TO RESUME");
}

// I check the clock before acting on a click. If time has run out, the ending takes
// priority over whichever button the player was about to press.
function mousePressed() {
  if (deadline()) return;

  // findIndex() gives me the first title button under the mouse. A result of -1 means
  // the click missed. A valid result becomes the same selection used by Enter.
  if (mode === "menu") {
    const i = titleButtons.findIndex(insideButton);
    if (i >= 0) {
      menuSelection = i;
      activateMenu();
    }
    return;
  }

  // Before opening pause from play I remember where to return. The help screen opened
  // from pause has its own return area so it goes back to the pause menu.
  if (mode === "play" && insideButton(menuButton)) {
    pausedFrom = mode;
    mode = "pause";
    sound("blip");
  } else if (
    mode === "pauseHelp" &&
    insideButton({ x: (W - 530) / 2, y: 925 - 24, w: 530, h: 48 })
  ) {
    mode = "pause";
    sound("blip");
  } else if (mode === "pause") {
    // These buttons follow the same order as their labels. Fullscreen, sound and radar
    // call their keyboard action. Resume, help and quit change the screen instead.
    const i = pauseButtons.findIndex(insideButton);
    if (i < 0) return;
    const shortcut = [null, null, "f", "m", "tab"][i];
    if (shortcut) settings[shortcut]();
    else mode = [pausedFrom, "pauseHelp", mode, mode, mode, "menu"][i];
    sound("blip");
  }
}

// I ask the browser to switch fullscreen on or off. If it throws an error, the game
// can still be played in the browser window.
function toggleFullscreen() {
  try {
    fullscreen(!fullscreen());
  } catch (error) {
    /* The game remains playable in the browser window. */
  }
}

// 13. I work out whether the soundtrack should play, pause in place or stop at the
// beginning. I remember the last state so draw() does not restart the audio every frame.
function syncTheme(reset = false) {
  let next = idleModes.includes(mode)
    ? "stop"
    : muted || pausedModes.includes(mode)
      ? "pause"
      : "play";
  if (next === themeState && !reset) return;
  themeState = next;
  try {
    // I create the music player when it first needs to play. I set it to loop at 18% volume
    // so the soundtrack can carry on at the same level through the chapters.
    if (next === "play" && !theme) {
      theme = new Audio("assets/audio/theme.mp3");
      theme.loop = true;
      theme.volume = 0.18;
    }

    // On pause or mute I leave the track at its current position. Going back to the title
    // or starting another run resets it to the beginning.
    if (theme) {
      if (reset || next === "stop") theme.currentTime = 0;
      if (next === "play") theme.play().catch(() => {});
      else theme.pause();
    }
  } catch (error) {
    /* Music is optional. */
  }
}

// I update the soundtrack when a sound is requested in case the screen has just changed.
// If sound is muted, I skip the effect.
function sound(name) {
  syncTheme();
  if (muted) return;

  // A failure or fanfare pauses the effects that were already playing. While that cue
  // is playing, I hold back the ordinary collect and button sounds. An alert can still play.
  if (["fail", "fanfare"].includes(name))
    for (let clip of Object.values(audioClips)) clip.pause();
  else if (
    ["collect", "blip"].includes(name) &&
    ["fail", "fanfare"].some(
      (key) => audioClips[key] && !audioClips[key].paused,
    )
  )
    return;
  try {
    // I create and keep each effect when it is first allowed to play. I rewind it to the
    // beginning before playing it again. If the alert is still playing, I leave it alone.
    let clip =
      audioClips[name] ||
      (audioClips[name] = new Audio("assets/audio/" + name + ".wav"));
    if (name === "alert" && !clip.paused) return;
    clip.volume = volumes[name];
    clip.currentTime = 0;
    clip.play().catch(() => {});
  } catch (error) {
    /* Audio is optional. */
  }
}

// When the player switches sound off, I pause the short effects and let the music
// state pause the soundtrack in its current place.
function toggleSound() {
  muted = !muted;
  if (muted) for (let clip of Object.values(audioClips)) clip.pause();
  syncTheme();
}

// 14. I draw the world in layers. The frame, floor and scenery come first, followed
// by the room objects, markers and people. This keeps the important information
// in front of the map.
function drawWorld() {
  backgroundInView(INK);
  noStroke();
  fill("#27302d");
  rect(32, 142, 1856, 826, 4);
  drawFloor();
  fill(255, 255, 255, 13);
  for (const [x, y, w] of scenery) rect(x, y, w, 2);

  // I give Victor's office a rug and separate places for his seat and the visitor.
  // In the boardroom I repeat the seats for the governors and colour them using the votes
  // the player has secured.
  if (scene === scenes[1]) {
    fill("#644347");
    rect(485, 245, 940, 600, 9);
    fill("#aa9169");
    rect(503, 263, 904, 564, 4);
    fill("#754b4a");
    rect(515, 275, 880, 540, 3);
    fill("#3b2d2b");
    rect(870, 255, 180, 112, 10);
    rect(925, 650, 70, 80, 6);
    txt("VICTOR VON EGO", 960, 236, 19, GOLD, CENTER);
    txt("VISITOR", 960, 755, 18, PAPER, CENTER);
    txt("OFFICE OF INTELLECTUAL IMPORTANCE", 960, 200, 21, PAPER, CENTER);
  } else if (scene === scenes[7])
    governors.forEach((name, i) => {
      const x = 650 + i * 155,
        c = votes[i] === 1 ? "#b49a64" : "#515956";
      fill("#433b35");
      rect(x - 29, 178, 58, 52, 6);
      fill(c);
      rect(x - 20, 186, 40, 27, 6);
      fill("#c6a17f");
      circle(x, 207, 24);
      txt(name, x, 220, 13, PAPER, CENTER);
    });

  // I draw the vision fields only during play, so they stay out of the story and pause
  // views. Targets and people are drawn in front of the fields to keep them visible.
  for (let o of scene.objects) drawObstacle(o);
  if (mode === "play") for (let n of officers) drawVision(n);
  for (let t of targets) drawTarget(t);
  if (mode !== "meeting" && (allDone() || carried)) drawExit();
  if (scene.vehicle) drawCar(car);
  for (const n of [...npcs, ...officers]) if (!n.done) drawPerson(n, false);
  if (!player.driving) drawPerson(player, true);
  if (mode === "meeting") drawMeetingNotes();
  if (courier && !courier.done)
    txt("SUSPENSION NOTICE", courier.x, courier.y - 45, 18, GOLD, CENTER);
}

// I draw the campus paths first and lay the narrower road rectangles over them.
// The radar gets the same road layout in quieter colours without the decorative markings.
function drawCampus(radar) {
  fill(radar ? "#b8b9ae" : "#a39b83");
  rect(40, 415, 1840, 285);
  rect(590, 150, 130, 810);
  rect(1200, 150, 130, 810);
  fill(radar ? "#8a8e88" : "#4b504e");
  rect(40, 475, 1840, 165);
  rect(610, 150, 90, 810);
  rect(1220, 150, 90, 810);
  if (radar) return;

  // I break the dashed lines at crossings and add the zebra markings in their own loop.
  // The circles give me trees with a small offset shadow, and the gold strips identify doors.
  stroke("#b7aa79");
  strokeWeight(3);
  for (let x = 50; x < 1880; x += 80)
    if (x < 600 || (x > 710 && x < 1210) || x > 1320) line(x, 557, x + 38, 557);
  for (let x of [655, 1265])
    for (let y = 170; y < 950; y += 75)
      if (y < 460 || y > 650) line(x, y, x, y + 35);
  noStroke();
  fill("#ddd4b3");
  for (let i = 0; i < 7; i++) {
    rect(310 + i * 13, 477, 7, 23);
    rect(1530 + i * 13, 615, 7, 23);
  }
  for (let p of [
    [70, 455],
    [70, 665],
    [1850, 455],
    [1850, 665],
    [595, 690],
    [1325, 690],
  ]) {
    fill("#354b39");
    circle(p[0] + 5, p[1] + 6, 48);
    fill("#72845c");
    circle(p[0], p[1], 45);
  }
  for (let i of [1, 2, 3, 5, 6, 7]) {
    let p = doors[i];
    fill("#e1c589");
    rect(p[0] - 42, p[1] - 9, 84, 18, 3);
  }
}

// I presented the opening as an email from the university so the player meets its
// rules before reaching the campus. The narrow headings and separate subject line
// give it the shape of a staff message.
function drawEmail() {
  noStroke();
  fill(12, 17, 17, 225);
  rect(0, 0, W, H);
  fill("#d8d3c2");
  rect(355, 130, 1210, 820, 5);
  fill("#38463f");
  rect(355, 130, 1210, 80, 5);
  txt(
    "UNIVERSITY OF SUPERIOR KNOWLEDGE / STAFF MAIL",
    419,
    170,
    23,
    PAPER,
    LEFT,
  );
  txt("FROM: Office of Academic Conduct", 419, 254, 22, INK, LEFT);
  txt("TO: Professor Dr. Victor von Ego", 419, 291, 22, INK, LEFT);
  fill("#aca99c");
  for (const y of [321, 829]) rect(419, y, 1082, 1);
  txt("SUBJECT: Notice of Academic Review", 419, 362, 31, "#75433e", LEFT);

  // I left-align the paragraphs and give each its own space. They use the same wrapping
  // as the other panels while keeping the reading order of an email.
  wrapped("Professor,", 419, 416, 1082, 40, 24, INK, LEFT);
  wrapped(
    "Following numerous complaints, you are required to attend a formal academic misconduct hearing tomorrow. Your position and academic privileges will be reviewed.",
    419,
    470,
    1082,
    112,
    24,
    INK,
    LEFT,
  );
  wrapped(
    "A separate meeting to appoint the next Dean will take place immediately after your hearing concludes. Until then, we advise you to conduct yourself appropriately.",
    419,
    599,
    1082,
    100,
    24,
    INK,
    LEFT,
  );
  wrapped(
    "Kind regards,\nThe University Ethics Committee",
    419,
    724,
    1082,
    80,
    24,
    INK,
    LEFT,
  );
  continuePrompt(W / 2, 889);
}

// The notebook gives Victor something to do while the student is speaking. I split
// the animation into four rows of 42 frames and move the pen across the current row.
function drawMeetingNotes() {
  let phase = frameCount % 168,
    row = floor(phase / 42),
    x = 946 + (40 * (phase % 42)) / 41,
    y = 416 + row * 11;
  noStroke();
  fill("#5d4b39");
  rect(936, 408, 64, 58, 3);
  fill("#f2e7ca");
  rect(933, 405, 64, 58, 2);

  // I draw every finished line first, then let the last line grow up to the pen.
  // I use that same position for the sleeve, hand and pen so they move together.
  stroke("#766653");
  strokeWeight(1.6);
  for (let i = 0; i <= row; i++)
    for (let j = 0; j < (i < row ? 40 : x - 946); j += 5)
      line(946 + j, 416 + i * 11, 949 + j, 414 + i * 11 + (j % 3));
  stroke("#9f5970");
  strokeWeight(12);
  line(941, 367, 926, 389);
  line(926, 389, x - 8, y - 9);
  noStroke();
  fill("#d2a27f");
  circle(x - 8, y - 9, 13);
  stroke("#282d2b");
  strokeWeight(3);
  line(x - 13, y - 15, x, y);
  noStroke();
}

// I use different colours for available, locked, waiting and finished objectives.
// The size of the outer ring changes with sin() to help an unfinished marker stand out.
function drawTarget(t) {
  const idx = targets.indexOf(t),
    active = targetActive(t),
    waiting = elapsed < t.ready;
  let colorValue = t.done
    ? "#796447"
    : waiting
      ? "#718b9b"
      : active
        ? GOLD
        : "#a6a393";
  noStroke();
  fill(0, 0, 0, 85);
  ellipse(t.x + 4, t.y + 7, 64, 48);
  fill(colorValue);
  circle(t.x, t.y, 49);
  if (!t.done) {
    noFill();
    stroke(active ? PAPER : "#a6a393");
    strokeWeight(3);
    circle(t.x, t.y, 65 + 4 * sin(frameCount * 0.09));
    noStroke();
  }

  // The middle of the marker can show a check, a countdown, a sequence number or
  // a symbol for the kind of task. I make the name panel wider when its text needs more room.
  let symbol = t.done
    ? "✓"
    : waiting
      ? ceil(t.ready - elapsed)
      : [4, 5].includes(sceneIndex)
        ? idx + 1
        : t.ready
          ? "!"
          : sceneIndex === 6 && idx < 2
            ? "£"
            : "?";
  txt(symbol, t.x, t.y, 28, INK, CENTER);
  if (!t.done) {
    let label = t.name + (t.ready && !waiting ? " / COLLECT" : "");
    let w = max(110, label.length * 10 + 24);
    fill(INK);
    rect(t.x - w / 2, t.y - 60, w, 27, 3);
    txt(label, t.x, t.y - 46, 15, PAPER, CENTER);
  }
}

// The marker is blue when Victor has papers to publish, even during a pursuit.
// Otherwise it is red with a cross while the pursuit locks the exit, or green with
// an arrow when it is open. The label distinguishes a campus entrance from a mission exit.
function drawExit() {
  let [x, y] = scene.exit,
    locked = hunt > 0 && !carried;
  noFill();
  stroke(locked ? "#e47d68" : carried ? "#8fc9e4" : "#8ee0ad");
  strokeWeight(5);
  circle(x, y, 80 + 8 * sin(frameCount * 0.1));
  noStroke();
  fill(locked ? "#ae554a" : carried ? "#699ab3" : "#4a9a6e");
  circle(x, y, 56);
  txt(locked ? "×" : "→", x, y, 40, INK, CENTER);
  fill(INK);
  rect(x - 90, y - 72, 180, 27, 3);
  txt(
    locked
      ? "LOSE PURSUIT"
      : carried
        ? "PUBLISH"
        : inMission()
          ? "EXIT"
          : "ENTER",
    x,
    y - 58,
    16,
    PAPER,
    CENTER,
  );
}

// 15. I keep the main indicators around the edges so the centre stays open for play.
// I use the top bar for lives and pursuit, with objectives, the clock and board
// support along the bottom.
function drawHUD() {
  noStroke();
  fill(INK);
  rect(0, 0, W, 140);
  rect(0, 968, W, 112);
  fill("#b09159");
  rect(40, 136, 1840, 2);

  // The diplomas show how many lives Victor still has. The filled ethics boxes show
  // how far the investigation has escalated and switch from gold to red during a pursuit.
  txt("ACADEMIC IMMUNITY", 270, 25, 17, GOLD, CENTER);
  for (let i = 0; i < 3; i++) diploma(136 + i * 94, 44, 79, 65, i < lives);
  fill("#35403b");
  rect(510, 16, 1, 108);
  rect(1410, 16, 1, 108);
  if (mode === "play") drawPursuit();
  if (player.driving)
    txt(
      "SPEED " + round((carSpeed / 490) * 100) + "%",
      270,
      122,
      14,
      PAPER,
      CENTER,
    );
  txt("ETHICS WANTED LEVEL", 1650, 25, 17, GOLD, CENTER);
  for (let i = 0; i < 5; i++) {
    let x = 1504 + i * 60,
      active = i < ethics;
    fill(active ? (hunt ? "#b83d36" : "#b17e3e") : "#414946");
    rect(x, 43, 52, 48, 4);
    txt("!", x + 26, 67, 34, active ? "#ffffff" : "#747d77", CENTER);
  }
  txt("LEVEL " + ethics + " / 5", 1650, 113, 16, PAPER, CENTER);
  if (showMap && mode === "play") drawMinimap();

  // I read objective progress from the targets already on the map. For the library,
  // completed targets minus the papers in hand gives the number already published.
  // For administration I count the funding separately from the complaint files.
  const x = 350,
    done = targets.filter((t) => t.done).length,
    funded = targets.slice(0, 2).filter((t) => t.done).length;
  const chapterStatus = {
    0: courier?.done ? "NOTICE SECURED" : "INTERCEPT THE COURIER",
    1: "PRIVATE STUDENT MEETING",
    2: `PAPERS ${done - carried}/${targets.length}  |  CARRIED ${carried}/3`,
    5: `PUBLICITY TASKS ${done}/${targets.length}`,
    6: `FUNDING ${funded}/2  |  FILES ${done - funded}/4`,
    7: "THE FINAL VOTE",
  };
  const status = inMission()
    ? chapterStatus[sceneIndex] || `OBJECTIVES ${done}/${targets.length}`
    : "NEXT: " + scenes[sceneIndex].title;

  // I update the instruction as the player moves through the chapter. It can point to
  // the next campus door, explain an unfinished task or show that a retreat is needed
  // before taking the exit.
  const goal = !inMission()
    ? scene.goal
    : allDone() && sceneIndex !== 1
      ? hunt
        ? "Escape the investigators to unlock the exit."
        : "Enter the green exit circle."
      : sceneIndex === 6
        ? funded === 2
          ? "Suppress all four complaint files to secure the Chair."
          : "Divert both funding allocations to secure Finance."
        : player.driving
          ? scene.goal.replace("PRESS V TO ENTER CAR. ", "")
          : scene.goal;

  // I leave the hearing clock in the same column when the radar is switched off.
  // It flashes in the last fictional hour, which is the final 37.5 seconds on the unpaused clock.
  let clockColor =
    remaining < DAY / 24 && sin(frameCount * 0.15) <= 0 ? "#ff988e" : "#ff655b";
  fill("#202827");
  rect(32, 1015, 282, 53, 4);
  txt("TIME UNTIL HEARING", 173, 1028, 14, "#e4b4ac", CENTER);
  txt(timeLabel(), 173, 1051, 25, clockColor, CENTER, BOLD);

  // I wrap the goal first to see how tall it will be. Then I place the status and the
  // instruction lines as one group centred alongside the menu button.
  textSize(17);
  textStyle(NORMAL);
  const lines = wrapLines(goal, 1110 - x);
  const textBlockTop =
    menuButton.y + menuButton.h / 2 - (lines.length * 20) / 2;
  txt(status, x, textBlockTop, 17, GOLD);
  for (let i = 0; i < lines.length; i++)
    txt(lines[i], x, textBlockTop + 20 + i * 20, 17, PAPER);
  if (mode === "play") drawButton(menuButton, "GAME MENU", PAPER, 21);
  fill("#35403b");
  rect(1310, 974, 1, 86);
  txt(
    "BOARD MEMBERS SECURED: " + voteCount() + " / " + governors.length,
    1606,
    990,
    17,
    GOLD,
    CENTER,
  );

  // Each governor gets a box in the board display. A tick shows whose support Victor
  // has secured, while a question mark leaves the remaining work visible.
  for (let i = 0; i < governors.length; i++) {
    let v = votes[i],
      bx = 1332 + i * 112;
    fill(v === 1 ? "#52936a" : "#515956");
    rect(bx, 1009, 100, 29, 3);
    txt(v === 1 ? "✓" : "?", bx + 50, 1023.5, 18, PAPER, CENTER);
    txt(governors[i].toUpperCase(), bx + 50, 1054, 12, PAPER, CENTER);
  }

  // I show the current notice just below the top bar. I size its box from the text
  // length within a minimum and maximum width so it stays centred and readable.
  if (mode === "play" && messageTime > 0) {
    let w = min(1300, max(580, message.length * 11 + 60)),
      y = 154;
    fill(20, 26, 26, 220);
    rect((W - w) / 2, y, w, 40, 4);
    txt(message, W / 2, y + 20, 18, PAPER, CENTER);
  }
}

// The pursuit panel uses the same hiding timer as the game rules. While Victor is out
// of sight it shows the seconds left and fills the bar as he gets closer to escaping.
// The progress resets if he is spotted again.
function drawPursuit() {
  const spotted = hunt && pursuitVisible,
    active = hunt || escapedTime,
    colorValue = spotted ? "#ff655b" : hunt ? GOLD : "#88e2aa";
  let title = spotted
    ? "YOU HAVE BEEN SPOTTED!"
    : hunt
      ? "OUT OF SIGHT — " + hunt.toFixed(1) + "s"
      : escapedTime
        ? "INVESTIGATORS LOST"
        : "NO ACTIVE PURSUIT";
  let hint = spotted
    ? `LEAVE ALL RED VISION FIELDS — HIDE FOR ${HIDE_TIME} SECONDS`
    : hunt
      ? "STAY UNDETECTED — BEING SPOTTED RESETS THE TIMER"
      : escapedTime && allDone()
        ? "EXIT UNLOCKED — REACH THE GREEN CIRCLE"
        : "PURSUIT CLEARED — CONTINUE YOUR OBJECTIVES";
  fill("#202827");
  stroke(colorValue);
  strokeWeight(2);
  rect(520, 16, 880, 108, 5);
  noStroke();
  txt(title, W / 2, active ? 47 : 70, 34, colorValue, CENTER);

  // I leave the hint and progress bar out when there is no pursuit or escape message.
  // That keeps the usual play view quieter without moving the panel.
  if (!active) return;
  txt(hint, W / 2, 79, 18, PAPER, CENTER);
  fill("#45483f");
  rect(544, 105, 832, 6, 3);
  fill(colorValue);
  rect(
    544,
    105,
    832 * (hunt ? constrain((HIDE_TIME - hunt) / HIDE_TIME, 0, 1) : 1),
    6,
    3,
  );
}

// I subtract Victor's position and shrink the distance for the radar. If a marker is
// too far away I hold it near the rim in the same direction, so it can still guide the player.
function radarBlip(x, y, colorValue, size) {
  let dx = (x - player.x) * RADAR_SCALE,
    dy = (y - player.y) * RADAR_SCALE,
    d = sqrt(dx * dx + dy * dy);
  if (d > 119) {
    dx *= 119 / d;
    dy *= 119 / d;
  }
  stroke("#141b1c");
  strokeWeight(2);
  fill(colorValue);
  circle(dx, dy, size);
  noStroke();
}

// I move the drawing origin to the radar's centre and fade the widget when Victor is
// within 220 units of that point. pop() restores the previous opacity for the rest of the interface.
function drawMinimap() {
  let x = 173,
    y = 857,
    r = 140;
  push();
  translate(x, y);
  if (dist(player.x, player.y, x, y) < 220) drawingContext.globalAlpha = 0.27;
  noStroke();
  fill("#101716");
  circle(0, 0, 2 * r + 12);

  // I clip the small map to a circle. Inside it I centre the floor and obstacles on Victor,
  // then pop back to radar coordinates before placing the objective and investigator markers.
  push();
  clip(() => circle(0, 0, r * 2));
  fill("#1a2624");
  circle(0, 0, 2 * r);
  push();
  scale(RADAR_SCALE);
  translate(-player.x, -player.y);
  drawFloor(true);
  stroke("#a6a89b");
  strokeWeight(8);
  fill("#36403c");
  for (let o of scene.objects) rect(o[0], o[1], o[2], o[3]);
  pop();
  noStroke();

  // I use separate colours for the active goals, investigators, the car and the exit.
  // The exit marker also changes when a pursuit locks it.
  for (let t of targets) if (targetActive(t)) radarBlip(t.x, t.y, GOLD, 14);
  if (courier && !courier.done) radarBlip(courier.x, courier.y, GOLD, 16);
  if (allDone() || carried)
    radarBlip(
      scene.exit[0],
      scene.exit[1],
      hunt && !carried ? "#ff655b" : "#78df9d",
      17,
    );
  for (let n of officers) radarBlip(n.x, n.y, "#ff4646", 13);
  if (scene.vehicle && !player.driving) radarBlip(car.x, car.y, "#be8198", 14);
  noFill();
  stroke(255, 255, 255, 40);
  strokeWeight(1);
  circle(0, 0, 106);
  line(-14, 0, 14, 0);
  line(0, -14, 0, 14);

  // I turn the centre arrow as Victor turns. I draw the north marker and rim after
  // leaving the circular clip, keeping the compass label in a fixed position.
  push();
  rotate(player.angle + HALF_PI);
  fill("#ffffff");
  stroke("#18201f");
  strokeWeight(2);
  beginShape();
  vertex(0, -13);
  vertex(11, 12);
  vertex(0, 7);
  vertex(-11, 12);
  endShape();
  pop();
  pop();
  noFill();
  stroke("#c5c6b7");
  strokeWeight(4);
  circle(0, 0, r * 2);
  noStroke();
  fill("#15201d");
  circle(0, -r, 30);
  txt("N", 0, -r, 21, "#ffffff", CENTER);
  pop();
}

// 16. After the office introduction I use a short corridor and door scene to lead
// into the student's meeting. The quads give the corridor its walls, floor and ceiling.
function drawDoor(dt) {
  const entering = mode === "entering";
  doorFade += entering ? dt * 1.8 : dt;
  backgroundInView("#282b29");
  noStroke();
  fill("#b4ada0");
  quad(0, 0, 620, 160, 620, 960, 0, H);
  quad(W, 0, 1300, 160, 1300, 960, W, H);
  fill("#66655c");
  quad(0, H, 620, 875, 1300, 875, W, H);
  fill("#57574f");
  quad(0, 0, 620, 160, 1300, 160, W, 0);
  fill("#e2d9be");
  rect(720, 50, 480, 14, 2);
  fill("#262a27");
  rect(598, 130, 724, 785);
  fill("#947b5d");
  rect(620, 150, 680, 735);
  fill("#252724");
  rect(642, 170, 636, 700);

  // I set the drawing origin at the edge of the door and narrow it as it opens.
  // The panels, plaque and handle all use that transformed space, while the corridor stays still.
  let opening = entering ? max(0, 1 - doorFade) : 1;
  push();
  translate(642, 170);
  scale(opening, 1);
  fill("#644b37");
  rect(0, 0, 636, 700);
  for (let i = 0; i < 32; i++) {
    fill(i % 2 ? "#70543d" : "#5c4434");
    rect(i * 20, 0, 3, 700);
  }
  noFill();
  stroke("#947655");
  strokeWeight(6);
  rect(24, 28, 588, 645);
  rect(45, 48, 546, 605);
  noStroke();
  fill("#b49a64");
  rect(103, 150, 430, 170, 3);
  fill("#d7bf87");
  rect(110, 157, 416, 156, 2);
  txt("PROF. DR. VICTOR VON EGO", 318, 188, 23, "#392f22", CENTER);
  txt("PhD • DPhil • FHEA", 318, 224, 19, "#392f22", CENTER);
  txt("DISTINGUISHED PROFESSOR", 318, 259, 18, "#392f22", CENTER);
  txt("Please wait to be acknowledged.", 318, 289, 15, "#392f22", CENTER);
  fill("#cbb37b");
  rect(550, 394, 33, 95, 4);
  circle(565, 440, 35);
  pop();

  // I keep the wait message visible while the door is closed. A dark layer fades away
  // at the start and comes back near the end to cover the change into the office.
  txt("02 / MY OFFICE, MY DEPARTMENT, MY RULES", W / 2, 95, 24, PAPER, CENTER);
  if (!entering) {
    fill(INK);
    rect(530, 947, 860, 58, 3);
    txt("PLEASE WAIT TO BE ACKNOWLEDGED", W / 2, 976, 24, GOLD, CENTER);
  }
  fill(
    0,
    0,
    0,
    255 * max(0, entering ? (doorFade - 0.45) / 0.55 : 1 - doorFade),
  );
  rect(0, 0, W, H);

  // After the 2.5-second wait I start opening the door. Enter can open it early while Victor waits.
  // When it has opened, I face Victor and the student towards each other and set the
  // dialogue to its first line.
  if (entering && doorFade >= 1) {
    mode = "meeting";
    lineIndex = 0;
    player.angle = HALF_PI;
    player.y = 367;
    npcs = [{ x: 960, y: 680, angle: -HALF_PI, color: "#487b78", phase: 0 }];
  } else if (!entering && doorFade >= 2.5) {
    mode = "entering";
    doorFade = 0;
  }
}

// I take the current speaker from the dialogue array. The name and the strip on the
// box share a colour, so the player can follow the exchange without looking at the figures.
function drawMeeting() {
  let line = dialogue[lineIndex],
    speaker = line[0];
  noStroke();
  fill(12, 17, 17, 242);
  rect(270, 780, 1380, 260, 5);
  fill(speaker === "Professor" ? GOLD : "#8cc4bc");
  rect(270, 780, 1380, 4);
  txt(
    speaker.toUpperCase(),
    W / 2,
    810,
    23,
    speaker === "Professor" ? GOLD : "#8cc4bc",
    CENTER,
  );
  wrapped(line[1], 310, 838, 1300, 112, 27, PAPER);
  continuePrompt(960, 995);
  txt(lineIndex + 1 + " / " + dialogue.length, 1580, 810, 17, PAPER, RIGHT);
}

// I store the hearing dialogue in the same speaker and line format as the office scene.
// The board's statement then moves forwards one line at a time with Enter.
const hearingDialogue = [
  [
    "University Chair",
    "Professor Victor, we have received numerous complaints about your conduct, academic integrity and treatment of students.",
  ],
  ["Professor", "Naturally. Excellence often attracts criticism."],
  ["Research Governor", "His publication record is exceptional."],
  [
    "Department Governor",
    "His department has exceeded all productivity targets.",
  ],
  ["Finance Governor", "His financial contributions cannot be overlooked."],
  ["External Governor", "His public recognition speaks for itself."],
  [
    "University Chair",
    "In light of these achievements, the board has decided to dismiss the academic review. Furthermore, we believe Professor Victor demonstrates precisely the qualities required of our next Dean.",
  ],
  ["Professor", "I must say, I find your decision entirely reasonable."],
];

// I use the same panel layout for chapter results, the hearing and the endings.
// The chapter recap includes board support and time. The ending includes support
// and how many diplomas Victor has left.
function drawOutcome() {
  const support = voteCount(),
    needed = governors.length;
  if (mode === "complete") {
    // I show which governor backed Victor after a chapter, or the student's complaint
    // after the meeting. I include the time remaining so the player can see what the
    // chapter cost them before they move on.
    const secured = governors
      .filter((_, i) => governorChapters[i] === sceneIndex)
      .map((name) => name + " Governor — SUPPORT SECURED");
    const extra =
      sceneIndex === 1
        ? "YOU HAVE PROTECTED YOUR ACADEMIC FREEDOM.\n\nHowever, the student’s formal complaint has reached the ethics team. As a result, you can expect more investigators in later chapters."
        : secured.join("\n") || "The path to the Founders Boardroom is open.";
    panel(
      "CHAPTER " + (sceneIndex + 1) + " COMPLETE",
      sceneIndex === 1
        ? "Institutional Excellence."
        : "Institutional excellence.",
      extra +
        "\n\nBoard support: " +
        support +
        " / " +
        needed +
        "\nTime until hearing: " +
        timeLabel(),
    );
  } else if (mode === "final") {
    // When the board is fully secured I draw the hearing transcript. With fewer votes
    // I show the insufficient-support result instead of starting the favourable hearing.
    if (support === needed)
      panel(
        "THE BOARD MEETING  /  " +
          (lineIndex + 1) +
          " OF " +
          hearingDialogue.length,
        ...hearingDialogue[lineIndex],
      );
    else
      panel(
        "THE BOARD MEETING",
        "Support insufficient.",
        support +
          " / " +
          needed +
          " governors secured. The academic review proceeds.",
      );
  } else if (mode === "ending") {
    // I keep a separate title and message for promotion, an unsuccessful hearing and
    // running out of time. This lets the final panel explain how the run ended.
    const [kicker, title, body] = {
      dean: [
        "PROMOTION AWARDED",
        "Congratulations, Dean Victor.",
        "ACADEMIC REVIEW DISMISSED.\n\nAn exemplary demonstration of academic integrity. The board applauds.\n\nNo lessons were learned.",
      ],
      fallen: [
        "THE END",
        "The review proceeds.",
        "The board refuses to dismiss the academic review. Victor explains why everyone else is wrong.",
      ],
      late: [
        "MISSION FAILED",
        "The board has adjourned.",
        "The fifteen-minute deadline has expired. The academic review proceeds without Victor.",
      ],
    }[ending];
    panel(
      kicker,
      title,
      body +
        "\n\nGovernors secured " +
        support +
        "/" +
        needed +
        " | PhDs " +
        lives +
        "/3",
    );
  } else {
    const revoked = mode === "gameover";
    const consequence = revoked
      ? "You are now a regular human being."
      : lives +
        " certificates remain. This chapter restarts. The career clock does not.";
    panel(
      revoked ? "ACADEMIC IMMUNITY: ZERO" : "ETHICS COMMITTEE",
      revoked ? "PhD REVOKED" : "CERTIFICATE REVOKED",
      "Caught by an ethics investigator.\n\n" + consequence,
    );
  }
}

// 17. I check the clock and ignore held-key repeats before changing screens.
// Movement is read continuously in updateGame(), while these actions happen once per press.
function keyPressed(event) {
  if (deadline() || event?.repeat) return false;
  const k = key.toLowerCase(),
    enter = keyCode === ENTER,
    escape = keyCode === ESCAPE,
    pause = k === "p" || escape;

  // The fullscreen, sound and radar keys call the same actions as their menu buttons.
  // I also check for the car key during play and the quit key while paused.
  if (Object.hasOwn(settings, k)) {
    settings[k]();
    return false;
  }
  if (mode === "pause" && k === "q") {
    mode = "menu";
    return false;
  }
  if (mode === "play" && k === "v") {
    toggleCar();
    return false;
  }

  // Enter confirms the current title selection. Up and Down switch between its two choices.
  // Escape and Enter close help. Title help goes back to the title and pause help goes back to pause.
  if (mode === "menu" && enter) {
    activateMenu();
    return false;
  }
  if (mode === "menu" && [UP_ARROW, DOWN_ARROW].includes(keyCode))
    menuSelection = 1 - menuSelection;
  else if ((enter || escape) && ["help", "pauseHelp"].includes(mode))
    mode = mode === "pauseHelp" ? "pause" : "menu";
  else if (mode === "pause" && (pause || enter)) mode = pausedFrom;
  else if (pause && ["play", "intro"].includes(mode)) {
    pausedFrom = mode;
    mode = "pause";
  } else if (!enter) return false;

  // Here Enter advances the current part of the story. On a retry I reload the map
  // without resetting the time or the votes. In the office I count through every line
  // before completing the chapter.
  else if (mode === "intro" || mode === "door") {
    mode = mode === "door" ? "entering" : sceneIndex === 1 ? "door" : "play";
    doorFade = 0;
  } else if (mode === "complete") beginChapter(sceneIndex + 1, sceneIndex > 0);
  else if (mode === "caught") {
    loadMap(scene);
    mode = "play";
  } else if (mode === "meeting" && ++lineIndex >= dialogue.length) {
    completeChapter();
    return false;

    // I only run through the hearing lines if Victor has every vote. When the hearing
    // finishes I check the clock once more before choosing the ending, so the verdict
    // cannot override a missed deadline.
  } else if (
    mode === "final" &&
    (voteCount() !== governors.length || ++lineIndex >= hearingDialogue.length)
  ) {
    const supported = voteCount() === governors.length;
    if (!deadline()) {
      ending = supported ? "dean" : "fallen";
      mode = "ending";
      sound(supported ? "fanfare" : "fail");
    }
    return false;
  } else if (["ending", "gameover"].includes(mode)) mode = "menu";
  else if (!["final", "meeting"].includes(mode)) return false;

  // I play a blip for regular menu and dialogue steps that reach this point. The
  // special cases above handle their own cues. Returning false suppresses the browser's default key action.
  sound("blip");
  return false;
}

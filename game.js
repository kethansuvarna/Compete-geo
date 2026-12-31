const COLOURS = ["#d9480f", "#7c3aed", "#0b8a63"];
const TURN = 15, TARGET = 7;
const $ = id => document.getElementById(id);
const norm = s => s.normalize("NFD").toLowerCase().replace(/&/g, "and").replace(/\bst\b\.?/g, "saint").replace(/[^a-z]/g, "").replace(/^the/, "");

const list = [], names = new Map();
for (const [continent, block] of Object.entries(DATA))
  for (const line of block.split("\n")) {
    const [id, name, alt] = line.split("|");
    const c = {id, name, continent};
    list.push(c);
    [name, ...(alt ? alt.split(",") : [])].forEach(n => names.set(norm(n), c));
  }

// Edit distance that counts swapped letters as one mistake
function distance(a, b) {
  const d = [...Array(a.length + 1)].map((_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i-1][j] + 1, d[i][j-1] + 1, d[i-1][j-1] + (a[i-1] !== b[j-1]));
      if (i > 1 && j > 1 && a[i-1] === b[j-2] && a[i-2] === b[j-1]) d[i][j] = Math.min(d[i][j], d[i-2][j-2] + 1);
    }
  return d[a.length][b.length];
}

function match(text) {
  const t = norm(text);
  if (names.has(t)) return names.get(t);
  const max = t.length >= 8 ? 2 : t.length >= 5 ? 1 : 0;
  let best = max + 1, found = new Set();
  for (const [n, c] of names) {
    const d = distance(t, n);
    if (d < best) { best = d; found = new Set([c]); }
    else if (d === best) found.add(c);
  }
  return best <= max && found.size === 1 ? [...found][0] : null;
}

const players = COLOURS.map((colour, i) => ({name: "Player " + (i + 1), colour, score: 0, passed: false, alive: true}));
let turn = 0, starter = 0, continent, bag = [], used = new Set(), playing = false, clock, left, over = false;
const chosen = new Set(), ever = new Set(), shapes = new Map();

const projection = d3.geoNaturalEarth1().fitSize([960, 500], {type: "Sphere"});
const path = d3.geoPath(projection);
const svg = d3.select("#map"), layer = svg.append("g");
let k = 1;
const zoom = d3.zoom().scaleExtent([1, 500]).on("zoom", e => {
  k = e.transform.k;
  layer.attr("transform", e.transform);
  layer.selectAll("circle").attr("r", 3 / k);
});
svg.call(zoom);

fetch("https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-50m.json")
  .then(r => r.json())
  .then(world => {
    const features = topojson.feature(world, world.objects.countries).features;
    for (const f of features) {
      const id = f.properties.name === "Kosovo" ? "983" : f.id;
      const el = layer.append("path").attr("d", path(f));
      if (list.some(c => c.id === id)) shapes.set(id, [...(shapes.get(id) || []), el]);
    }
    for (const [id, at] of Object.entries(DOTS)) {
      const [x, y] = projection(at);
      const el = layer.append("circle").attr("cx", x).attr("cy", y).attr("r", 3);
      shapes.set(id, [...(shapes.get(id) || []), el]);
    }
    loaded = true; checkSetup();
  })
  .catch(() => $("begin").textContent = "Map didn’t load. Refresh to retry");

const say = t => $("status").textContent = t;
const paint = (c, colour) => (shapes.get(c.id) || []).forEach(el => el.style("fill", colour));

function drawPlayers() {
  players.forEach((p, i) => {
    const box = $("players").children[i];
    box.className = "player" + (playing && i === turn ? " turn" : "") + (playing && !p.alive ? " out" : "");
    box.querySelector("b").textContent = p.name;
    box.querySelector("span").textContent = p.score + " pts" + (p.passed ? "" : ", 1 pass");
  });
  $("pass").disabled = !playing || players[turn].passed;
}

let loaded = false, pending;
const checkSetup = () => $("begin").disabled = !(loaded && chosen.size);
const show = id => ["setup", "handover", "play"].forEach(x => $(x).hidden = x !== id);

players.forEach(p => {
  const box = document.createElement("div");
  box.style.setProperty("--c", p.colour);
  box.innerHTML = "<b></b><br><span></span>";
  $("players").append(box);
  const input = document.createElement("input");
  input.maxLength = 12;
  input.placeholder = p.name;
  input.setAttribute("aria-label", p.name + " name");
  input.style.borderColor = p.colour;
  const fallback = p.name;
  input.oninput = () => p.name = input.value.trim() || fallback;
  $("names").append(input);
});

for (const name of Object.keys(DATA)) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = name;
  b.setAttribute("aria-pressed", "false");
  b.onclick = () => {
    chosen.has(name) ? chosen.delete(name) : chosen.add(name);
    b.setAttribute("aria-pressed", chosen.has(name));
    checkSetup();
  };
  $("picks").append(b);
}

// Cover screen: the timer only starts when the next player taps
function handover(news, who, label, action) {
  clearInterval(clock);
  playing = false;
  $("news").textContent = news;
  $("who").textContent = who;
  $("ready").textContent = label;
  pending = action;
  show("handover");
}

function drawContinents() {
  for (const name of Object.keys(DATA)) {
    let el = document.querySelector(`details[data-c="${name}"]`);
    if (!el) {
      el = document.createElement("details");
      el.dataset.c = name;
      el.innerHTML = "<summary><b></b><span></span></summary><p></p>";
      $("continents").append(el);
    }
    const all = list.filter(c => c.continent === name), got = all.filter(c => ever.has(c.id));
    el.querySelector("b").textContent = name;
    el.querySelector("span").textContent = got.length + "/" + all.length;
    el.querySelector("p").textContent = got.map(c => c.name).join(", ") || "None named yet";
  }
}

function startRound() {
  if (!bag.length) bag = d3.shuffle([...chosen]);
  continent = bag.pop();
  used = new Set();
  list.forEach(c => paint(c, null));
  players.forEach(p => p.alive = true);
  turn = starter;
  starter = (starter + 1) % 3;
  passTo("New round: " + continent + ".");
}

function passTo(news) {
  handover(news, "Pass the phone to " + players[turn].name, "Tap to start turn", () => {
    show("play");
    playing = true;
    startTurn(news);
  });
}

function startTurn(note) {
  clearInterval(clock);
  const end = Date.now() + TURN * 1000;
  const tick = () => {
    left = Math.ceil((end - Date.now()) / 1000);
    if (left <= 0) return knockOut("ran out of time");
    say(`${note} ${players[turn].name}, name a country in ${continent}. ${left}s`);
  };
  drawPlayers();
  $("guess").value = "";
  $("guess").disabled = false;
  $("guess").focus();
  tick();
  if (playing) clock = setInterval(tick, 250);
}

function next(note) {
  do turn = (turn + 1) % 3; while (!players[turn].alive);
  passTo(note);
}

function knockOut(why) {
  const p = players[turn], note = `${p.name} ${why} and is out.`;
  p.alive = false;
  const alive = players.filter(q => q.alive);
  if (alive.length > 1) return next(note);
  alive[0].score += 2;
  p.score += 1;
  endRound(`${note} ${alive[0].name} wins the round.`);
}

function endRound(note) {
  const top = Math.max(...players.map(p => p.score));
  const leaders = players.filter(p => p.score === top);
  over = top >= TARGET && leaders.length === 1;
  const scores = players.map(p => p.name + " " + p.score).join(", ");
  handover(`${note} Scores: ${scores}.`,
    over ? leaders[0].name + " wins the game!" : "Round over",
    over ? "New game" : "Next round",
    over ? () => show("setup") : startRound);
}

$("form").onsubmit = e => {
  e.preventDefault();
  if (!playing || !$("guess").value.trim()) return;
  const c = match($("guess").value);
  if (!c) return say(`Not recognised. Try again, ${players[turn].name}. ${left}s`);
  if (c.continent !== continent) return knockOut(`said ${c.name}, which isn’t in ${continent},`);
  if (used.has(c.id)) return knockOut(`repeated ${c.name}`);
  used.add(c.id);
  ever.add(c.id);
  paint(c, players[turn].colour);
  drawContinents();
  if (list.filter(x => x.continent === continent).every(x => used.has(x.id))) {
    players.filter(p => p.alive).forEach(p => p.score += 2);
    return endRound("Every country named! Survivors get 2 points.");
  }
  next(c.name + " ✓");
};
$("ready").onclick = () => pending();
$("begin").onclick = () => {
  players.forEach(p => { p.score = 0; p.passed = false; });
  ever.clear();
  bag = [];
  starter = 0;
  drawContinents();
  startRound();
};
$("pass").onclick = () => {
  players[turn].passed = true;
  next(players[turn].name + " passed.");
};
drawPlayers();
drawContinents();

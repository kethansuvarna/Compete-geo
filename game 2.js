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


// Area shown for each continent: west, south, east, north
const BOXES = {"Africa":[-26,-36,60,38], "Asia":[26,-11,150,56], "Europe":[-25,34,50,72], "North America":[-168,7,-52,74],
  "South America":[-83,-56,-34,13], "Oceania":[112,-47,210,20]};
let continent = "Europe", count = 3, seconds = 20;
let gap, players, turn, used, clock, left, world, projection, path;

const show = id => ["setup", "handover", "entry", "reveal", "end"].forEach(x => $(x).hidden = x !== id);

function dial(id, options, value, label, set) {
  for (const o of options) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label(o);
    b.setAttribute("aria-pressed", o === value);
    b.onclick = () => {
      [...$(id).children].forEach(x => x.setAttribute("aria-pressed", x === b));
      set(o);
    };
    $(id).append(b);
  }
}
dial("continent", Object.keys(DATA), continent, o => o, v => continent = v);
dial("count", [2, 3, 4, 5, 6, 7, 8], count, o => o, v => { count = v; showNames(); });

for (let i = 1; i <= 8; i++) {
  const input = document.createElement("input");
  input.maxLength = 14;
  input.placeholder = "Player " + i;
  input.setAttribute("aria-label", "Player " + i + " name");
  $("names").append(input);
}
function showNames() {
  [...$("names").children].forEach((x, i) => x.hidden = i >= count);
}
showNames();
dial("seconds", [10, 15, 20, 30, 45], seconds, o => o + "s", v => seconds = v);

fetch("https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-50m.json")
  .then(r => r.json())
  .then(data => {
    world = topojson.feature(data, data.objects.countries).features;
    $("begin").disabled = false;
    $("begin").textContent = "Start game";
  })
  .catch(() => $("begin").textContent = "Map didn’t load. Refresh to retry");

const idOf = f => f.properties.name === "Kosovo" ? "983" : f.id;

function setProjection() {
  const [w, s, e, n] = BOXES[continent], points = [];
  for (let i = 0; i <= 10; i++) {
    const x = w + (e - w) * i / 10, y = s + (n - s) * i / 10;
    points.push([x, s], [x, n], [w, y], [e, y]);
  }
  projection = d3.geoEqualEarth().rotate([-(w + e) / 2, 0])
    .fitExtent([[10, 10], [390, 390]], {type: "MultiPoint", coordinates: points});
  path = d3.geoPath(projection);
}

// Draws every named country, with the newest one in bright gold
function drawMap(newest) {
  const svg = d3.select("#map");
  svg.selectAll("*").remove();
  const colour = id => id === newest ? "#ffd84d" : used.has(id) ? "#b8860b" : "#fdf6e3";
  for (const f of world) svg.append("path").attr("d", path(f)).attr("fill", colour(idOf(f)));
  for (const [id, at] of Object.entries(DOTS)) {
    if (list.find(c => c.id === id).continent !== continent) continue;
    const [x, y] = projection(at);
    svg.append("circle").attr("cx", x).attr("cy", y).attr("r", used.has(id) ? 5 : 2).attr("fill", colour(id));
  }
  // Ring the newest country if it is too small to spot
  const f = world.find(f => idOf(f) === newest);
  const box = f && path.bounds(f);
  const small = box && box[1][0] - box[0][0] < 16 && box[1][1] - box[0][1] < 16;
  const at = small ? path.centroid(f) : !f && DOTS[newest] ? projection(DOTS[newest]) : null;
  if (at) svg.append("circle").attr("class", "ring").attr("cx", at[0]).attr("cy", at[1]).attr("r", 14);
}

const alive = () => players.filter(p => p.alive);
const total = () => list.filter(c => c.continent === continent).length;

function handover(news) {
  const p = players[turn];
  $("news").textContent = news;
  $("who").textContent = "Pass to " + p.name;
  $("limit").textContent = "You’ll have " + seconds + " seconds";
  show("handover");
  // 5 second gap: Continue unlocks when the countdown ends
  const end = Date.now() + 5000;
  const tick = () => {
    const s = Math.max(Math.ceil((end - Date.now()) / 1000), 0);
    $("countdown").textContent = s || "Go!";
    $("ready").disabled = s > 0;
    if (!s) clearInterval(gap);
  };
  clearInterval(gap);
  gap = setInterval(tick, 200);
  tick();
}

function startTurn() {
  show("entry");
  $("confirm").hidden = true;
  $("turn").textContent = players[turn].name + ", name a country in";
  $("where").textContent = continent;
  $("warn").textContent = "";
  $("guess").value = "";
  $("pass").disabled = players[turn].passed;
  $("pass").textContent = players[turn].passed ? "Pass used" : "Pass";
  $("guess").focus();
  const end = Date.now() + seconds * 1000;
  const tick = () => {
    left = Math.ceil((end - Date.now()) / 1000);
    $("timer").textContent = Math.max(left, 0);
    if (left <= 0) knockOut("ran out of time");
  };
  clearInterval(clock);
  clock = setInterval(tick, 200);
  tick();
}

function next(news) {
  do turn = (turn + 1) % players.length; while (!players[turn].alive);
  handover(news);
}

function finish(title, news) {
  clearInterval(clock);
  $("winner").textContent = title;
  $("summary").textContent = news + " " + used.size + " of " + total() + " countries named.";
  show("end");
}

function knockOut(why) {
  clearInterval(clock);
  const p = players[turn];
  p.alive = false;
  const news = p.name + " " + why + " and is out.";
  if (alive().length === 1) return finish(alive()[0].name + " wins!", news);
  next(news);
}

$("begin").onclick = () => {
  players = Array.from({length: count}, (_, i) => ({name: $("names").children[i].value.trim() || "Player " + (i + 1), alive: true, passed: false}));
  turn = 0;
  used = new Set();
  setProjection();
  handover(continent + ". One life each.");
};
$("ready").onclick = startTurn;
$("form").onsubmit = e => {
  e.preventDefault();
  if ($("entry").hidden || !$("guess").value.trim()) return;
  if (Math.ceil(left) <= 0) return;
  const c = match($("guess").value);
  if (!c) return $("warn").textContent = "Not recognised. Check the spelling.";
  if (c.continent !== continent) return knockOut("said " + c.name + ", which isn’t in " + continent + ",");
  if (used.has(c.id)) return knockOut("repeated " + c.name);
  clearInterval(clock);
  $("guess").blur();
  used.add(c.id);
  show("reveal");
  $("named").textContent = c.name;
  $("tally").textContent = used.size + " of " + total();
  drawMap(c.id);
  setTimeout(() => {
    if (used.size < total()) return next("");
    finish("Survivors win!", "Every country was named.");
  }, 1500);
};
$("pass").onclick = () => {
  clearInterval(clock);
  players[turn].passed = true;
  next(players[turn].name + " passed.");
};
$("giveup").onclick = () => $("confirm").hidden = false;
$("no").onclick = () => { $("confirm").hidden = true; $("guess").focus(); };
$("yes").onclick = () => knockOut("gave up");
$("again").onclick = () => show("setup");

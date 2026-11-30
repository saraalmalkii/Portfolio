function runPriority(procs) {
  const ps = cloneProcs(procs);
  const tl = []; let t = 0, done = 0;
  while (done < ps.length) {
    const ready = ps.filter(p => p.remaining > 0 && p.arrival <= t)
      .sort((a, b) => a.priority - b.priority || a.arrival - b.arrival || a.order - b.order);
    if (!ready.length) {
      const next = Math.min(...ps.filter(p => p.remaining > 0).map(p => p.arrival));
      pushBlock(tl, "IDLE", t, next, []); t = next; continue;
    }
    const p = ready[0];
    pushBlock(tl, p.pid, t, t + p.burst, ready.slice(1).map(x => x.pid));
    t += p.burst; p.remaining = 0; done++;
  }
  return tl;
}

function cloneProcs(procs) {
  return procs.map((p, i) => ({ pid: p.pid, arrival: +p.arrival, burst: +p.burst, priority: +(p.priority ?? 1), remaining: +p.burst, order: i }));
}

function pushBlock(tl, pid, start, end, queue) {
  tl.push({ pid, start, end, queue: [...queue] });
}

function runFCFS(procs) {
  const ps = cloneProcs(procs).sort((a, b) => a.arrival - b.arrival || a.order - b.order);
  const tl = []; let t = 0;
  ps.forEach((p, i) => {
    if (t < p.arrival) { pushBlock(tl, "IDLE", t, p.arrival, []); t = p.arrival; }
    const q = ps.slice(i + 1).filter(x => x.arrival <= t).map(x => x.pid);
    pushBlock(tl, p.pid, t, t + p.burst, q);
    t += p.burst;
  });
  return tl;
}

function runSJF(procs) {
  const ps = cloneProcs(procs);
  const tl = []; let t = 0, done = 0;
  while (done < ps.length) {
    const ready = ps.filter(p => p.remaining > 0 && p.arrival <= t)
      .sort((a, b) => a.burst - b.burst || a.arrival - b.arrival || a.order - b.order);
    if (!ready.length) {
      const next = Math.min(...ps.filter(p => p.remaining > 0).map(p => p.arrival));
      pushBlock(tl, "IDLE", t, next, []); t = next; continue;
    }
    const p = ready[0];
    pushBlock(tl, p.pid, t, t + p.burst, ready.slice(1).map(x => x.pid));
    t += p.burst; p.remaining = 0; done++;
  }
  return tl;
}

function runRR(procs, quantum) {
  const ps = cloneProcs(procs).sort((a, b) => a.arrival - b.arrival || a.order - b.order);
  const tl = [], queue = [];
  let t = 0, next = 0, done = 0;
  const admit = () => { while (next < ps.length && ps[next].arrival <= t) queue.push(ps[next++]); };
  admit();
  while (done < ps.length) {
    if (!queue.length) {
      pushBlock(tl, "IDLE", t, ps[next].arrival, []);
      t = ps[next].arrival; admit(); continue;
    }
    const p = queue.shift();
    const run = Math.min(quantum, p.remaining);
    pushBlock(tl, p.pid, t, t + run, queue.map(x => x.pid));
    t += run; p.remaining -= run;
    admit();
    if (p.remaining > 0) queue.push(p); else done++;
  }
  return tl;
}

function computeMetrics(procs, timeline) {
  const rows = procs.map(p => {
    const finish = Math.max(...timeline.filter(b => b.pid === p.pid).map(b => b.end));
    const turnaround = finish - p.arrival;
    return { pid: p.pid, arrival: +p.arrival, burst: +p.burst, finish, turnaround, waiting: turnaround - p.burst };
  });
  const avg = k => rows.reduce((s, r) => s + r[k], 0) / rows.length;
  return { rows, avgWaiting: avg("waiting"), avgTurnaround: avg("turnaround") };
}

const $ = id => document.getElementById(id);
const UNIT = 36;

let procs = [
  { pid: "P1", arrival: 0, burst: 5, priority: 3 },
  { pid: "P2", arrival: 1, burst: 3, priority: 1 },
  { pid: "P3", arrival: 2, burst: 1, priority: 2 }
];
let timeline = [], metrics = null, total = 0, cur = 0, timer = null, counter = 4;

function color(pid) {
  if (pid === "IDLE") return "#9aa3af";
  const i = procs.findIndex(p => p.pid === pid);
  return "hsl(" + ((300 + (i * 23) % 80) % 360) + " 60% 45%)";
}

function renderInputs() {
  const tb = $("procTable").tBodies[0];
  tb.innerHTML = "";
  procs.forEach((p, i) => {
    tb.innerHTML +=
      `<tr><td>${p.pid}</td>
       <td><input type="number" min="0" value="${p.arrival}" data-i="${i}" data-k="arrival"></td>
       <td><input type="number" min="1" value="${p.burst}" data-i="${i}" data-k="burst"></td>
       <td><input type="number" min="1" value="${p.priority ?? 1}" data-i="${i}" data-k="priority"></td>
       <td><button class="del" data-del="${i}">x</button></td></tr>`;
  });
}

function validate() {
  if (!procs.length) return "Add at least one process.";
  for (const p of procs) {
    if (!Number.isInteger(+p.arrival) || +p.arrival < 0) return "Arrival must be an integer >= 0.";
    if (!Number.isInteger(+p.burst) || +p.burst < 1) return "Burst must be an integer >= 1.";
    if (!Number.isInteger(+(p.priority ?? 1)) || +(p.priority ?? 1) < 1) return "Priority must be an integer >= 1.";
  }
  if ($("algo").value === "RR" && !(+$("quantum").value >= 1)) return "Quantum must be >= 1.";
  return "";
}

function compute() {
  pause();
  const err = validate();
  $("error").textContent = err;
  cur = 0;
  if (err) { timeline = []; metrics = null; total = 0; render(); return; }
  const a = $("algo").value;
  timeline = a === "FCFS" ? runFCFS(procs) : a === "SJF" ? runSJF(procs) : a === "PR" ? runPriority(procs) : runRR(procs, +$("quantum").value);
  metrics = computeMetrics(procs, timeline);
  total = timeline[timeline.length - 1].end;
  render();
}

function renderGantt() {
  const g = $("gantt");
  g.innerHTML = "";
  timeline.forEach(b => {
    if (cur <= b.start) return;
    const w = (Math.min(b.end, cur) - b.start) * UNIT;
    g.innerHTML += `<div class="cell" style="width:${w}px">
      <div class="block" style="background:${color(b.pid)}">${b.pid}</div>
      <div class="tick">${b.start}</div></div>`;
  });
}

function renderQueue() {
  const q = $("queue");
  q.innerHTML = "";
  const blk = timeline.find(b => b.start <= cur && cur < b.end);
  let names = [], running = "-";
  if (blk) {
    running = blk.pid;
    const finish = {};
    metrics.rows.forEach(r => finish[r.pid] = r.finish);
    names = blk.queue.filter(n => procs.find(p => p.pid === n).arrival <= cur);
    procs.forEach(p => {
      if (p.arrival <= cur && finish[p.pid] > cur && p.pid !== running && !names.includes(p.pid)) names.push(p.pid);
    });
  }
  $("runLbl").textContent = running;
  if (!names.length) q.textContent = "(empty)";
  names.forEach(n => { q.innerHTML += `<span class="chip" style="background:${color(n)}">${n}</span>`; });
}

function renderResults() {
  const tb = $("results").tBodies[0];
  tb.innerHTML = "";
  $("avgs").textContent = "";
  if (!metrics || cur < total) return;
  metrics.rows.forEach(r => {
    tb.innerHTML += `<tr><td>${r.pid}</td><td>${r.arrival}</td><td>${r.burst}</td><td>${r.priority ?? 1}</td><td>${r.finish}</td><td>${r.turnaround}</td><td>${r.waiting}</td></tr>`;
  });
  $("avgs").textContent = `Avg Waiting = ${metrics.avgWaiting.toFixed(2)}  |  Avg Turnaround = ${metrics.avgTurnaround.toFixed(2)}`;
}

function render() {
  $("timeLbl").textContent = cur;
  $("totalLbl").textContent = total;
  $("qWrap").style.display = $("algo").value === "RR" ? "flex" : "none";
  renderGantt(); renderQueue(); renderResults();
}

function step() { if (cur < total) { cur++; render(); } else pause(); }
function play() {
  if (timer || !total) return;
  if (cur >= total) cur = 0;
  $("playBtn").textContent = "Pause";
  timer = setInterval(step, 1100 - $("speed").value * 100);
}
function pause() { clearInterval(timer); timer = null; $("playBtn").textContent = "Play"; }

$("procTable").addEventListener("change", e => {
  if (e.target.dataset.i === undefined) return;
  procs[e.target.dataset.i][e.target.dataset.k] = e.target.value;
  compute();
});
$("procTable").addEventListener("click", e => {
  if (e.target.dataset.del === undefined) return;
  procs.splice(+e.target.dataset.del, 1);
  renderInputs(); compute();
});
$("addBtn").onclick = () => { procs.push({ pid: "P" + counter++, arrival: 0, burst: 1, priority: 1 }); renderInputs(); compute(); };
$("algo").onchange = compute;
$("quantum").onchange = compute;
$("speed").oninput = () => { if (timer) { pause(); play(); } };
$("stepBtn").onclick = () => { pause(); step(); };
$("playBtn").onclick = () => timer ? pause() : play();
$("resetBtn").onclick = () => { pause(); cur = 0; render(); };

renderInputs();
compute();

(function () {
  const root = document.documentElement;
  const btn = document.getElementById("themeBtn");
  function isDark() {
    const t = root.getAttribute("data-theme");
    if (t) return t === "dark";
    return window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches;
  }
  function label() { btn.textContent = isDark() ? "الوضع الفاتح ☀️" : "الوضع الداكن 🌙"; }
  try { const saved = localStorage.getItem("theme"); if (saved) root.setAttribute("data-theme", saved); } catch (e) {}
  label();
  btn.addEventListener("click", function () {
    const next = isDark() ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch (e) {}
    label();
  });
})();

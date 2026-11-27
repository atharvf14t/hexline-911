(() => {
  const HOLDS = [0.9, 0.5, 0.35, 0.55, 0.5, 0.5, 0.35, 0.45, 0.6, 0.5, 0.4, 0.45, 0.5, 0.45, 0.5, 0.6, 0.5, 0.35, 0.5, 1.2];
  const MOVES = [1.5, 1.4, 1.4, 1.2, 1.3, 1.2, 1.3, 1.5, 1.3, 1.2, 1.3, 1.3, 1.2, 1.3, 1.3, 1.3, 1.1, 1.4, 1.4];
  const STOPS = [0, 60, 120, 180, 240, 300, 360, 420, 479, 539, 577, 637, 697, 757, 817, 877, 912, 936, 950, 1010];
  const FRAME_COUNT = 1011;
  const PLAY_FPS = 18;
  const LAST = HOLDS.length - 1;

  const SEGMENTS = [];
  HOLDS.forEach((len, i) => {
    SEGMENTS.push({ kind: "hold", k: i, len });
    if (i < MOVES.length) SEGMENTS.push({ kind: "move", k: i, len: MOVES[i] });
  });
  const TOTAL = SEGMENTS.reduce((sum, seg) => sum + seg.len, 0);

  const CAPTIONS = [
    null,
    { k: "01 · Arrival", t: "Bone stock. 443 hp.", d: "A 992 Carrera S rolls in after dark. It won't leave the same car." },
    null,
    { k: "02 · Intake", t: "Under the hex.", d: "Every build starts with a full inspection on the lift bay." },
    { k: "Stage 0", t: "Factory iron. Factory red.", d: "Good brakes. We build great ones." },
    { k: "03 · Lift", t: "Up on the two-post.", d: "Arms on the factory jack points. Three techs, one car." },
    null,
    { k: "04 · Brakes", t: "Off with the stock.", d: "Wheel off, factory rotor and caliper out." },
    { k: "Carbon ceramic", t: "420 mm. *10 pistons.*", d: "A bigger rotor needs a bigger caliper, so both go on together, torqued to spec.", cta: ["Try Brake Studio", "brakes"] },
    { k: "05 · Wheels", t: "Forged. Gloss black.", d: "Less unsprung weight, sharper turn-in." },
    { k: "Torque check", t: "Every bolt by hand.", d: "Torque wrench, star pattern, twice." },
    { k: "06 · Exhaust", t: "Factory exhaust out.", d: "Dropped on the jack from under the flat-six." },
    { k: "Titanium in", t: "Full titanium. *Heat-blued.*", d: "TIG-welded cat-back, lighter than the steel it replaces." },
    null,
    { k: "07 · Dyno", t: "Strapped to the rollers.", d: "Rear wheels on the drum, cooling fan at the nose." },
    { k: "08 · Tune", t: "Tuned live. From the driver's seat.", d: "Laptop on the wheel, cable in the port, map by map.", cta: ["Open Tune Lab", "tune"] },
    { k: "Proven", t: "Stage 2. *~580 hp.*", d: "Measured on the rollers before it ever sees the street." },
    null,
    { k: "09 · Street", t: "Then, the roll race.", d: "Closed course. Professional driver.", legal: "Closed course · professional driver · do not attempt on public roads" },
    { k: "Built here", t: "One car length clear.", cta: ["Book your build", "book"] },
  ];

  const BRAKES = {
    stock: { label: "Factory iron", pick: "Factory iron (keep)" },
    yellow: { label: "Ceramic · Yellow", pick: "Carbon ceramic · Yellow" },
    black: { label: "Ceramic · Black", pick: "Carbon ceramic · Black" },
    red: { label: "Ceramic · Red", pick: "Carbon ceramic · Red" },
  };
  const WHEELS = {
    black: "Gloss Black",
    gunmetal: "Gloss Gunmetal",
    bronze: "Satin Bronze",
    silver: "Polished Silver",
  };
  const STAGES = [
    { n: 0, label: "Stock", hp: 443, tq: 390, sixty: "3.3", parts: "Factory" },
    { n: 1, label: "Stage 1", hp: 520, tq: 470, sixty: "3.0", parts: "ECU flash" },
    { n: 2, label: "Stage 2", hp: 580, tq: 530, sixty: "2.8", parts: "Flash + downpipes + titanium exhaust + intake" },
    { n: 3, label: "Stage 3", hp: 700, tq: 620, sixty: "2.6", parts: "Hybrid turbos + intercoolers + fuel" },
  ];

  const smoothstep = (t) => t * t * (3 - 2 * t);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const fade = (a, b) => clamp(1 - Math.abs(a - b) / 0.28);

  const section = document.getElementById("top");
  const canvas = document.getElementById("hero-canvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const titleEl = document.getElementById("hero-title");
  const captionRoot = document.getElementById("captions");
  const sheet = document.getElementById("build-sheet");
  const bars = document.getElementById("chapter-bars");
  const watchMini = document.getElementById("watch-mini");
  const progressEl = document.getElementById("load-progress");
  const takeover = document.getElementById("takeover");

  section.style.height = `${(TOTAL + 1) * 100}vh`;

  const captionEls = CAPTIONS.map((cap, index) => {
    if (!cap) return null;
    const el = document.createElement("div");
    el.className = "caption";
    el.style.opacity = "0";
    el.style.pointerEvents = "none";
    const k = document.createElement("p");
    k.className = "spec over volt";
    k.textContent = cap.k;
    const h = document.createElement("h2");
    h.className = "display over";
    cap.t.split("*").forEach((part, i) => {
      if (i % 2) {
        const em = document.createElement("em");
        em.textContent = part;
        h.append(em);
      } else h.append(part);
    });
    el.append(k, h);
    if (cap.d) {
      const p = document.createElement("p");
      p.className = "body over";
      p.textContent = cap.d;
      el.append(p);
    }
    if (cap.legal) {
      const p = document.createElement("p");
      p.className = "spec s9 over legal";
      p.textContent = cap.legal;
      el.append(p);
    }
    if (cap.cta) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "btn spec";
      b.textContent = `${cap.cta[0]} ↓`;
      b.addEventListener("click", () => jump(cap.cta[1]));
      el.append(b);
    }
    captionRoot.append(el);
    return el;
  });

  const frames = new Array(FRAME_COUNT);
  let loaded = 0;
  let shownPercent = -1;
  const queue = loadOrder(FRAME_COUNT, STOPS);
  let inflight = 0;

  function loadOrder(count, stops) {
    const seen = new Set(stops);
    const order = stops.slice();
    for (const step of [8, 4, 2, 1]) {
      for (let i = 0; i < count; i += step) {
        if (!seen.has(i)) {
          seen.add(i);
          order.push(i);
        }
      }
    }
    return order;
  }

  function pump() {
    while (inflight < 6 && queue.length) {
      const index = queue.shift();
      inflight += 1;
      const img = new Image();
      img.decoding = "async";
      const done = (ok) => {
        frames[index] = ok ? img : null;
        loaded += 1;
        inflight -= 1;
        const pct = Math.round((loaded / FRAME_COUNT) * 100);
        if (pct !== shownPercent && pct > 0 && pct < 100) {
          shownPercent = pct;
          progressEl.hidden = false;
          progressEl.textContent = `${pct}%`;
        }
        if (loaded === FRAME_COUNT) progressEl.hidden = true;
        pump();
      };
      img.onload = () => done(true);
      img.onerror = () => done(false);
      img.src = `build/hero/lg/${String(index + 1).padStart(4, "0")}.jpg`;
    }
  }
  pump();

  let metrics = measure();
  let chapter = 0;
  let textPos = 0;
  let targetFrame = 0;
  let shownFrame = 0;
  let drawn = -1;
  let drawnImg = null;
  let playing = null;
  let lastDecode = -99;
  let prevTarget = 0;
  let cancelPlayback = null;
  let lastW = window.innerWidth;
  let lastH = window.innerHeight;

  function measure() {
    const top = section.getBoundingClientRect().top + window.scrollY;
    const height = section.offsetHeight;
    return { top, height, unit: height / (TOTAL + 1) };
  }

  function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    const cap = 1 / Math.max(canvas.clientWidth / 1440, canvas.clientHeight / 810);
    const scale = Math.min(dpr, cap);
    const w = Math.max(1, Math.round(canvas.clientWidth * scale));
    const h = Math.max(1, Math.round(canvas.clientHeight * scale));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      drawn = -1;
      drawnImg = null;
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
  }

  function posFromUnits(units) {
    let cursor = 0;
    for (const seg of SEGMENTS) {
      if (units <= cursor + seg.len) {
        if (seg.kind === "hold") return seg.k;
        return seg.k + smoothstep((units - cursor) / seg.len);
      }
      cursor += seg.len;
    }
    return LAST;
  }

  function unitsFromPos(pos) {
    const chapterIndex = Math.min(Math.floor(pos), LAST);
    let cursor = 0;
    for (const seg of SEGMENTS) {
      if (seg.kind === "hold" && seg.k === chapterIndex && pos === chapterIndex) {
        return cursor + seg.len * 0.5;
      }
      if (seg.kind === "move" && seg.k === chapterIndex) {
        const target = pos - chapterIndex;
        let lo = 0;
        let hi = 1;
        for (let i = 0; i < 24; i += 1) {
          const mid = (lo + hi) / 2;
          if (smoothstep(mid) < target) lo = mid;
          else hi = mid;
        }
        return cursor + seg.len * lo;
      }
      cursor += seg.len;
    }
    return TOTAL;
  }

  function frameFromPos(pos) {
    const i = Math.min(Math.floor(pos), STOPS.length - 2);
    return STOPS[i] + (STOPS[i + 1] - STOPS[i]) * (pos - i);
  }

  function posFromFrame(frame) {
    let s = 0;
    while (s < STOPS.length - 2 && frame >= STOPS[s + 1]) s += 1;
    return Math.min(LAST, s + (frame - STOPS[s]) / Math.max(1, STOPS[s + 1] - STOPS[s]));
  }

  function textFromPos(pos) {
    const base = Math.floor(pos);
    const frac = pos - base;
    return frac < 0.7 ? base : base + smoothstep((frac - 0.7) / 0.3);
  }

  function nearest(index) {
    if (frames[index]) return frames[index];
    for (let d = 1; d < frames.length; d += 1) {
      if (frames[index - d]) return frames[index - d];
      if (frames[index + d]) return frames[index + d];
    }
    return null;
  }

  function draw(frameValue) {
    const index = Math.floor(frameValue);
    const rounded = Math.round(frameValue);
    const base = nearest(index);
    if (!base) return;
    const next = frameValue - index > 0.5 && index + 1 < FRAME_COUNT ? frames[index + 1] : null;
    const img = next || base;
    if (img === drawnImg && rounded === drawn) return;
    const iw = img.naturalWidth || 1440;
    const ih = img.naturalHeight || 810;
    const scale = Math.max(canvas.width / iw, canvas.height / ih);
    const w = iw * scale;
    const h = ih * scale;
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#07090c";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
    drawn = rounded;
    drawnImg = img;
  }

  function renderOverlay() {
    const titleFade = fade(textPos, 0);
    titleEl.style.opacity = String(titleFade);
    titleEl.style.transform = `translateY(${-(1 - titleFade) * 24}px)`;
    titleEl.style.pointerEvents = titleFade > 0.5 ? "auto" : "none";

    captionEls.forEach((el, index) => {
      if (!el) return;
      const amount = fade(textPos, index);
      const visible = amount > 0.02;
      el.hidden = !visible;
      if (!visible) return;
      el.style.opacity = String(amount);
      el.style.transform = `translateY(${(1 - amount) * 18}px)`;
      el.style.pointerEvents = amount > 0.6 ? "auto" : "none";
    });

    const dim = chapter > 16.5 ? 0.85 : 1;
    sheet.style.opacity = String((1 - titleFade) * dim);
    bars.style.opacity = String(1 - titleFade);
    watchMini.hidden = playing || titleFade >= 0.5;

    const rows = {
      brakes: [chapter >= 7.6 ? "Carbon ceramic 420" : "Iron 350", chapter >= 7.6],
      wheels: [chapter >= 8.6 ? "Forged · gloss black" : "Factory 20/21", chapter >= 8.6],
      exhaust: [chapter >= 11.6 ? "Titanium cat-back" : "Factory steel", chapter >= 11.6],
      tune: [chapter >= 15 ? "Stage 2" : "Factory", chapter >= 15],
    };
    for (const [key, [label, on]] of Object.entries(rows)) {
      const val = sheet.querySelector(`[data-val="${key}"]`);
      const dot = sheet.querySelector(`[data-dot="${key}"]`);
      if (val.textContent !== label) val.textContent = label;
      val.style.color = on ? "var(--paper)" : "color-mix(in srgb, var(--paper) 60%, transparent)";
      dot.classList.toggle("on", on);
    }
    const hp = Math.round(443 + 137 * clamp((chapter - 15) / 1));
    const hpEl = document.getElementById("sheet-hp");
    if (hpEl.textContent !== String(hp)) hpEl.textContent = String(hp);

    bars.querySelectorAll(".bar").forEach((bar) => {
      const a = Number(bar.dataset.a);
      const b = Number(bar.dataset.b);
      const label = bar.querySelector("p");
      label.style.color = chapter >= a && chapter <= b + 0.5
        ? "var(--paper)"
        : "color-mix(in srgb, var(--paper) 40%, transparent)";
      bar.querySelector(".fill").style.width = `${100 * clamp((chapter - a) / (b - a))}%`;
    });
    takeover.hidden = !playing;
  }

  function stopPlayback() {
    playing = null;
    if (cancelPlayback) {
      cancelPlayback();
      cancelPlayback = null;
    }
  }

  function startPlayback() {
    const start = Math.round(Math.max(0, shownFrame));
    playing = { f: start >= FRAME_COUNT - 2 ? 0 : start };
    takeover.hidden = false;
    const armedAt = performance.now();
    const onIntent = (event) => {
      if (event.type === "wheel" && (performance.now() - armedAt < 900 || Math.abs(event.deltaY) < 6)) return;
      stopPlayback();
    };
    window.addEventListener("wheel", onIntent, { passive: true });
    window.addEventListener("touchstart", onIntent, { passive: true });
    window.addEventListener("keydown", onIntent);
    cancelPlayback = () => {
      window.removeEventListener("wheel", onIntent);
      window.removeEventListener("touchstart", onIntent);
      window.removeEventListener("keydown", onIntent);
    };
  }

  document.getElementById("watch").addEventListener("click", startPlayback);
  watchMini.addEventListener("click", startPlayback);

  let lastTime = 0;
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = lastTime ? Math.min(64, now - lastTime) : 16.7;
    lastTime = now;
    const y = window.scrollY;
    const view = window.innerHeight;
    const visible = y + view > metrics.top && y < metrics.top + metrics.height;

    if (playing) {
      playing.f = Math.min(FRAME_COUNT - 1, playing.f + (dt / 1000) * PLAY_FPS);
      targetFrame = playing.f;
      shownFrame = playing.f;
      const pos = posFromFrame(playing.f);
      if (Math.abs(pos - chapter) > 0.0015) chapter = pos;
      textPos = textFromPos(pos);
      const dest = metrics.top + unitsFromPos(pos) * metrics.unit;
      window.scrollTo(0, dest);
      if (playing.f >= FRAME_COUNT - 1) stopPlayback();
    } else {
      const units = clamp((y - metrics.top) / metrics.unit, 0, TOTAL);
      const pos = posFromUnits(units);
      if (Math.abs(pos - chapter) > 0.003) chapter = pos;
      textPos = chapter;
      targetFrame = frameFromPos(chapter);
      const ease = 1 - Math.exp(-dt / 28);
      shownFrame += (targetFrame - shownFrame) * ease;
      if (Math.abs(targetFrame - shownFrame) < 0.002) shownFrame = targetFrame;
    }

    const roundedTarget = Math.round(targetFrame);
    if (Math.abs(roundedTarget - lastDecode) >= 3) {
      const dir = targetFrame >= prevTarget ? 1 : -1;
      lastDecode = roundedTarget;
      for (let i = -6; i <= 18; i += 1) {
        const img = frames[roundedTarget + i * dir];
        if (img && img.decode) img.decode().catch(() => {});
      }
    }
    prevTarget = targetFrame;

    if (visible || playing) draw(clamp(shownFrame, 0, FRAME_COUNT - 1));
    renderOverlay();
  }

  function onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (w === lastW && Math.abs(h - lastH) < 120) return;
    lastW = w;
    lastH = h;
    metrics = measure();
    resizeCanvas();
  }
  window.addEventListener("resize", onResize);
  window.addEventListener("load", () => { metrics = measure(); });
  if (document.fonts) document.fonts.ready.then(() => { metrics = measure(); });
  resizeCanvas();
  const params = new URLSearchParams(location.search);
  const deep = parseFloat(params.get("p") ?? "");
  requestAnimationFrame((now) => {
    resizeCanvas();
    metrics = measure();
    if (!Number.isNaN(deep)) {
      window.scrollTo(0, metrics.top + clamp(deep, 0, 1) * TOTAL * metrics.unit);
    }
    tick(now);
  });

  function jump(id) {
    const el = document.getElementById(id);
    if (!el) return;
    stopPlayback();
    window.scrollTo({ top: id === "top" ? 0 : el.offsetTop, behavior: "smooth" });
  }
  document.querySelectorAll("[data-jump]").forEach((btn) => {
    btn.addEventListener("click", () => jump(btn.dataset.jump));
  });
  document.querySelector(".logo").addEventListener("click", (event) => {
    event.preventDefault();
    jump("top");
  });

  const build = {
    brake: BRAKES.yellow.pick,
    wheel: WHEELS.black,
    stage: 2,
  };

  function syncBook() {
    const stage = STAGES[build.stage];
    document.getElementById("book-brakes").textContent = build.brake;
    document.getElementById("book-wheels").textContent = `Forged · ${build.wheel}`;
    document.getElementById("book-tune").textContent = `${stage.label} · ${stage.hp} hp`;
  }

  function selectPlate(plate, id) {
    plate.querySelectorAll("img").forEach((img) => {
      const on = img.dataset.id === id;
      img.style.opacity = on ? "1" : "0";
      img.alt = on ? img.dataset.label || img.alt : "";
      img.setAttribute("aria-hidden", on ? "false" : "true");
    });
  }

  const brakePlate = document.getElementById("brake-plate");
  brakePlate.querySelectorAll("img").forEach((img) => {
    img.dataset.label = `Front hub with ${BRAKES[img.dataset.id].label} brakes`;
  });
  document.querySelectorAll("[data-brake]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.brake;
      document.querySelectorAll("[data-brake]").forEach((el) => {
        el.setAttribute("aria-checked", el === btn ? "true" : "false");
      });
      selectPlate(brakePlate, id);
      build.brake = BRAKES[id].pick;
      syncBook();
    });
  });

  const wheelPlate = document.getElementById("wheel-plate");
  wheelPlate.querySelectorAll("img").forEach((img) => {
    img.dataset.label = `911 side profile on ${WHEELS[img.dataset.id]} forged wheels`;
  });
  document.querySelectorAll("[data-wheel]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.wheel;
      document.querySelectorAll("[data-wheel]").forEach((el) => {
        el.setAttribute("aria-checked", el === btn ? "true" : "false");
      });
      selectPlate(wheelPlate, id);
      build.wheel = WHEELS[id];
      syncBook();
    });
  });

  const RPMS = Array.from({ length: 56 }, (_, i) => 2000 + 100 * i);
  function curve(hp, tq, shift) {
    const shape = RPMS.map((rpm) => {
      const rise = Math.min(1, 0.72 + ((rpm - 2000) / (2400 + shift)) * 0.392);
      const fall = rpm > 5000 ? 1 - ((rpm - 5000) / 2500) * 0.32 : 1;
      return Math.max(0, Math.min(rise, 1) * fall);
    });
    const raw = RPMS.map((rpm, i) => (shape[i] * rpm) / 5252);
    const peak = Math.max(...raw);
    return {
      tq: shape.map((v) => v * tq),
      hp: raw.map((v) => (v / peak) * hp),
    };
  }
  function toPath(values) {
    return values.map((value, i) => {
      const x = (i / (values.length - 1)) * 640;
      const y = 300 - (value / 750) * 300;
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(" ");
  }

  const svg = document.getElementById("dyno");
  const ns = "http://www.w3.org/2000/svg";
  function svgEl(name, attrs) {
    const el = document.createElementNS(ns, name);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    return el;
  }
  for (let value = 0; value <= 750; value += 150) {
    const y = 300 - (value / 750) * 300;
    const g = svgEl("g", {});
    const label = svgEl("text", { x: 4, y: y - 4, fill: "#8a95a1", "font-size": 10, "font-family": "var(--font-mono)" });
    label.textContent = String(value);
    g.append(svgEl("line", { x1: 0, x2: 640, y1: y, y2: y, stroke: "#222a33", "stroke-width": 1 }), label);
    svg.append(g);
  }
  for (let k = 2; k <= 7; k += 1) {
    const x = ((k * 1000 - 2000) / 5500) * 640;
    const label = svgEl("text", {
      x, y: 318, fill: "#8a95a1", "font-size": 10, "text-anchor": "middle", "font-family": "var(--font-mono)",
    });
    label.textContent = `${k}k`;
    svg.append(label);
  }
  const stock = curve(443, 390, 0);
  const stockHp = svgEl("path", { fill: "none", stroke: "#eef1f4", "stroke-opacity": "0.35", "stroke-width": 2, "stroke-dasharray": "5 5" });
  const stockTq = svgEl("path", { fill: "none", stroke: "#eef1f4", "stroke-opacity": "0.2", "stroke-width": 2, "stroke-dasharray": "5 5" });
  const stageTq = svgEl("path", { fill: "none", stroke: "#2a9df4", "stroke-width": 3 });
  const stageHp = svgEl("path", { fill: "none", stroke: "#f2c200", "stroke-width": 3.5 });
  stageTq.style.transition = "d 600ms cubic-bezier(.2,.8,.2,1)";
  stageHp.style.transition = "d 600ms cubic-bezier(.2,.8,.2,1)";
  stockHp.setAttribute("d", toPath(stock.hp));
  stockTq.setAttribute("d", toPath(stock.tq));
  svg.append(stockHp, stockTq, stageTq, stageHp);

  function showStage(index) {
    const stage = STAGES[index];
    build.stage = index;
    document.querySelectorAll("[data-stage]").forEach((el) => {
      el.setAttribute("aria-checked", Number(el.dataset.stage) === index ? "true" : "false");
    });
    const next = curve(stage.hp, stage.tq, 250 * stage.n);
    stageHp.setAttribute("d", toPath(next.hp));
    stageTq.setAttribute("d", toPath(next.tq));
    document.getElementById("legend-stage").textContent = stage.label;
    document.getElementById("legend-tq").textContent = stage.label;
    document.getElementById("stat-gain").textContent = `+${stage.hp - 443}`;
    document.getElementById("stat-tq").textContent = String(stage.tq);
    document.getElementById("stat-sixty").textContent = stage.sixty;
    document.getElementById("stat-parts").textContent = stage.parts;
    svg.setAttribute("aria-label", `${stage.label}: ${stage.hp} horsepower and ${stage.tq} pound-feet versus 443 horsepower stock`);
    syncBook();
  }
  document.querySelectorAll("[data-stage]").forEach((btn) => {
    btn.addEventListener("click", () => showStage(Number(btn.dataset.stage)));
  });
  showStage(2);

  document.getElementById("book-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const sent = document.createElement("div");
    sent.className = "sent";
    sent.setAttribute("role", "status");
    sent.innerHTML = "<p class=\"display\">Build sheet received.</p><p>This is a demo site, so nothing was sent. On a live site the shop gets your build sheet and calls you back the same day.</p>";
    event.currentTarget.replaceWith(sent);
  });
})();

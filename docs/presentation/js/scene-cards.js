/* Scene 5: choose a level. Scene 6: seven cards and one file. Scene 9: the same word after a restart. Scene 10: what is known. */
(function () {
  "use strict";
  const D = window.DECK, C = D.card, { $, $$, mix, ease, part, out, toss } = D;
  const LOOP = '<svg class="ring" viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true"><path d="M34 78C2 58 12 22 74 12C134 3 194 18 191 50C188 84 118 96 66 90C22 84 4 60 26 34C46 14 96 8 142 15"/></svg>';

  /* ------------------------------------------------------------ scene 5 */
  D.make(N => {
    const el = $("#s5"), row = $(".piles", el), hard = $(".harder", el), count = $(".s5-count", el), max = Math.max(...Object.values(N.levels));
    const G = D.hand(el, $(".cards", el), D.big(el));
    let level = "B1", above = false;                           // the same start as in the app
    const wide = [[.13, .375, -7], [.375, .345, 4], [.625, .38, -3], [.87, .36, 6], [.31, .615, 5], [.55, .63, -5], [.79, .615, 3]];
    const tall = [[.26, .285, -6], [.74, .275, 5], [.25, .415, 4], [.745, .41, -5], [.27, .55, -3], [.735, .54, 6], [.50, .67, -2]];
    const places = D.spread(el, wide, tall, 400, .44);
    row.replaceChildren(...C.levels.map(lv => {
      const b = document.createElement("button"); b.type = "button"; b.dataset.lv = lv; b.setAttribute("role", "radio");
      b.innerHTML = `<i style="--k:${N.levels[lv] / max};--paper:${C.paper[lv]}"></i><b>${lv}${LOOP}</b><span>${N.levels[lv].toLocaleString("en-US")}</span>`;
      b.onclick = () => choose(lv, above, true); return b;
    }));
    hard.onclick = () => choose(level, !above, true);
    function layout() {
      const W = el.clientWidth, H = el.clientHeight, t = D.tall, pad = W * .05, gap = W * (t ? .02 : .022), w = (W - 2 * pad - 5 * gap) / 6;
      row.style.top = `${H * (t ? .9 : .85)}px`; row.style.setProperty("--h", `${H * (t ? .085 : .1)}px`);
      $$("button", row).forEach((b, i) => { b.style.left = `${pad + i * (w + gap)}px`; b.style.width = `${w}px`; });
    }
    function cards() {
      if (!above) return N.picks[level];
      const from = C.levels.slice(C.levels.indexOf(level)), res = [];
      for (let i = 0; res.length < 7; i++) res.push(N.picks[from[i % from.length]][Math.floor(i / from.length)]);
      return res;
    }
    function choose(lv, more, animate) {
      level = lv; above = more;
      $$("button", row).forEach(b => { const on = b.dataset.lv === lv, inside = on || above && b.dataset.lv > lv; b.setAttribute("aria-checked", on); b.classList.toggle("in", inside); });
      hard.setAttribute("aria-pressed", above);
      count.textContent = `${lv}${above ? " and up" : ""}: ${(above ? N.above : N.levels)[lv].toLocaleString("en-US")} words`;
      const b = $(`[data-lv="${lv}"]`, row), x = b.offsetLeft + b.offsetWidth / 2, y = row.offsetTop;
      G.set(cards(), places, () => ({ x, y, w: b.offsetWidth * .6, r: 40 }), animate && !D.reduced);
    }
    D.scene(5, {
      show(s, { animate }) { layout(); choose("B1", false, animate); el.classList.add("done"); },
      key(k) { if (/^[1-6]$/.test(k)) choose(C.levels[k - 1], above, true); },
      escape() { if (G.up >= 0) G.pick(G.up); },
      busy: G.busy, finish: G.finish, resize() { layout(); G.still(); }, print() { layout(); choose("B1", false, false); }
    });
  });

  /* ------------------------------------------------------------ scene 6 */
  D.make(N => {
    const el = $("#s6"), file = $(".csv", el), G = D.hand(el, $(".cards", el), D.big(el)), n = N.report.length;
    const wide = [[.135, .43, -6], [.38, .39, 3], [.63, .44, -2], [.875, .40, 7], [.25, .77, 5], [.505, .80, -4], [.77, .775, 3]];
    const tall = [[.27, .31, -6], [.74, .30, 5], [.25, .47, 4], [.745, .465, -5], [.27, .635, -3], [.735, .63, 6], [.50, .80, -2]];
    const loose = D.spread(el, wide, tall, 440, .45);
    const stack = i => { const u = D.unit(el), W = el.clientWidth, H = el.clientHeight, r = [-9, 6, -4, 9, 2, -6, -2][i]; return D.tall ? { x: W * .5 + (i - 3) * 2, y: H * .335 - i * 2, w: W * .56, r } : { x: W / 2 - 610 * u + (i - 3) * 4 * u, y: H / 2 + 110 * u - i * 4 * u, w: 500 * u, r }; };
    file.replaceChildren(...N.report.map(c => { const p = document.createElement("p"); p.textContent = `${c.shown};${c.meaning}`; return p; }));
    $(".s6-notes", el).textContent = `${n} new notes in Anki`;
    let run = null;
    const lines = t => { file.style.clipPath = `inset(-5% -5% ${100 - 108 * t}% -5%)`; file.style.visibility = t ? "" : "hidden"; };
    D.scene(6, {
      steps: 2,
      show(s, { animate, entering, from }) {
        if (run) run.stop();
        if (entering || !G.items.length) {
          const W = el.clientWidth, H = el.clientHeight;
          G.set(N.report, s ? stack : loose, i => ({ x: W * (.2 + .1 * i), y: H * 1.4, w: 300, r: 50 }), animate && !s);
        } else G.places(s ? stack : loose, animate ? 1100 : 0);
        if (!animate || !s) { lines(s); el.classList.add("done"); return; }
        run = D.play(el, 2600, t => lines(part(t, .4, 1)));
      },
      escape() { if (G.up >= 0) G.pick(G.up); },
      busy: () => G.busy() || !!run && run.running, finish() { G.finish(); if (run) run.finish(); }, resize() { this.finish(); G.still(); },
      print() { G.set(N.report, stack, null, false); lines(1); el.classList.add("done"); }
    });
  });

  /* ------------------------------------------------------------ scene 9 */
  D.make(N => {
    const el = $("#s9"), L = N.lottery, all = L.starts, host = $(".cards", el), log = $(".log", el), now = $(".s9-now", el), cells = $(".cells", el), [grid, marks] = $$("path", cells), btn = $(".restart", el);
    const card = C.element({ word: L.word, level: L.level }); host.append(card); card.append(now);
    let n = 1, run = null, filled = 0;
    const say = i => all[i] || "no topic";
    /* k = 0: the card in the middle of the talk. k = 1: it makes room for the 400 squares */
    function lay(turn = 0, k = 0) {
      const u = D.unit(el), W = el.clientWidth, H = el.clientHeight, a = D.tall ? { x: W * .5, y: H * .335, w: W * .80 } : { x: W / 2 - 480 * u, y: H / 2 + 40 * u, w: 800 * u };
      const b = D.tall ? { x: -W, y: H * .335, w: W * .80 } : { x: W / 2 + 650 * u, y: H / 2 + 260 * u, w: 500 * u };
      C.place(card, { x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), w: mix(a.w, b.w, k), r: mix(-3, 5, k) + turn });
    }
    function show(k) {
      n = k; $("b", now).textContent = say(n - 1);
      log.replaceChildren(...all.slice(0, n).map((_, i) => { const p = document.createElement("li"); p.style.setProperty("--r", `${[-3, 2, -1, 3, -2, 1][i * 5 % 6]}deg`); p.innerHTML = `<small>start ${i + 1}</small>${D.esc(say(i))}`; return p; }));
    }
    /* 400 squares of the page. Each one is a word */
    function squares(t) {
      filled = t;
      const cols = D.tall ? 20 : 25, rows = N.sample.n / cols, c = 24, d = [], k = Math.round(N.sample.changed * t), step = 48 * D.unit(el), size = D.tall ? el.clientWidth * .88 / cols : step;
      for (let i = 0; i < k; i++) { const x = i % cols * c, y = Math.floor(i / cols) * c, j = i * 7 % 5; d.push(`M${x + 3} ${y + 9 + j % 3}L${x + 10 + j % 2} ${y + 3}M${x + 3} ${y + 20}L${x + 21} ${y + 4 + j % 2}M${x + 12} ${y + 21}L${x + 21} ${y + 13 + j % 3}`); }
      marks.setAttribute("d", d.join("")); cells.setAttribute("viewBox", `0 0 ${cols * c} ${rows * c}`);
      grid.setAttribute("d", Array.from({ length: cols + 1 }, (_, i) => `M${i * c} 0V${rows * c}`).join("") + Array.from({ length: rows + 1 }, (_, i) => `M0 ${i * c}H${cols * c}`).join(""));
      cells.style.width = `${cols * size}px`; cells.style.height = `${rows * size}px`;
      const snap = v => D.tall ? v : Math.round(v / step) * step;           // the squares are the squares of the page
      cells.style.left = `${snap(D.tall ? el.clientWidth * .06 : el.clientWidth / 2 - 864 * step / 48)}px`; cells.style.top = `${snap(D.tall ? el.clientHeight * .245 : el.clientHeight / 2 - 348 * step / 48)}px`;
    }
    function restart() {
      if (D.step === 2) return;
      if (run) run.finish();
      const next = n % all.length + 1;
      run = D.tween(D.reduced ? 0 : 520, t => { lay(5 * Math.sin(t * Math.PI * 4) * (1 - t)); if (t > .5 && n !== next) show(next); });
    }
    btn.onclick = restart;
    D.scene(9, {
      steps: 3,
      show(s, { animate, entering, from }) {
        if (run) run.finish();
        const k0 = s === 2 ? 1 : 0; lay(0, k0); squares(k0);
        if (!animate || s < from || s === 0) { show(s === 0 ? 1 : 4); el.classList.add("done"); return; }
        if (s === 1) { const a = n >= 4 ? 1 : n; run = D.play(el, 2100, t => { const k = Math.max(a, Math.min(4, a + Math.floor(t * (5 - a)))); if (k !== n) show(k); lay(4 * Math.sin(t * 40) * (1 - t)); }); }
        else run = D.play(el, 2600, t => { lay(0, ease(part(t, 0, .35))); squares(part(t, .3, 1)); if (t > .8) el.classList.add("done"); });
      },
      key(k) { if (k === "r") restart(); },
      busy: () => !!run && run.running, finish() { if (run) run.finish(); }, resize() { this.finish(); lay(0, D.step === 2 ? 1 : 0); squares(filled); }, print() { lay(0, 1); show(4); squares(1); el.classList.add("done"); }
    });
  });

  /* ------------------------------------------------------------ scenes 10 and 13 */
  D.make(() => {
    const el = $("#s10"), s = $(".s10-gone s", el), word = s.textContent;
    s.setAttribute("role", "img"); s.setAttribute("aria-label", word);
    s.replaceChildren(...[...word].map((c, i) => {
      const e = document.createElement("i"), k = (i * 5 + 3) % 8; e.textContent = c;
      e.style.cssText = `--x:${(i - 3.5) * .07}em;--r:${(i % 2 ? -1 : 1) * (9 + k * 5)}deg;--d:${k * .07}s`; return e;
    }));
    D.scene(10, { steps: 2, show() { el.classList.add("done"); }, print() { el.classList.add("done"); } });
  });
  D.make(() => { const el = $("#s13"); D.scene(13, { show() { el.classList.add("done"); }, print() { el.classList.add("done"); } }); });
})();

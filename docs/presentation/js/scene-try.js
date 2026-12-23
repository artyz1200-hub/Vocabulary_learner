/* Scene 11: the viewer's own text. Scene 12: the red pen. */
(function () {
  "use strict";
  const D = window.DECK, C = D.card, { $, $$, part, out } = D;

  /* ------------------------------------------------------------ scene 11: the simple mode of the app, in the browser.
     The word list, the meanings and the other forms of a word were made by the app itself (scripts/build_presentation.py). */
  D.make(N => {
    const el = $("#s11"), box = $("textarea", el), row = $(".chips", el), hard = $(".harder", el), told = $(".s11-count", el), save = $(".save", el);
    const G = D.hand(el, $(".cards", el), D.big(el));
    let dict = null, level = "B1", above = true, found = [], loading = null;
    box.value = N.story;
    row.replaceChildren(...C.levels.map(lv => { const b = document.createElement("button"); b.type = "button"; b.textContent = lv; b.dataset.lv = lv; b.style.setProperty("--paper", C.paper[lv]); b.setAttribute("role", "radio"); b.onclick = () => { level = lv; make(true); }; return b; }));
    hard.onclick = () => { above = !above; make(true); };
    $(".make", el).onclick = () => make(true);

    const OLD = "the app takes this one from an old Webster dictionary. it is not copied to this page";
    const load = () => loading || (loading = Promise.all([D.load("words"), D.load("dictionary")]).then(([w, d]) => {
      dict = new Map(); let i = 0;
      for (const lv of C.levels) for (const x of w[lv].split(" ")) { dict.set(x, { word: x, level: lv, topic: d.topics[i], meaning: d.meanings[i] || OLD }); i++; }
      dict.forms = new Map();
      for (const [lemma, list] of Object.entries(d.forms)) for (const f of list.split(" ")) dict.forms.set(f, lemma);
    }));
    /* Same steps as simple_analyze() and filter_by_level(): no punctuation, 3 letters or more, base form, word list, level */
    function analyze(text) {
      const seen = new Set();
      for (let w of text.replace(/[!-/:-@[-`{-~]/g, " ").split(/\s+/)) {
        if (w.length < 3 || !/^\p{L}+$/u.test(w)) continue;
        w = w.toLowerCase(); w = dict.forms.has(w) ? dict.forms.get(w) : w;
        const c = dict.get(w); if (c && (above ? c.level >= level : c.level === level)) seen.add(w);
      }
      return [...seen].sort().map(w => dict.get(w));
    }
    const wide = [[.625, .27, -4], [.86, .235, 5], [.64, .525, 3], [.875, .495, -5], [.62, .775, -2], [.86, .755, 4]], few = [[.63, .37, -5], [.86, .30, 4], [.655, .665, 3], [.87, .60, -4]];
    const tall = [[.27, .625, -4], [.735, .615, 4], [.265, .775, 3], [.74, .77, -4]];
    const many = D.spread(el, wide, tall, 410, .44), loose = D.spread(el, few, tall, 430, .44), places = (i, n) => (n > 4 ? many : loose)(i);
    function make(animate) {
      if (!dict) return void load().then(() => make(animate));
      found = analyze(box.value);
      $$("button", row).forEach(b => { b.setAttribute("aria-checked", b.dataset.lv === level); b.classList.toggle("in", b.dataset.lv === level || above && b.dataset.lv > level); });
      hard.setAttribute("aria-pressed", above);
      const room = D.tall ? 4 : 6, n = found.length;
      told.textContent = n ? `${n} card${n > 1 ? "s" : ""}${n > room ? `, here are ${room}` : ""}` : "no words at this level. try another one";
      save.hidden = !n;
      const a = $(".make", el).getBoundingClientRect(), s = el.getBoundingClientRect();
      G.set(found.slice(0, room), places, () => ({ x: a.left - s.left + a.width / 2, y: a.top - s.top, w: a.width * .6, r: 30 }), animate && !D.reduced);
    }
    /* The same file that the app writes: word;meaning;category, no header, UTF-8 with a mark at the start */
    const cell = s => /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    save.onclick = () => {
      const text = "\ufeff" + found.map(c => [c.word, c.meaning, c.topic || "—"].map(cell).join(";")).join("\n") + "\n", a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" })); a.download = "word_table.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    };
    D.scene(11, {
      show(s, { animate }) { el.classList.add("done"); make(animate); },
      escape() { if (G.up >= 0) G.pick(G.up); },
      busy: G.busy, finish: G.finish, resize() { if (!dict) return; G.finish(); if (G.items.length !== Math.min(found.length, D.tall ? 4 : 6)) make(false); else G.still(); },
      print() { if (dict) make(false); el.classList.add("done"); }
    });
    D.later.push({ for: [11], run: load });
    D.analyze = async (text, lv, up) => { await load(); const old = [level, above]; [level, above] = [lv, up]; const r = analyze(text); [level, above] = old; return r; };   // for the test
  });

  /* ------------------------------------------------------------ scene 12 */
  D.make(N => {
    const el = $("#s12"), bank = N.cards.bank, ink = $(".ink", el), x = ink.getContext("2d");
    const card = C.element(bank, `<svg viewBox="0 0 500 300" aria-hidden="true">${C.rules()}</svg><p class="strip topic"><small>topic</small></p><p class="strip meaning"><small>meaning</small></p>
      <svg class="red" viewBox="0 0 500 300" aria-hidden="true"><path pathLength="1" d="M40 170C130 160 250 186 452 172"/><path pathLength="1" d="M44 198C140 190 210 206 312 196"/><g><text x="30" y="274" font-size="43" transform="rotate(-2 64 272)">a place that keeps your money</text></g></svg>`);
    $(".cards", el).append(card);
    $(".topic", card).append(bank.topic); $(".meaning", card).append(bank.meaning);
    card.setAttribute("aria-label", `Back of the card bank. Meaning: ${bank.meaning}. Corrected in red: a place that keeps your money.`);
    const lines = $$(".red path", card), words = $(".red g", card);
    let run = null, down = null;
    const red = t => { lines.forEach((p, i) => { p.style.strokeDashoffset = 1 - part(t, i * .18, i * .18 + .2); p.style.opacity = t ? 1 : 0; }); words.style.clipPath = `inset(-20% ${100 - 100 * part(t, .42, .95)}% -30% 0)`; };
    function lay() {
      const W = el.clientWidth, H = el.clientHeight, d = Math.min(devicePixelRatio || 1, 2), h = C.home(el);
      C.place(card, { ...h, ...(D.tall ? { y: H * .30 } : {}), f: 180 });
      if (ink.width !== Math.round(W * d) || ink.height !== Math.round(H * d)) { ink.width = Math.round(W * d); ink.height = Math.round(H * d); }
      Object.assign(x, { lineWidth: Math.max(4, 8 * D.unit(el)) * d, lineCap: "round", lineJoin: "round", strokeStyle: "#c8202f" });
    }
    /* The viewer has a red pen too */
    const at = e => { const b = ink.getBoundingClientRect(), d = ink.width / b.width; return [(e.clientX - b.left) * d, (e.clientY - b.top) * d]; };
    ink.addEventListener("pointerdown", e => { if (!e.isPrimary || e.button) return; down = at(e); try { ink.setPointerCapture(e.pointerId); } catch (_) { /* a pen that is gone */ } });
    ink.addEventListener("pointermove", e => { if (!down) return; const p = at(e); x.beginPath(); x.moveTo(...down); x.lineTo(...p); x.stroke(); down = p; });
    for (const n of ["pointerup", "pointercancel"]) ink.addEventListener(n, () => { down = null; });
    D.scene(12, {
      steps: 2,
      show(s, { animate, entering }) {
        if (run) run.stop();
        if (entering) x.clearRect(0, 0, ink.width, ink.height);
        lay();
        if (!animate || !s) { red(s); el.classList.add("done"); return; }
        run = D.play(el, 2600, t => { red(t); if (t > .8) el.classList.add("done"); });
      },
      drags: t => t === ink,
      busy: () => !!run && run.running, finish() { if (run) run.finish(); }, resize() { this.finish(); lay(); }, print() { lay(); red(1); el.classList.add("done"); }
    });
  });
})();

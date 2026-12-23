/* Scene 1: five cards on the page, then one. Scene 7: the back of that card. */
(function () {
  "use strict";
  const D = window.DECK, C = D.card, { $, $$, mix, ease, part, out, toss } = D;
  const LOOP = '<svg viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true"><path class="draw" pathLength="1" d="M34 78C2 58 12 22 74 12C134 3 194 18 191 50C188 84 118 96 66 90C22 84 4 60 26 34C46 14 96 8 142 15"/></svg>';

  function sentence(N) {
    const [a, b] = N.sentence.split(/\bbank\b/);
    $$(".sentence").forEach(p => { const m = document.createElement("b"); m.textContent = "bank"; m.insertAdjacentHTML("beforeend", LOOP); p.replaceChildren(a, m, b); });
  }
  const between = (a, b, t) => Object.fromEntries(["x", "y", "w", "r"].map(k => [k, mix(a[k], b[k], t)]));

  /* ------------------------------------------------------------ scene 1 */
  D.make(N => {
    sentence(N);
    const el = $("#s1"), order = ["borrow", "friday", "money", "bicycle", "bank"], cards = {};
    for (const w of order) $(".cards", el).append(cards[w] = C.element(N.cards[w]));
    let run = null, now = {};

    /* Places as shares of the screen: x, y, width, turn */
    const wide = { friday: [.145, .735, .30, -14], borrow: [.875, .24, .32, 9], money: [.875, .76, .34, -11], bicycle: [.375, .885, .32, 7], bank: [.615, .655, .35, -5] };
    const tall = { friday: [.20, .40, .70, -15], borrow: [.80, .47, .74, 10], money: [.78, .87, .76, -10], bicycle: [.20, .80, .74, 9], bank: [.50, .64, .80, -4] };
    function spots(step) {
      const W = el.clientWidth, H = el.clientHeight, src = D.tall ? tall : wide, res = {};
      for (const w of order) {
        const [x, y, s, r] = src[w], p = { x: x * W, y: y * H, w: s * (D.tall ? W : Math.min(W, H * 16 / 9)), r };
        if (step === 1) {
          if (w === "bank") { res[w] = C.home(el); continue; }
          const dx = p.x - W / 2, dy = p.y - H * .5, far = (Math.hypot(W, H) * .5 + p.w * .7) / Math.hypot(dx, dy);
          Object.assign(p, { x: W / 2 + dx * far, y: H / 2 + dy * far, r: r * 4 });
        }
        res[w] = p;
      }
      return res;
    }
    function put(p) { now = p; for (const w of order) C.place(cards[w], p[w]); }

    D.scene(1, {
      steps: 2,
      show(s, { animate, entering }) {
        el.classList.remove("handed");
        const to = spots(s), W = el.clientWidth, H = el.clientHeight;
        if (run) run.stop();
        if (!animate) { put(to); el.classList.add("done"); return; }
        const from = entering ? Object.fromEntries(order.map((w, i) => [w, { x: W * (.5 + .25 * i), y: H * 1.5, w: to[w].w, r: 60 + 50 * i }])) : now;
        const deal = entering && s === 0;
        run = D.play(el, deal ? 2000 : s ? 2300 : 900, t => {
          const p = {};
          order.forEach((w, i) => { p[w] = between(from[w], to[w], deal ? toss(part(t, i * .13, i * .13 + .48)) : ease(part(t, 0, s ? .55 : 1))); });
          put(p);
          if (s === 1 && t > .45) el.classList.add("done");
          if (s === 1) { const k = Math.sin(Math.PI * part(t, .62, 1)); C.place(cards.bank, { ...p.bank, f: -34 * k, up: k * .5 }); }   // it lifts, but shows nothing
        });
      },
      busy: () => !!run && run.running, finish() { if (run) run.finish(); }, resize() { this.finish(); put(spots(D.step)); },
      print() { put(spots(1)); el.classList.add("done"); }
    });
  });

  /* ------------------------------------------------------------ scene 7 */
  D.make(N => {
    const el = $("#s7"), bank = N.cards.bank;
    const card = C.element(bank, `<svg viewBox="0 0 500 300" aria-hidden="true">${C.rules()}</svg><p class="strip topic"><small>topic</small></p><p class="strip meaning"><small>meaning</small></p>`);
    const boat = C.element(N.cards.money), far = $(".sea.far", el), near = $(".sea.near", el);
    $(".cards", el).append(boat, card);
    $(".topic", card).append(bank.topic);
    const strip = $(".meaning", card);
    bank.meaning.split(" ").forEach((w, i) => { const s = document.createElement("span"); s.textContent = w; strip.append(...(i ? [" ", s] : [s])); });
    const words = $$("span", strip), text = `Back of the card. Topic: ${bank.topic}. Meaning: ${bank.meaning}.`;
    let run = null, flow = 0, face = 0, wet = 0;

    /* The page fills with water, drawn with a pen. k: 0 dry, 1 full. now: time in s */
    const ROWS = 6;
    far.innerHTML = "<path/>"; near.innerHTML = '<path class="deep"/>' + "<path/>".repeat(ROWS);
    function sea(k, now) {
      wet = k;
      const W = el.clientWidth, H = el.clientHeight, u = D.tall ? W / 700 : Math.min(W / 1920, H / 1080), gap = 40 * u;
      const top = mix(H + 40 * u, D.tall ? H * .875 : H / 2 + 356 * u, k), beat = Math.floor(now * 5);              // the pen lines are redrawn five times a second
      const line = (y, j) => {
        let d = "";
        for (let x = -20; x <= W + 20 * u; x += 15 * u) {
          const a = x / u, h = 11 * Math.sin(a / 47 + j * 1.9 + now * (1.1 + j * .13)) + 5 * Math.sin(a / 19 - j + now * .7) + 1.6 * Math.sin(a * 1.7 + beat * 2.3 + j);
          d += `${d ? "L" : "M"}${x.toFixed(1)} ${(y + h * u).toFixed(1)}`;
        }
        return d;
      };
      const p = $$("path", near), first = line(top, 0);
      p[0].setAttribute("d", `${first}L${W + 40} ${H + 80}L-40 ${H + 80}Z`);
      for (let j = 0; j < ROWS; j++) {
        p[j + 1].setAttribute("d", j ? line(top + gap * j, j) : first);
        p[j + 1].style.strokeWidth = `${(j ? 3.4 : 5.5) * u}px`;
        p[j + 1].style.strokeDasharray = j ? [210 + 60 * j, 60 + 22 * j, 90 + 30 * j, 46].map(v => v * u).join(" ") : "";
      }
      const f = $("path", far); f.setAttribute("d", line(top - 26 * u, 7)); f.style.strokeWidth = `${3 * u}px`; f.style.strokeDasharray = [130, 70, 260, 90].map(v => v * u).join(" ");
      near.style.opacity = far.style.opacity = k ? 1 : 0;
      // money swims away
      const w = (D.tall ? 200 : 300) * u, out = mix(W + w, W * (D.tall ? .80 : .80), ease(part(k, .35, 1)));
      C.place(boat, { x: out + 10 * u * Math.sin(now * .8), y: top - w * .12 + 7 * u * Math.sin(now * 1.5), w, r: 7 + 4 * Math.sin(now * 1.2) });
      boat.style.visibility = k ? "" : "hidden";
      lie(face);
    }
    /* The card lies on the page. When the water comes it becomes sloping land. */
    function lie(f) {
      face = f; const h = C.home(el), k = ease(wet), u = h.w / 900;
      C.place(card, { ...h, y: h.y + (D.tall ? 26 : 34) * u * k, r: mix(h.r, D.tall ? 7 : 8, k), f, up: Math.sin(Math.PI * f / 180) });
    }
    function print(t) {
      strip.style.clipPath = `inset(-20% ${(t ? 0 : 1) * 110 - 10}% -20% -10%)`; strip.style.opacity = t ? 1 : 0;
      words.forEach((s, i) => { s.style.opacity = part(t, i / words.length, (i + .3) / words.length) > .5 ? 1 : 0; });
    }
    function still() { cancelAnimationFrame(flow); flow = 0; }
    let began = 0;
    const clock = () => (D.clock() - began) / 1000;
    function live() {
      still(); if (D.reduced || D.printing) return;
      let last = 0;
      const tick = () => { const t = D.clock(); if (t - last > 32) { last = t; sea(1, clock()); } flow = requestAnimationFrame(tick); };
      flow = requestAnimationFrame(tick);
    }
    function final(s) { face = s ? 180 : 0; print(s === 2 ? 1 : 0); sea(s === 2 ? 1 : 0, s === 2 && began ? clock() : 0); card.setAttribute("aria-label", s ? (s === 2 ? text : `Back of the card. Topic: ${bank.topic}.`) : "Card: bank"); }

    D.scene(7, {
      steps: 3,
      show(s, { animate, entering, from }) {
        still(); if (run) run.stop();
        el.classList.remove("handed");
        if (!animate || entering || s < from) {
          const f0 = face;
          if (animate && !entering && s === 0) { print(0); sea(0, 0); run = D.play(el, 700, t => lie(mix(f0, 0, ease(t)))); return; }
          began = D.clock(); final(s); el.classList.add("done"); if (s === 2) live(); return;
        }
        if (s === 1) { final(0); run = D.play(el, 1100, t => { lie(180 * ease(t)); if (t === 1) final(1); }); }
        else {
          final(1); began = D.clock();
          run = D.play(el, 4600, t => { print(part(t, .03, .48)); sea(out(part(t, .62, 1)), clock()); if (t > .86) el.classList.add("done"); if (t === 1) { final(2); live(); } });
        }
      },
      leave: still, busy: () => !!run && run.running, finish() { if (run) run.finish(); },
      resize() { this.finish(); sea(wet, 0); }, print() { still(); final(2); el.classList.add("done"); }
    });
  });
})();

/* Scene 2: reading with stops. Scene 3: a sentence becomes cards. Scene 8: why the card is wrong. */
(function () {
  "use strict";
  const D = window.DECK, C = D.card, { $, $$, mix, ease, part, toss } = D;

  /* ------------------------------------------------------------ scene 2: the line of the reader */
  D.make(N => {
    const el = $("#s2"), text = $(".clip p", el), path = $(".trail path", el), page = $(".clip", el), svg = $(".trail", el);
    const levels = Object.assign({}, ...N.story_cards.map(c => ({ [c.word]: c.level })));
    text.replaceChildren(...N.story_tokens.flatMap(([w, lemma], i) => {
      const s = document.createElement("span"); s.textContent = w;
      if (lemma && levels[lemma] >= "B1") s.className = "hard";
      return i ? [" ", s] : [s];
    }));
    let run = null, shown = [0, 0];

    /* mess = 0: a straight line under every row. mess = 1: the line turns around at every hard word */
    function trail(mess) {
      const u = D.tall ? el.clientWidth / 760 : D.unit(el), rows = new Map(), pts = [];
      for (const s of $$("span", text)) { const y = s.offsetTop + s.offsetHeight; if (!rows.has(y)) rows.set(y, []); rows.get(y).push(s); }
      let k = 0;
      for (const [y, row] of rows) {
        const last = row[row.length - 1], x1 = last.offsetLeft + last.offsetWidth, y0 = y + 2 * u;
        let x = row[0].offsetLeft; pts.push(null);
        const line = to => { for (; x < to; x += 9 * u) pts.push([x, y0 + 2.5 * u * Math.sin(x / u / 37 + k)]); };
        for (const s of mess ? row.filter(s => s.className) : []) {
          const mid = s.offsetLeft + s.offsetWidth * .4; line(mid);
          const turns = 3, R = 31 * u; k++;
          for (let a = 0; a <= turns * 2 * Math.PI; a += .22) { const g = 1 + .25 * Math.sin(a * .7 + k); pts.push([x + R * 1.25 * g * Math.sin(a) + a * 2.1 * u, y0 + R * g * (1 - Math.cos(a)) * .82]); }
          x += turns * 2 * Math.PI * 2.1 * u;
        }
        line(x1);
      }
      return pts;
    }
    function draw(mess, t) {
      shown = [mess, t];
      svg.setAttribute("viewBox", `0 0 ${page.offsetWidth} ${page.offsetHeight}`);
      const pts = trail(mess), n = Math.round(pts.length * t); let d = "", pen = false;
      for (let i = 0; i < n; i++) { const p = pts[i]; if (!p) { pen = false; continue; } d += `${pen ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`; pen = true; }
      path.setAttribute("d", d);
    }
    D.scene(2, {
      steps: 2,
      show(s, { animate }) {
        if (run) run.stop();
        if (!animate) { draw(s, 1); el.classList.add("done"); return; }
        run = D.play(el, s ? 4200 : 1700, t => { draw(s, t); if (t > .3) el.classList.add("done"); });
      },
      busy: () => !!run && run.running, finish() { if (run) run.finish(); }, resize() { this.finish(); draw(...shown); }, print() { draw(1, 1); el.classList.add("done"); }
    });
  });

  /* ------------------------------------------------------------ scene 3: small words out, the others get a card */
  D.make(N => {
    const el = $("#s3"), text = $(".s3-text", el), cards = {}, order = [];
    text.replaceChildren(...N.tokens.flatMap(([w, lemma], i) => {
      const s = document.createElement("span"); s.textContent = w;
      if (lemma) { s.dataset.card = lemma; order.push(lemma); }
      else { s.className = "out"; s.insertAdjacentHTML("beforeend", `<svg viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true" style="transition-delay:${.09 * i}s"><path d="M1 ${8 + i % 4}C30 ${14 - i % 5} 64 ${4 + i % 6} 99 ${11 - i % 3}"/></svg>`); }
      return i ? [" ", s] : [s];
    }));
    order.sort((a, b) => (a === "bank") - (b === "bank"));
    for (const w of order) { $(".cards", el).append(cards[w] = C.element(N.cards[w])); if (w === "bank") cards[w].classList.add("hero"); }
    const wide = { friday: [.80, .175, 6], borrow: [.868, .40, -6], money: [.70, .625, -4], bicycle: [.868, .805, 7] };
    const tall = { friday: [.27, .71, -8], borrow: [.75, .69, 6], money: [.28, .865, 5], bicycle: [.75, .855, -7] };
    let run = null;
    const last = w => { if (w === "bank") return C.home(el); const u = D.unit(el), W = el.clientWidth, H = el.clientHeight, [x, y, r] = (D.tall ? tall : wide)[w]; return D.tall ? { x: x * W, y: y * H, w: W * .46, r } : { x: W / 2 + (x - .5) * 1920 * u, y: H / 2 + (y - .5) * 1080 * u, w: 430 * u, r }; };
    const first = w => { const s = $(`[data-card="${w}"]`, text); return { x: text.offsetLeft + s.offsetLeft + s.offsetWidth / 2, y: text.offsetTop + s.offsetTop + s.offsetHeight / 2, w: s.offsetWidth * 1.15, r: 0 }; };
    function put(t) {
      order.forEach((w, i) => {
        const a = first(w), b = last(w), k = toss(part(t, i * .1, i * .1 + .6)), p = {};
        for (const key of ["x", "y", "w", "r"]) p[key] = mix(a[key], b[key], k);
        C.place(cards[w], p); cards[w].style.opacity = part(t, i * .1, i * .1 + .06);
      });
    }
    D.scene(3, {
      steps: 3,
      show(s, { animate, from }) {
        if (run) run.stop();
        el.classList.remove("handed");
        if (!animate || s < from) { put(s === 2 ? 1 : 0); el.classList.add("done"); return; }
        put(0);
        run = D.play(el, [300, 1600, 2300][s], t => { if (s === 2) { put(t); if (t > .7) el.classList.add("done"); } });
      },
      busy: () => !!run && run.running, finish() { if (run) run.finish(); }, resize() { this.finish(); put(D.step === 2 ? 1 : 0); }, print() { put(1); el.classList.add("done"); }
    });
  });

  /* ------------------------------------------------------------ scene 8: the list of meanings */
  D.make(N => {
    const el = $("#s8"), list = $("ol", el);
    N.senses.first.forEach((m, i) => { $$("li", list)[i].prepend(m); });
    $(".more", el).textContent = `... and ${N.senses.count - N.senses.first.length} more`;
    D.scene(8, { steps: 3, show(s, { animate }) { el.classList.add("done"); }, print() { el.classList.add("done"); } });
  });
})();

/* One index card. The same drawing exists twice: as SVG for the large cards and on a canvas for the thousands. */
(function () {
  "use strict";
  const D = window.DECK, HAND = '"Hand", "Segoe Print", cursive';
  const HEAD = 56, LINES = [86, 116, 146, 176, 206, 236, 266], BASE = 208, widths = {};
  const probe = document.createElement("canvas").getContext("2d");

  const C = D.card = {
    levels: ["A1", "A2", "B1", "B2", "C1", "C2"],
    paper: { A1: "#ffffff", A2: "#fbeec3", B1: "#f6dc88", B2: "#eec250", C1: "#dea32f", C2: "#c78717" },

    /* Size of the word on a card that is 500 wide. Long words get smaller. */
    size(word) {
      if (!widths[word]) { probe.font = `100px ${HAND}`; widths[word] = probe.measureText(word).width / 100; }
      return Math.min(232, 410 / widths[word]);
    },
    /* Nobody writes perfectly straight: a small turn, always the same for the same word */
    lean: word => { let h = 7; for (const c of word) h = (h * 31 + c.charCodeAt(0)) % 997; return (h / 997 - .5) * 8 - 1; },
    rules: () => `<path d="M0 ${HEAD}H500" stroke="#7f9cc4" stroke-width="2.2"/><path d="${LINES.map(y => `M0 ${y}H500`).join("")}" stroke="#b9cbe2" stroke-width="1.2"/>`,
    front: (word, level) => `<svg viewBox="0 0 500 300" aria-hidden="true">${C.rules()}<text class="lv" x="474" y="45" font-size="46" text-anchor="end">${level}</text><text class="word" x="250" y="${BASE}" text-anchor="middle" font-size="${C.size(word).toFixed(1)}" transform="rotate(${C.lean(word).toFixed(2)} 250 170)">${word}</text></svg>`,

    /* A large card in the page */
    element(c, back) {
      const e = document.createElement("div");
      e.className = "card"; e.setAttribute("role", "img"); e.setAttribute("aria-label", `Card: ${c.word}`);
      e.innerHTML = `<div class="shade"></div><div class="flip"><div class="face front" style="background:${C.paper[c.level]}">${C.front(c.word, c.level)}</div>${back ? `<div class="face back" style="background:${C.paper[c.level]}">${back}</div>` : ""}</div>`;
      e.sides = D.$$(".face", e); e.flip = D.$(".flip", e); e.shade = D.$(".shade", e);
      return e;
    },
    /* x, y: centre in px. w: width. r: turn on the table. f: flip, 0 to 180. up: height over the table, 0 to 1 */
    place(e, { x, y, w, r = 0, f = 0, up = 0 }) {
      e.style.width = `${w}px`; e.style.perspective = `${w * 2.4}px`;
      e.style.transform = `translate(${x - w / 2}px, ${y - w * .3}px) rotate(${r}deg)`;
      e.flip.style.transform = `translateZ(${up * w * .12}px) rotateY(${f}deg)`;
      e.sides.forEach((s, i) => { s.style.visibility = (f > 90) === (i === 1) ? "" : "hidden"; });          // on paper a browser shows both sides
      e.shade.style.transform = `translate(${up * w * .02}px, ${up * w * .05}px) scaleX(${Math.max(.15, Math.abs(Math.cos(f * Math.PI / 180)))})`;
      e.shade.style.opacity = .4 - .18 * up;
    },
    /* The card "bank" lies at the same place at the end of scene 1, at the start of scene 4 and in scene 7 */
    home(el) {
      const W = el.clientWidth, H = el.clientHeight, u = Math.min(W / 1920, H / 1080);
      return D.tall ? { x: W * .5, y: H * .46, w: W * .88, r: -3 } : { x: W / 2 - 310 * u, y: H / 2 + 130 * u, w: 900 * u, r: -3 };
    },

    /* The same card on a canvas, w px wide. The transform of the canvas already points at its centre. */
    draw(ctx, w, word, level) {
      const k = w / 500;
      ctx.scale(k, k); ctx.translate(-250, -150);
      ctx.fillStyle = C.paper[level]; ctx.fillRect(0, 0, 500, 300);
      if (w > 110) { ctx.fillStyle = "#b9cbe2"; for (const y of LINES) ctx.fillRect(0, y - .6, 500, 1.2); }
      ctx.fillStyle = "#7f9cc4"; ctx.fillRect(0, HEAD - 1.1, 500, 2.2);
      ctx.fillStyle = "#14201b";
      if (w > 110) { ctx.font = `46px ${HAND}`; ctx.textAlign = "right"; ctx.fillText(level, 474, 45); }
      ctx.font = `${C.size(word).toFixed(1)}px ${HAND}`; ctx.textAlign = "center";
      ctx.translate(250, 170); ctx.rotate(C.lean(word) * Math.PI / 180); ctx.fillText(word, 0, BASE - 170);
    }
  };

  /* Starts an animation of a scene. The class "done" shows what may only be read at the end. */
  D.play = (el, ms, draw) => { el.classList.remove("done"); return D.tween(ms, draw, () => el.classList.add("done")); };
  D.part = (t, from, to) => D.clamp((t - from) / (to - from), 0, 1);
  D.out = t => 1 - Math.pow(1 - t, 3);
  D.toss = t => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);          // lands a little too far and comes back
})();

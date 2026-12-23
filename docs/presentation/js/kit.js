/* Cards that lie on the page and can be picked up. Used by the scenes 5, 6 and 11. */
(function () {
  "use strict";
  const D = window.DECK, C = D.card, { mix, ease, part, toss } = D;
  const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* The back of a small card: one printed strip, and the word in the corner. Long meanings get smaller letters. */
  D.back = c => {
    const n = c.meaning.length, size = n < 45 ? 7.4 : n < 80 ? 6.4 : n < 130 ? 5.5 : 4.9;
    return `<svg viewBox="0 0 500 300" aria-hidden="true">${C.rules()}</svg><div class="strip only" style="font-size:${size}cqw"><small>${c.topic ? "topic: " + esc(c.topic.split(", ").slice(0, 4).join(", ")) : "no topic"}</small><p>${esc(c.meaning)}</p></div><p class="of">${esc(c.shown || c.word)}</p>`;
  };

  /* el: the scene. host: the box for the cards. big: the place of a card in the hand */
  D.hand = function (el, host, big) {
    let items = [], where = null, up = -1, run = null;
    const goal = i => i === up ? { ...big(), f: 180 } : { ...where(i, items.length), f: 0 };
    const put = (it, p) => { it.now = p; C.place(it.e, p); };
    function move(ms, wait) {
      if (run) run.stop();
      const a = items.map(it => it.now), b = items.map((_, i) => goal(i));
      run = D.tween(D.reduced ? 0 : ms, t => items.forEach((it, i) => {
        const k = wait ? toss(part(t, i * wait, i * wait + 1 - wait * (items.length - 1))) : ease(t), p = {};
        for (const key of ["x", "y", "w", "r", "f"]) p[key] = mix(a[i][key], b[i][key], k);
        p.up = Math.sin(Math.PI * Math.min(1, Math.max(0, p.f / 180)));
        put(it, p);
      }));
    }
    const G = {
      get items() { return items; }, get up() { return up; },
      busy: () => !!run && run.running, finish() { if (run) run.finish(); },
      set(list, places, from, animate) {
        G.finish(); up = -1; where = places;
        host.replaceChildren(...list.map((c, i) => {
          const e = C.element({ ...c, word: c.shown || c.word }, D.back(c)), it = items[i] = { e, c, now: null };
          e.setAttribute("role", "button"); e.tabIndex = 0; e.setAttribute("aria-label", `Card: ${c.shown || c.word}. Turn it over`);
          e.onclick = () => G.pick(items.indexOf(it));
          e.onkeydown = k => { if (k.key === "Enter" || k.key === " ") { k.preventDefault(); k.stopPropagation(); G.pick(items.indexOf(it)); } };
          return e;
        }));
        items.length = list.length;
        items.forEach((it, i) => put(it, animate ? { ...from(i), f: 0 } : goal(i)));
        if (animate) move(1100, .07);
      },
      pick(i) {
        G.finish(); const old = up; up = up === i ? -1 : i;
        items.forEach((it, k) => {
          it.e.style.zIndex = k === i ? 3 : k === old ? 2 : "";
          it.e.setAttribute("aria-label", k === up ? `${it.c.shown || it.c.word}: ${it.c.meaning}. Put it back` : `Card: ${it.c.shown || it.c.word}. Turn it over`);
        });
        move(650);
      },
      places(p, ms) { where = p; up = -1; ms ? move(ms, .04) : G.still(); },
      still() { if (run) run.stop(); items.forEach((it, i) => put(it, goal(i))); }
    };
    return G;
  };

  /* Places on the page: shares of the screen, width in units of the page, turn */
  D.spread = (el, wide, tall, w, wTall) => i => {
    const W = el.clientWidth, H = el.clientHeight, u = Math.min(W / 1920, H / 1080), [x, y, r] = (D.tall ? tall : wide)[i];
    return { x: D.tall ? x * W : W / 2 + (x - .5) * 1920 * u, y: D.tall ? y * H : H / 2 + (y - .5) * 1080 * u, w: D.tall ? wTall * W : w * u, r };
  };
  D.unit = el => Math.min(el.clientWidth / 1920, el.clientHeight / 1080);
  D.big = el => () => D.tall ? { x: el.clientWidth / 2, y: el.clientHeight * .46, w: el.clientWidth * .92, r: -2 } : { x: el.clientWidth / 2, y: el.clientHeight / 2 + 10 * D.unit(el), w: 820 * D.unit(el), r: -2 };
  D.esc = esc;
})();

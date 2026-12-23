/* Scene 4: from one card to every card, then six piles. Each small rectangle is a real word. */
(function () {
  "use strict";
  const D = window.DECK, C = D.card, { $, $$, mix, ease, part, out } = D;
  const SEE = 64, SW = 128, SH = 77;                           // from SEE px a word can be read. Size of a ready picture of a card
  const GX = 1.13, GY = .71;                                   // distance between cards on the table, in card widths

  D.make(N => {
    const el = $("#s4"), cv = $("canvas", el), pen = cv.getContext("2d"), lens = $(".lens", el), mark = $(".mark", el), list = $(".levels", el);
    let words = null, level = [], first = [], bank = 0, L = null, run = null, pick = 0, seed = 11;
    let cx, cy, turn, late, lift;                              // place on the table and small differences between cards
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

    list.replaceChildren(...C.levels.map(lv => { const li = document.createElement("li"), b = document.createElement("b"); b.textContent = lv; li.append(b, N.levels[lv].toLocaleString("en-US")); return li; }));

    function take(data) {
      words = []; level = []; first = [];
      C.levels.forEach((lv, i) => { first.push(words.length); for (const w of data[lv].split(" ")) { words.push(w); level.push(i); } });
      first.push(words.length);
      bank = words.indexOf("bank"); pick = bank;
      const n = words.length;
      cx = new Float32Array(n); cy = new Float32Array(n); turn = new Float32Array(n); late = new Float32Array(n); lift = new Float32Array(n);
      for (let i = 0; i < n; i++) { turn[i] = (rnd() - .5) * .52; late[i] = rnd(); lift[i] = rnd(); }
      turn[bank] = -3 * Math.PI / 180;
      lens.setAttribute("aria-valuemax", n);
      L = null;
    }

    /* Nobody stacks cards straight. Shift of a row, in card widths */
    const wobble = (lv, row) => .95 * Math.sin(row * .1 + lv * 2.1) + .45 * Math.sin(row * .37 + lv);

    function layout() {
      const W = el.clientWidth, H = el.clientHeight, n = words.length, tall = D.tall;
      if (L && L.W === W && L.H === H) return;
      const dpr = Math.min(devicePixelRatio || 1, Math.sqrt(2.8e6 / (W * H)) || 1, 2);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      const top = H * (tall ? .25 : .24), h = H - top;
      const cols = Math.ceil(Math.sqrt(n * GY * W / (GX * h))), rows = Math.ceil(n / cols);
      const cells = Array.from({ length: n }, (_, i) => i); seed = 5;
      for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
      const home = Math.floor(rows * .5) * cols + Math.floor(cols * .5), j = cells.indexOf(home);
      [cells[bank], cells[j]] = [cells[j], cells[bank]];
      for (let i = 0; i < n; i++) {
        const c = cells[i] % cols, r = Math.floor(cells[i] / cols), own = i === bank ? 0 : 1;
        cx[i] = (c + .5) * GX + own * (lift[i] - .5) * .42; cy[i] = (r + .5) * GY + own * (late[i] - .5) * .3;
        const x = c / cols; cy[i] += Math.pow(1 - r / rows, 2) * cols * GX * (.115 - .1 * Math.sin(Math.PI * Math.pow(x, .8)) + .012 * Math.sin(x * 15) + .006 * Math.sin(x * 41));   // a heap has no straight edge
      }
      const small = Math.max(W / ((cols - .6) * GX), h / ((rows - .6) * GY));
      // six piles: the width of a card is chosen so that the largest pile just fits
      const pad = W * (tall ? .05 : .05), gap = W * (tall ? .02 : .022), colW = (W - 2 * pad - 5 * gap) / 6, foot = tall ? H * .1 : H * .15, roof = H * (tall ? .27 : .125), room = H - roof - foot;
      const max = Math.max(...C.levels.map(lv => N.levels[lv]));
      let per = 4; while (Math.ceil(max / per) * (colW / per) * .62 > room) per++;
      const step = colW / per;
      L = { W, H, dpr, top: H * (tall ? .27 : .37), small, mx: cols * GX / 2, my: rows * GY / 2, sx: W / 2, sy: top + h / 2, pad, gap, colW, per, step, floor: H - foot, start: C.home(el) };
      L.tx = new Float32Array(n); L.ty = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const lv = level[i], k = i - first[lv], row = Math.floor(k / per);
        L.tx[i] = pad + lv * (colW + gap) + (k % per + .5 + wobble(lv, row) + (late[i] - .5) * .3) * step; L.ty[i] = L.floor - (row + .5 + (lift[i] - .5) * .2) * step * .62;
      }
      prepare();
      $$("li", list).forEach((li, i) => { li.style.left = `${pad + i * (colW + gap)}px`; li.style.width = `${colW}px`; li.style.top = `${L.floor + H * .012}px`; });
    }

    /* Cards that are readable during the zoom are drawn once, in small portions, and then copied.
       Without this one frame takes up to 0.4 s on a computer without a graphics card. */
    let atlas = null, slot = null, job = 0, heap = null;
    function prepare() {
      clearTimeout(job); atlas = heap = null;
      const near = [], dx = L.W / SEE * .62, dy = L.H / SEE * .62, bx = cx[bank], by = cy[bank];
      for (let i = 0; i < words.length; i++) if (Math.abs(cx[i] - bx) < dx && Math.abs(cy[i] - by) < dy) near.push(i);
      const cols = Math.floor(4096 / SW), c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true }), where = new Map();
      c.width = cols * SW; c.height = Math.ceil(near.length / cols) * SH;
      let k = 0;
      const some = () => {
        const t0 = performance.now();
        while (k < near.length && performance.now() - t0 < 12) {
          const i = near[k], sx = k % cols * SW, sy = Math.floor(k / cols) * SH;
          x.setTransform(1, 0, 0, 1, sx + SW / 2, sy + SH / 2); C.draw(x, SW, words[i], C.levels[level[i]]); where.set(i, [sx, sy]); k++;
        }
        if (k < near.length) job = setTimeout(some, 4);
        else {
          atlas = c; slot = where;
          const h = document.createElement("canvas"); h.width = cv.width; h.height = cv.height;   // the end of the zoom is one picture that gets smaller
          paint(rest, h.getContext("2d")); heap = h;
        }
      };
      some();
    }

    /* X, Y, w, r: functions of the card number, in px of the page */
    const rest = (i, m) => { m[0] = L.sx + (cx[i] - L.mx) * L.small; m[1] = L.sy + (cy[i] - L.my) * L.small; m[2] = L.small; m[3] = turn[i]; };
    function paint(place, ctx = pen) {
      const n = words.length, d = L.dpr, big = [], m = [0, 0, 0, 0];
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
      const px = paint.x || (paint.x = new Float32Array(n)), py = paint.y || (paint.y = new Float32Array(n)), pw = paint.w || (paint.w = new Float32Array(n)), pr = paint.r || (paint.r = new Float32Array(n));
      for (let i = 0; i < n; i++) {
        place(i, m);
        const w = m[2], out = m[0] < -w || m[0] > L.W + w || m[1] < -w || m[1] > L.H + w;
        px[i] = m[0]; py[i] = m[1]; pw[i] = out ? 0 : w; pr[i] = m[3];
        if (!out && w > SEE) big.push(i);
      }
      const at = (i, dx, dy) => { const c = Math.cos(pr[i]) * d, s = Math.sin(pr[i]) * d; ctx.setTransform(c, s, -s, c, (px[i] + dx) * d, (py[i] + dy) * d); };
      if (big.length) {
        big.sort((a, b) => (a === bank) - (b === bank) || lift[a] - lift[b]);
        for (const i of big) {
          const w = pw[i];
          ctx.fillStyle = "rgba(36,53,92,.34)"; at(i, w * .008, w * .016); ctx.fillRect(-w / 2, -w * .3, w, w * .6);
          at(i, 0, 0);
          const p = atlas && w < 2 * SW && slot.get(i);
          if (p) ctx.drawImage(atlas, p[0] + .5, p[1] + .5, SW - 1, SH - 1, -w / 2, -w * .3, w, w * .6);
          else if (w < 2 * SW && !atlas) { ctx.fillStyle = C.paper[C.levels[level[i]]]; ctx.fillRect(-w / 2, -w * .3, w, w * .6); ctx.fillStyle = "rgba(20,32,27,.72)"; const l = w * Math.min(.84, .1 + .07 * words[i].length); ctx.fillRect(-l / 2, w * -.02, l, w * .14); }   // the pictures are not ready yet
          else C.draw(ctx, w, words[i], C.levels[level[i]]);
        }
        return;
      }
      ctx.fillStyle = "rgba(36,53,92,.34)";
      for (let i = 0; i < n; i++) if (pw[i] > 20) { const w = pw[i]; at(i, w * .03, w * .06); ctx.fillRect(-w / 2, -w * .3, w, w * .6); }
      for (let lv = 0; lv < 6; lv++) {
        if (lv < 2) { ctx.fillStyle = "#93a6c4"; for (let i = first[lv]; i < first[lv + 1]; i++) { const w = pw[i]; if (w) { at(i, 0, 0); ctx.fillRect(-w * .54, -w * .335, w * 1.08, w * .67); } } }   // white cards need an edge on a white page
        ctx.fillStyle = C.paper[C.levels[lv]];
        for (let i = first[lv]; i < first[lv + 1]; i++) { const w = pw[i]; if (w) { at(i, 0, 0); ctx.fillRect(-w / 2, -w * .29, w, w * .58); } }
      }
      ctx.fillStyle = "rgba(20,32,27,.72)";                    // the word is too small to read here, so it is a line with the length of the word
      for (let i = 0; i < n; i++) { const w = pw[i]; if (w > 5) { const l = w * Math.min(.84, .1 + .07 * words[i].length); at(i, 0, 0); ctx.fillRect(-l / 2, w * -.02, l, w * .14); } }
    }

    /* t = 0: one card, the same picture as scene 1. t = 1: all cards. */
    function zoom(t) {
      const a = L.start, e = ease(t), s = a.w * Math.pow(L.small / a.w, e), bx = cx[bank], by = cy[bank];
      const X = mix(a.x, L.sx + (bx - L.mx) * L.small, e), Y = mix(a.y, L.sy + (by - L.my) * L.small, e), far = 1 + 1.6 * Math.pow(1 - part(t, 0, .3), 2);
      if (heap && s < 1.5 * L.small) {
        const k = s / L.small, d = L.dpr; pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, cv.width, cv.height);
        pen.drawImage(heap, (X + (L.mx - bx) * s - L.sx * k) * d, (Y + (L.my - by) * s - L.sy * k) * d, cv.width * k, cv.height * k); return;
      }
      paint((i, m) => { m[0] = X + (cx[i] - bx) * s * far; m[1] = Y + (cy[i] - by) * s * far; m[2] = s; m[3] = turn[i]; });
    }
    function sort(t) {
      paint((i, m) => {
        const from = level[i] * .1 + late[i] * .14, e = ease(part(t, from, from + .36)), arc = Math.sin(Math.PI * e);
        m[0] = mix(L.sx + (cx[i] - L.mx) * L.small, L.tx[i], e); m[1] = mix(L.sy + (cy[i] - L.my) * L.small, L.ty[i], e) - arc * L.H * (.05 + .12 * lift[i]);
        m[2] = mix(L.small, L.step * .93, e) * (1 + .5 * arc); m[3] = turn[i] * (1 - .8 * e) + arc * (lift[i] - .5) * 2.4;
      });
    }

    /* The lens shows the card under the pointer in a size that can be read */
    function look(i) {
      pick = i;
      const lv = level[i], x = L.tx[i], y = L.ty[i], off = L.H * .035;
      // the two highest piles have no room above them, so their card lies over the lower neighbour
      const col = lv === 2 ? 1 : lv === 3 ? 4 : lv, roof = L.floor - Math.ceil((first[col + 1] - first[col]) / L.per) * L.step * .62;
      const lw = Math.min(L.W * (D.tall ? .3 : .155), lv === 3 && D.tall ? L.W - 6 - (L.pad + 4 * (L.colW + L.gap) - 4) : 1e4), lh = lw * .6;
      let lx = L.pad + col * (L.colW + L.gap) + L.colW / 2 - lw / 2;
      if (lv === 2) lx = Math.min(lx, L.pad + 2 * (L.colW + L.gap) - 6 - lw);
      if (lv === 3) lx = Math.max(lx, L.pad + 4 * (L.colW + L.gap) - 4);
      lx = D.clamp(lx, 6, L.W - lw - 6);
      const side = col !== lv, ly = side ? D.clamp(y - lh / 2, L.top, roof - lh - off) : roof - lh - off;
      lens.style.width = `${lw}px`; lens.style.transform = `translate(${lx}px, ${ly}px) rotate(${lv % 2 ? 2 : -2.5}deg)`; lens.style.background = C.paper[C.levels[level[i]]];
      lens.innerHTML = C.front(words[i], C.levels[level[i]]);
      lens.setAttribute("aria-valuenow", i + 1); lens.setAttribute("aria-valuetext", `${words[i]}, level ${C.levels[level[i]]}`);
      const ex = side ? (lv === 2 ? lx + lw : lx) : D.clamp(x, lx + 6, lx + lw - 6), ey = side ? ly + lh / 2 : ly + lh, q = Math.max(4, L.H * .0065), bend = L.H * .02;
      $("path", mark).setAttribute("d", `M${ex} ${ey}Q${(ex + x) / 2 + (side ? 0 : bend)} ${(ey + y) / 2 - (side ? bend : 0)} ${x} ${y - q}a${q} ${q} 0 1 0 1 0`);
    }
    function under(e) {
      const b = el.getBoundingClientRect(), x = e.clientX - b.left - L.pad, y = L.floor - (e.clientY - b.top), lv = Math.floor((x + L.gap / 2) / (L.colW + L.gap));
      if (lv < 0 || lv > 5 || y < 0) return -1;
      const row = Math.floor(y / (L.step * .62));
      const c = Math.floor((x - lv * (L.colW + L.gap)) / L.step - wobble(lv, row)), i = first[lv] + row * L.per + c;
      return c >= 0 && c < L.per && i < first[lv + 1] ? i : -1;
    }
    const ready = () => words && D.step === 1 && !(run && run.running);
    cv.addEventListener("pointermove", e => { if (e.pointerType !== "mouse" || !ready()) return; const i = under(e); if (i >= 0 && i !== pick) look(i); });
    let down = null;
    cv.addEventListener("pointerdown", e => { down = [e.clientX, e.clientY]; });
    cv.addEventListener("pointerup", e => {                    // a tap on a pile reads a card, a tap elsewhere goes on
      if (e.pointerType === "mouse" || !ready() || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return;
      const i = under(e); if (i >= 0) { look(i); e.stopPropagation(); }
    });
    lens.addEventListener("keydown", e => {
      const d = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: L.per, ArrowDown: -L.per, Home: -1e6, End: 1e6 }[e.key];
      if (d && ready()) { e.preventDefault(); look(D.clamp(pick + d, 0, words.length - 1)); }
    });

    function final(s) { layout(); s ? sort(1) : zoom(1); if (s) look(pick); el.classList.add("done"); }

    D.scene(4, {
      steps: 2, cut: [3],
      show(s, { animate, entering, from, prev }) {
        if (run) run.stop();
        if (!words) { el.classList.remove("done"); D.load("words").then(d => { if (!words) take(d); if (D.now.id === 4) this.show(D.step, { animate, entering, from, prev }); }); return; }
        layout(); if (entering) pick = bank;
        if (!animate) return final(s);
        if (entering && s === 0) {
          if (prev === 3) $("#s3").classList.add("handed");    // the card moves over to the canvas
          run = D.play(el, 4200, zoom);
        } else if (s === 1) run = D.play(el, 3000, t => { sort(t); if (t === 1) look(pick); });
        else run = D.play(el, 1200, t => sort(1 - t));
      },
      busy: () => !!run && run.running, finish() { if (run) run.finish(); },
      resize() { this.finish(); if (words) final(D.step); }, print() {
        if (!words) return;
        final(1);                                              // a PDF puts white under a transparent canvas, so the page is painted here too
        pen.setTransform(1, 0, 0, 1, 0, 0); pen.globalCompositeOperation = "destination-over"; pen.fillStyle = "#d3deeb";
        const q = cv.width / 1920; for (let v = 0; v < 1920; v += 48) { pen.fillRect(v * q, 0, q, cv.height); pen.fillRect(0, v * q, cv.width, q); }
        pen.fillStyle = "#eef2f7"; pen.fillRect(0, 0, cv.width, cv.height); pen.globalCompositeOperation = "source-over";
      }
    });
    D.later.push({ for: [4], run: () => D.load("words").then(d => { if (!words) take(d); layout(); }) });
  });
})();

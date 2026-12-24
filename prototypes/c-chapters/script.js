// Prototype C (chapters): the menu, the section marker, the first-screen DYNA4 clip, and the robot-arm drawing in the thesis chapter.
// A 3-link planar arm solved in closed form, with a faint cloud of sampled
// solutions in two families (elbow up, elbow down). Pointer or finger moves the target.
(() => {
  'use strict';
  const d = document;

  /* phone menu: close it after choosing a section, on Escape, and on a click outside */
  const menu = d.querySelector('.menu');
  if (menu) {
    menu.addEventListener('click', e => { if (e.target.closest('a')) menu.open = false; });
    d.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); } });
    d.addEventListener('click', e => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
  }

  /* the section you are reading: marked in the bar under the header, which scrolls sideways on narrow screens to keep it in view */
  {
    const bar = document.querySelector('.subnav-in');
    const links = bar ? [...bar.querySelectorAll('a')] : [];
    const secs = links.map(a => document.getElementById(a.hash.slice(1))).filter(Boolean);
    if (secs.length === links.length && secs.length) {
      let cur = null, queued = false;
      const update = () => {
        queued = false;
        const line = innerHeight * .35;
        let hit = secs[0];
        for (const s of secs) { if (s.getBoundingClientRect().top <= line) hit = s; else break; }
        // the last section may be too short to reach the line: at the very bottom it counts as read
        if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) hit = secs[secs.length - 1];
        if (hit === cur) return;
        cur = hit;
        for (const a of links) {
          if (a.hash === '#' + hit.id) {
            a.setAttribute('aria-current', 'true');
            if (bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: a.offsetLeft - bar.offsetLeft - 12, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
          } else a.removeAttribute('aria-current');
        }
      };
      const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
      addEventListener('scroll', queue, { passive: true });
      addEventListener('resize', queue);
      update();
    }
  }

  /* skeletons: each lazy picture keeps its placeholder sweep until it has loaded */
  for (const im of d.querySelectorAll('img[loading=lazy]')) {
    const done = () => im.classList.add('in');
    if (im.complete && im.naturalWidth) done();
    else { im.addEventListener('load', done, { once: true }); im.addEventListener('error', done, { once: true }); }
  }

  /* The first screen's DYNA4 clip: muted, looped, and only playing while it is on screen in a visible tab.
     It stays on its poster with reduced motion, with Save-Data, without JS, or once paused with the button. */
  {
    const v = document.querySelector('.reel-v');
    const btn = document.querySelector('.reel-btn');
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    if (v && btn && v.canPlayType && 'IntersectionObserver' in window) {
      const saveData = navigator.connection && navigator.connection.saveData;
      let want = !still.matches && !saveData, onScreen = true;
      const label = () => {
        btn.querySelector('span').textContent = want ? 'Pause video' : 'Play video';
        btn.querySelector('use').setAttribute('href', want ? '#i-pause' : '#i-play');
      };
      const sync = () => {
        const go = want && onScreen && !document.hidden;
        if (go && v.paused) { v.preload = 'auto'; const p = v.play(); if (p) p.catch(() => { want = false; label(); }); }
        else if (!go && !v.paused) v.pause();
      };
      btn.hidden = false;
      btn.addEventListener('click', () => { want = !want; label(); sync(); });
      new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); }).observe(v);
      document.addEventListener('visibilitychange', sync);
      still.addEventListener('change', () => { if (still.matches) { want = false; label(); sync(); } });
      label(); // the observer's first report starts the clip, after the first paint
    }
  }

  (() => {
    const tile = d.querySelector('.thesis-pic');
    const box = tile && tile.querySelector('.arm-box');
    const cv = box && box.querySelector('.arm-cv');
    const ctx = cv && cv.getContext('2d');
    if (!ctx) return null;
    const stage = box.querySelector('.stage');
    const cap = box.querySelector('.arm-cap');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const TAU = Math.PI * 2, N = 14;              // samples per family
    const SIG = [.07, .12, .2];                     // spread per joint (rad): an illustration, not fitted to anything
    // The field is asphalt in both colour schemes, so the colours are fixed.
    const INK = '#f4f5f2', UP = [214, 218, 214], DOWN = [255, 106, 19];
    const LINE = 'rgba(244,245,242,.16)', MUTE = 'rgba(244,245,242,.5)', LABEL = 'rgba(244,245,242,.78)';
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

    // Fixed, seeded noise: each sample keeps its identity and drifts slowly on a circle in
    // noise space, so the cloud breathes but its spread stays the same.
    let seed = 20240;
    const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let x = Math.imul(seed ^ seed >>> 15, 1 | seed); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
    const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(TAU * rnd());
    const noise = Array.from({ length: 2 * N }, () => ({ a: [gauss(), gauss(), gauss()], b: [gauss(), gauss(), gauss()], p: rnd() * TAU, w: .35 + rnd() * .5 }));

    let held = false;
    let W = 300, H = 200, dpr = 1, R = 100, L1 = 40, L2 = 36, L3 = 24, ox = 150, oy = 180, base = 14, field = '#232628';
    let elbow = -1, ang = null, fams = null;
    let tx = 0, ty = 0, gx = 0, gy = 0;            // smoothed target and goal (shoulder frame, y up)
    let mode = 'idle', touchTimer = 0, t = 0, raf = 0, last = 0, lastDraw = 0, onScreen = false;

    const mix = (k, a) => `rgba(${[0, 1, 2].map(i => Math.round(DOWN[i] + (UP[i] - DOWN[i]) * k)).join(',')},${a})`;

    function layout() {
      const r = stage.getBoundingClientRect();
      W = Math.max(160, r.width); H = Math.max(160, r.height);
      dpr = Math.min(2, devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      field = getComputedStyle(tile).backgroundColor;
      // The arm stands on a floor just above the caption and reaches almost to the top of the field.
      // Its reach envelope can run past the sides of the field: it is cropped, not shrunk.
      base = clamp(W * .016, 9, 16);
      const floor = cap.offsetTop - clamp(H * .03, 8, 20);
      R = Math.max(60, Math.min(W * .74, (floor - base - 28) * .92));
      L1 = .4 * R; L2 = .36 * R; L3 = .24 * R;
      ox = W / 2; oy = floor - base;
    }

    // Closed form: fix the gripper direction (along the ray from the shoulder, tilted down
    // towards a grasp from above while there is room), then solve the 2-link problem for the
    // wrist with the law of cosines. s = -1 and s = +1 are the two branches.
    function solve(px, py) {
      py = Math.max(py, .05 * R);
      const dist = Math.hypot(px, py), lo = L3 + Math.abs(L1 - L2) + 2, hi = L1 + L2 + L3 - .5;
      const k = clamp(dist, lo, hi) / dist;
      px *= k; py *= k;
      const ray = Math.atan2(py, px);
      const phi = ray - .75 * clamp(Math.cos(ray) / .35, -1, 1) * clamp((hi - dist * k) / (.25 * R), 0, 1);
      const wx = px - L3 * Math.cos(phi), wy = py - L3 * Math.sin(phi);
      const c2 = clamp((wx * wx + wy * wy - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1);
      const sol = s => {
        const t2 = s * Math.acos(c2), t1 = Math.atan2(wy, wx) - Math.atan2(L2 * Math.sin(t2), L1 + L2 * Math.cos(t2));
        return [t1, t2, phi - t1 - t2];
      };
      // Which branch has its elbow above the shoulder-wrist line: s = -1 when the wrist is to the
      // right. Blend in a narrow band around the vertical (where "up" is ambiguous) so colours never jump.
      const e = clamp(.5 + wx / (.1 * R), 0, 1), u = e * e * (3 - 2 * e);
      return [{ q: sol(-1), up: u }, { q: sol(1), up: 1 - u }];
    }
    function pick(f) {
      // Keep the elbow on the same side until it would dip towards the floor.
      let a = f[elbow < 0 ? 0 : 1].q;
      if (L1 * Math.sin(a[0]) < .12 * R) {
        const b = f[elbow < 0 ? 1 : 0].q;
        if (Math.sin(b[0]) > Math.sin(a[0])) { a = b; elbow = -elbow; }
      }
      return a;
    }
    const fk = q => {
      const a1 = q[0], a2 = a1 + q[1], a3 = a2 + q[2];
      const ex = L1 * Math.cos(a1), ey = L1 * Math.sin(a1), wx = ex + L2 * Math.cos(a2), wy = ey + L2 * Math.sin(a2);
      return [ex, ey, wx, wy, wx + L3 * Math.cos(a3), wy + L3 * Math.sin(a3), a3];
    };
    const X = x => ox + x, Y = y => oy - y;

    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      // workspace: reach envelope and floor
      ctx.strokeStyle = LINE; ctx.lineWidth = 1;
      ctx.setLineDash([2, 6]); ctx.beginPath(); ctx.arc(ox, oy, R, Math.PI, TAU); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(0, oy + base + .5); ctx.lineTo(W, oy + base + .5); ctx.stroke();
      // the two sampled families, one path each; the floor hides whatever would dip below it
      const drift = reduce.matches ? 0 : t;
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, oy + base); ctx.clip();
      fams.forEach((f, fi) => {
        const tips = [];
        ctx.beginPath();
        for (let i = 0; i < N; i++) {
          const z = noise[fi * N + i], c = Math.cos(z.w * drift + z.p), s = Math.sin(z.w * drift + z.p);
          const p = fk(f.q.map((v, j) => v + SIG[j] * (z.a[j] * c + z.b[j] * s)));
          ctx.moveTo(ox, oy); ctx.lineTo(X(p[0]), Y(p[1])); ctx.lineTo(X(p[2]), Y(p[3])); ctx.lineTo(X(p[4]), Y(p[5]));
          tips.push(p[4], p[5]);
        }
        ctx.strokeStyle = mix(f.up, .34 + .14 * (1 - f.up)); ctx.lineWidth = 1.3; ctx.stroke();
        ctx.fillStyle = mix(f.up, .8);
        ctx.beginPath();
        for (let i = 0; i < tips.length; i += 2) { ctx.moveTo(X(tips[i]) + 2, Y(tips[i + 1])); ctx.arc(X(tips[i]), Y(tips[i + 1]), 2, 0, TAU); }
        ctx.fill();
      });
      ctx.restore();
      // each family named in place, just outside its elbow
      const upFirst = fams[0].up >= fams[1].up;
      ctx.font = `500 ${W < 420 ? 13 : 14}px 'IBM Plex Sans', system-ui, sans-serif`;
      ctx.textBaseline = 'middle';
      fams.forEach((f, fi) => {
        const p = fk(f.q), wl = Math.hypot(p[2], p[3]) || 1, ux = p[2] / wl, uy = p[3] / wl;
        const along = p[0] * ux + p[1] * uy;
        let nx = p[0] - along * ux, ny = p[1] - along * uy;
        const nl = Math.hypot(nx, ny);
        if (nl < 1) { nx = -uy * (fi ? -1 : 1); ny = ux * (fi ? -1 : 1); } else { nx /= nl; ny /= nl; }
        const text = (fi === 0) === upFirst ? 'elbow up' : 'elbow down';
        const lx = X(p[0] + nx * R * .1), ly = Y(p[1] + ny * R * .1);
        const tw = ctx.measureText(text).width, left = nx < -.2, sx = left ? lx - tw - 14 : lx;
        const cx = clamp(sx, 8, W - tw - 22), cy = clamp(ly, 14, oy + base - 12);
        ctx.fillStyle = mix(f.up, 1);
        ctx.beginPath(); ctx.arc(cx + 4, cy, 3.5, 0, TAU); ctx.fill();
        ctx.fillStyle = LABEL; ctx.fillText(text, cx + 14, cy);
      });
      // target crosshair, in the accent (dashed when out of reach)
      const far = Math.hypot(gx, gy) > L1 + L2 + L3 || gy < 0;
      const sx = X(gx), sy = Y(gy), cr = clamp(R * .04, 6, 11);
      ctx.strokeStyle = far ? MUTE : '#ff6a13'; ctx.lineWidth = 1.6;
      if (far) ctx.setLineDash([2, 3]);
      ctx.beginPath(); ctx.arc(sx, sy, cr, 0, TAU);
      ctx.moveTo(sx - cr * 1.8, sy); ctx.lineTo(sx - cr * .8, sy); ctx.moveTo(sx + cr * .8, sy); ctx.lineTo(sx + cr * 1.8, sy);
      ctx.moveTo(sx, sy - cr * 1.8); ctx.lineTo(sx, sy - cr * .8); ctx.moveTo(sx, sy + cr * .8); ctx.lineTo(sx, sy + cr * 1.8);
      ctx.stroke(); ctx.setLineDash([]);
      // pedestal
      const bw = clamp(R * .1, 14, 30);
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.moveTo(ox - bw, oy + base); ctx.lineTo(ox - bw * .66, oy); ctx.lineTo(ox + bw * .66, oy); ctx.lineTo(ox + bw, oy + base); ctx.closePath(); ctx.fill();
      // the solved arm
      const p = fk(ang), g = clamp(R * .04, 4.5, 9);
      const gxp = p[2] + (L3 - g * 1.6) * Math.cos(p[6]), gyp = p[3] + (L3 - g * 1.6) * Math.sin(p[6]);
      ctx.strokeStyle = INK;
      [[0, 0, p[0], p[1], .07], [p[0], p[1], p[2], p[3], .054], [p[2], p[3], gxp, gyp, .04]].forEach(([a, b, c, e, w]) => {
        ctx.lineWidth = Math.max(3, R * w); ctx.beginPath(); ctx.moveTo(X(a), Y(b)); ctx.lineTo(X(c), Y(e)); ctx.stroke();
      });
      // gripper: a bracket across the last link
      const cx = Math.cos(p[6]), cy = Math.sin(p[6]), nx = -cy, ny = cx;
      ctx.lineWidth = Math.max(2, R * .013);
      ctx.beginPath();
      ctx.moveTo(X(gxp + nx * g + cx * g * 1.6), Y(gyp + ny * g + cy * g * 1.6)); ctx.lineTo(X(gxp + nx * g), Y(gyp + ny * g));
      ctx.lineTo(X(gxp - nx * g), Y(gyp - ny * g)); ctx.lineTo(X(gxp - nx * g + cx * g * 1.6), Y(gyp - ny * g + cy * g * 1.6));
      ctx.stroke();
      // joints
      ctx.fillStyle = field; ctx.lineWidth = 2.5;
      [[0, 0, .046], [p[0], p[1], .036], [p[2], p[3], .028]].forEach(([a, b, r]) => {
        ctx.beginPath(); ctx.arc(X(a), Y(b), Math.max(3.5, R * r), 0, TAU); ctx.fill(); ctx.stroke();
      });
    }

    function update(dt) {
      if (mode === 'idle' && dt) { gx = R * .56 * Math.sin(t * .36); gy = R * (.5 + .16 * Math.sin(t * .72 + .9)); }
      const kt = dt ? 1 - Math.exp(-dt * (mode === 'idle' ? 5 : 11)) : 1;
      tx += (gx - tx) * kt; ty += (gy - ty) * kt;
      fams = solve(tx, ty);
      const sol = pick(fams), ka = dt ? 1 - Math.exp(-dt * 20) : 1;
      ang = ang ? ang.map((v, i) => v + wrap(sol[i] - v) * ka) : sol;
    }

    const running = () => onScreen && !held && !d.hidden && !reduce.matches;
    function frame(now) {
      raf = 0;
      const dt = Math.min(.05, (now - last) / 1000);
      last = now; t += dt;
      update(dt);
      // Idle motion is slow: 30 frames a second are plenty and halve the work.
      if (mode !== 'idle' || now - lastDraw > 31) { draw(); lastDraw = now; }
      if (running()) raf = requestAnimationFrame(frame);
    }
    function sync() {
      if (running()) { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
      else if (raf) { cancelAnimationFrame(raf); raf = 0; }
    }
    // A fixed, readable pose for reduced motion and the first frame.
    function staticPose() {
      gx = tx = R * .5; gy = ty = R * .52;
      elbow = -1; ang = null; t = 0;
      update(0); draw();
    }

    function follow(e) {
      const r = stage.getBoundingClientRect();
      gx = e.clientX - r.left - ox; gy = oy - (e.clientY - r.top);
      mode = 'follow';
      if (!raf) { tx = gx; ty = gy; update(0); draw(); }   // reduced motion or paused: jump straight there
    }
    function release() {
      mode = 'idle';
      if (reduce.matches) staticPose();
    }
    box.addEventListener('pointermove', e => { if (e.pointerType !== 'touch' || mode === 'follow') follow(e); });
    box.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { clearTimeout(touchTimer); follow(e); } });
    box.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') release(); });
    const touchEnd = e => { if (e.pointerType === 'touch') { clearTimeout(touchTimer); touchTimer = setTimeout(release, 1600); } };
    box.addEventListener('pointerup', touchEnd);
    box.addEventListener('pointercancel', touchEnd);

    layout(); staticPose();
    // the arm moves for as long as it is on screen, so it gets its own pause button (WCAG 2.2.2)
    const armBtn = tile.querySelector('.arm-btn');
    if (armBtn) {
      const armLabel = () => {
        armBtn.querySelector('span').textContent = held ? 'Play animation' : 'Pause animation';
        armBtn.querySelector('use').setAttribute('href', held ? '#i-play' : '#i-pause');
      };
      const show = () => { armBtn.hidden = reduce.matches; };
      armBtn.addEventListener('click', () => { held = !held; armLabel(); sync(); });
      reduce.addEventListener('change', show); show(); armLabel();
    }
    const resized = new ResizeObserver(() => { layout(); if (raf) update(0); else staticPose(); draw(); });
    resized.observe(stage);
    const seen = new IntersectionObserver(([en]) => { onScreen = en.isIntersecting; sync(); });
    seen.observe(tile);
    d.addEventListener('visibilitychange', sync);
    reduce.addEventListener('change', () => { staticPose(); sync(); });
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { field = getComputedStyle(tile).backgroundColor; if (!raf) draw(); });
    if (d.fonts) d.fonts.ready.then(() => { layout(); if (!raf) staticPose(); });
  })();
})();

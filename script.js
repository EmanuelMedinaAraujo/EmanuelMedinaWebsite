// Prototype A: header state, the menu, the section marker, the first-screen clip, the thesis arm figure and enlarged screenshots.
// Everything here is an enhancement: the page is complete without it.
{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  /* skeletons: each content picture keeps its placeholder sweep until it has loaded */
  for (const im of document.querySelectorAll('img[decoding=async]')) {
    const done = () => im.classList.add('in');
    if (im.complete && im.naturalWidth) done();
    else { im.addEventListener('load', done, { once: true }); im.addEventListener('error', done, { once: true }); }
  }

  /* header turns solid once the page scrolls */
  const hdr = document.querySelector('.hdr');
  const setHdr = () => hdr.classList.toggle('solid', scrollY > 24);
  setHdr();
  addEventListener('scroll', setHdr, { passive: true });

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

  /* small-screen menu: a <details>, so it also works without JS */
  const menu = document.querySelector('.menu');
  menu.addEventListener('click', e => { if (e.target.closest('a')) menu.open = false; });
  document.addEventListener('click', e => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); }
  });

  let opener = null;

  /* enlarge a screenshot */
  const zoomed = document.querySelector('dialog.zoomed');
  if (zoomed && typeof zoomed.showModal === 'function') {
    let zimg = null; // made on first use, so the page holds no empty image
    const zimgGet = () => {
      if (!zimg) { zimg = document.createElement('img'); zimg.width = 1920; zimg.height = 1080; zimg.alt = ''; zoomed.prepend(zimg); }
      return zimg;
    };
    document.querySelectorAll('a.zoom').forEach(a => a.addEventListener('click', e => {
      e.preventDefault();
      opener = a;
      const z = zimgGet();
      z.src = a.href;
      z.alt = a.querySelector('img').alt;
      zoomed.showModal();
    }));
    zoomed.addEventListener('click', () => zoomed.close());
    zoomed.addEventListener('close', () => { if (opener) opener.focus({ preventScroll: true }); opener = null; });
  }

  /* The first screen's DYNA4 clip: muted, looped, and only playing while it is on screen in a visible tab.
     It stays on its poster with reduced motion, with Save-Data, without JS, or once paused with the button. */
  {
    const v = document.querySelector('.reel-v');
    const btn = document.querySelector('.reel-btn');
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    if (v && btn && v.canPlayType && 'IntersectionObserver' in window) {
      const saveData = navigator.connection && navigator.connection.saveData;
      // the pictures come first: the clip waits for the page's load event (poster and project pictures in),
      // or 4 s at most, so a slow image never keeps it from starting
      let want = !still.matches && !saveData, onScreen = true, loaded = document.readyState === 'complete';
      const label = () => {
        btn.querySelector('span').textContent = want ? 'Pause video' : 'Play video';
        btn.querySelector('use').setAttribute('href', want ? '#i-pause' : '#i-play');
      };
      const sync = () => {
        const go = want && loaded && onScreen && !document.hidden;
        if (go && v.paused) { v.preload = 'auto'; const p = v.play(); if (p) p.catch(() => { want = false; label(); }); }
        else if (!go && !v.paused) v.pause();
      };
      btn.hidden = false;
      btn.addEventListener('click', () => { want = !want; label(); sync(); });
      new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); }).observe(v);
      document.addEventListener('visibilitychange', sync);
      still.addEventListener('change', () => { if (still.matches) { want = false; label(); sync(); } });
      if (!loaded) {
        const go = () => { if (!loaded) { loaded = true; sync(); } };
        addEventListener('load', go, { once: true });
        setTimeout(go, 4000);
      }
      label(); // the observer's first report starts the clip once the page has loaded
    }
  }

  /* The thesis figure: a planar 3-joint arm reaching a target, with a cloud of joint configurations
     sampled from two families (elbow up, elbow down). An illustration of the thesis problem, not data.
     The static SVG in the page is the same scene, shown before this runs, without JS and with reduced motion. */
  const hero = document.querySelector('.arm-fig'); // the arm sits next to the thesis results, on the machine-learning page
  const box = hero && hero.querySelector('.fig-box');
  const cvs = box && box.querySelector('canvas');
  const ctx = cvs && cvs.getContext && cvs.getContext('2d');
  if (ctx) {
    const css = getComputedStyle(document.documentElement);
    const INK = css.getPropertyValue('--ink').trim() || '#f3f4f1';
    const BG = css.getPropertyValue('--bg').trim() || '#1f2224';
    const MUTE = css.getPropertyValue('--mute').trim() || '#a7acae';
    const ACC_INK = css.getPropertyValue('--acc-ink').trim() || '#ff9a5c';
    const UP = '243,244,241', DOWN = '255,106,19';

    // arm and sampling model: keep in sync with the generator of the static SVG
    const L1 = .40, L2 = .33, L3 = .27;
    const MU = [.15, -.1], SF = .42, SIGN = [1, -1];
    const P_UP = .56, P_OUT = .14, SQ = .03, SQ_OUT = .15;
    const TAU = Math.PI * 2, BX = 1.9, X0 = 1.05, Y0 = 1.08; // the scene's window, as in the SVG viewBox
    const drift = t => {
      const a = 1.96 + .24 * Math.sin(t * TAU / 43), r = .72 + .1 * Math.sin(t * TAU / 31 + 1.3);
      return [r * Math.cos(a), r * Math.sin(a)];
    };
    const gauss = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * Math.random()); };
    const q = [0, 0, 0];
    const solve = (tx, ty, phi, s) => {
      const wx = tx - L3 * Math.cos(phi), wy = ty - L3 * Math.sin(phi);
      const c2 = (wx * wx + wy * wy - L1 * L1 - L2 * L2) / (2 * L1 * L2);
      if (c2 < -.995 || c2 > .995) return false;
      q[1] = s * Math.acos(c2);
      q[0] = Math.atan2(wy, wx) - Math.atan2(L2 * Math.sin(q[1]), L1 + L2 * Math.cos(q[1]));
      q[2] = phi - q[0] - q[1];
      return true;
    };
    const fk = (a, b, c, p) => {
      const a2 = a + b, a3 = a2 + c;
      p[2] = L1 * Math.cos(a); p[3] = L1 * Math.sin(a);
      p[4] = p[2] + L2 * Math.cos(a2); p[5] = p[3] + L2 * Math.sin(a2);
      p[6] = p[4] + L3 * Math.cos(a3); p[7] = p[5] + L3 * Math.sin(a3);
      return a3;
    };

    const N = 44;
    const spawn = (s, clock, aged) => {
      s.m = Math.random() < P_UP ? 0 : 1;
      s.zf = gauss(); s.z0 = gauss(); s.z1 = gauss(); s.z2 = gauss();
      s.out = Math.random() < P_OUT;
      s.life = 4.5 + Math.random() * 3.5;
      s.t0 = aged ? clock - Math.random() * s.life : clock;
      return s;
    };
    const samples = Array.from({ length: N }, () => spawn({ p: new Float32Array(8), f: 0, ok: false }, 0, true));
    const main = new Float32Array(8), alt = new Float32Array(8);
    let mainEnd = 0, altOk = false;

    let W = 0, H = 0, S = 1, dpr = 1;
    const resize = () => {
      const r = box.getBoundingClientRect();
      W = r.width; H = r.height; S = W / BX;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cvs.width = Math.max(1, Math.round(W * dpr));
      cvs.height = Math.max(1, Math.round(H * dpr));
    };
    const X = x => (x + X0) * S, Y = y => (Y0 - y) * S;
    let clock = 0, last = 0, lastDraw = 0, lastStep = 0, raf = 0, onScreen = true, ptr = null, ptrAt = -1e9, held = false;
    let T = drift(0);
    const ease = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

    // a family's label sits beside its elbow, on the side away from the line from base to target
    const label = (text, p, color) => {
      const ex = (p[2] + p[4]) / 2, ey = (p[3] + p[5]) / 2;
      const side = Math.sign(T[0] * ey - T[1] * ex) || 1;
      const len = Math.hypot(T[0], T[1]) || 1;
      const nx = -T[1] / len * side, ny = T[0] / len * side;
      const px = X(ex + nx * .11), py = Y(ey + ny * .11);
      ctx.fillStyle = color;
      ctx.textAlign = nx < 0 ? 'right' : 'left';
      ctx.fillText(text, px, py);
    };

    const draw = () => {
      const goal = ptr && performance.now() - ptrAt < 2600 ? ptr : drift(clock);
      const k = 1 - Math.exp(-lastStep / (ptr ? .7 : .45));
      T = [T[0] + (goal[0] - T[0]) * k, T[1] + (goal[1] - T[1]) * k];
      const th = Math.atan2(T[1], T[0]);

      for (const s of samples) {
        let age = clock - s.t0;
        if (age > s.life) { spawn(s, clock, false); age = 0; }
        s.f = ease(0, .9, age) * (1 - ease(s.life - 1.4, s.life, age));
        s.ok = solve(T[0], T[1], th + MU[s.m] + SF * s.zf, SIGN[s.m]);
        if (!s.ok) continue;
        const sq = s.out ? SQ_OUT : SQ;
        fk(q[0] + sq * s.z0, q[1] + sq * s.z1, q[2] + sq * s.z2, s.p);
      }
      if (solve(T[0], T[1], th + MU[0], SIGN[0])) mainEnd = fk(q[0], q[1], q[2], main);
      altOk = solve(T[0], T[1], th + MU[1], SIGN[1]);
      if (altOk) fk(q[0], q[1], q[2], alt);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      // reach circle and floor, faint
      ctx.strokeStyle = 'rgba(255,255,255,.14)';
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 7]);
      ctx.beginPath(); ctx.arc(X(0), Y(0), S, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(255,255,255,.1)';
      ctx.beginPath(); ctx.moveTo(X(-1.2), Y(0)); ctx.lineTo(X(1.2), Y(0)); ctx.stroke();

      // the cloud of sampled arms
      ctx.lineJoin = 'round';
      for (const s of samples) {
        if (!s.ok || s.f < .01) continue;
        const p = s.p;
        ctx.strokeStyle = `rgba(${s.m ? DOWN : UP},${((s.m ? .6 : .4) * s.f).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(p[2]), Y(p[3])); ctx.lineTo(X(p[4]), Y(p[5])); ctx.lineTo(X(p[6]), Y(p[7]));
        ctx.stroke();
        ctx.fillStyle = `rgba(${s.m ? DOWN : UP},${(.75 * s.f).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(X(p[6]), Y(p[7]), 2, 0, TAU); ctx.fill();
      }

      // the two families, labelled in place
      ctx.font = '500 15px Barlow, system-ui, sans-serif';
      ctx.textBaseline = 'middle';
      label('elbow up', main, MUTE);
      if (altOk) label('elbow down', alt, ACC_INK);

      // target: a ring with ticks, and a slow pulse
      const tx = X(T[0]), ty = Y(T[1]), tr = .05 * S;
      const pulse = (clock % 3.6) / 3.6;
      ctx.strokeStyle = `rgba(${UP},${(.35 * (1 - pulse)).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(tx, ty, tr * (1 + 1.3 * pulse), 0, TAU); ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(tx, ty, tr, 0, TAU); ctx.stroke();
      const t1 = .055 * S, t2 = .085 * S;
      ctx.beginPath();
      ctx.moveTo(tx - t2, ty); ctx.lineTo(tx - t1, ty); ctx.moveTo(tx + t1, ty); ctx.lineTo(tx + t2, ty);
      ctx.moveTo(tx, ty - t2); ctx.lineTo(tx, ty - t1); ctx.moveTo(tx, ty + t1); ctx.lineTo(tx, ty + t2);
      ctx.stroke();

      // the arm itself
      ctx.strokeStyle = INK;
      ctx.lineCap = 'round';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(main[2]), Y(main[3])); ctx.lineTo(X(main[4]), Y(main[5])); ctx.lineTo(X(main[6]), Y(main[7]));
      ctx.stroke();
      const ux = Math.cos(mainEnd), uy = Math.sin(mainEnd), g = .028, gl = .038, ex = main[6], ey = main[7];
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(X(ex + g * uy), Y(ey - g * ux)); ctx.lineTo(X(ex - g * uy), Y(ey + g * ux));
      ctx.moveTo(X(ex + g * uy), Y(ey - g * ux)); ctx.lineTo(X(ex + g * uy + gl * ux), Y(ey - g * ux + gl * uy));
      ctx.moveTo(X(ex - g * uy), Y(ey + g * ux)); ctx.lineTo(X(ex - g * uy + gl * ux), Y(ey + g * ux + gl * uy));
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.fillStyle = BG;
      for (const [x, y] of [[0, 0], [main[2], main[3]], [main[4], main[5]]]) {
        ctx.beginPath(); ctx.arc(X(x), Y(y), 5, 0, TAU); ctx.fill(); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(243,244,241,.55)';
      ctx.beginPath(); ctx.moveTo(X(-.075), Y(-.02)); ctx.lineTo(X(.075), Y(-.02)); ctx.stroke();
    };

    const frame = now => {
      raf = requestAnimationFrame(frame);
      if (now - lastDraw < 31) return; // about 30 frames a second is plenty for this
      lastStep = last ? Math.min(.1, (now - last) / 1000) : 0;
      last = now; lastDraw = now;
      clock += lastStep;
      draw();
    };
    const start = () => {
      if (raf || held || reduce.matches || !onScreen || document.hidden) return;
      last = 0;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };

    // the target follows a mouse over the figure, within reach; otherwise it drifts slowly
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      hero.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse') return;
        const r = box.getBoundingClientRect();
        const x = (e.clientX - r.left) / S - X0, y = Y0 - (e.clientY - r.top) / S;
        const a = Math.min(Math.PI + .15, Math.max(-.15, Math.atan2(y, x))), dist = Math.min(.9, Math.max(.32, Math.hypot(x, y)));
        ptr = [dist * Math.cos(a), dist * Math.sin(a)];
        ptrAt = performance.now();
      });
      hero.addEventListener('pointerleave', () => { ptr = null; });
    }

    const armBtn = hero.querySelector('.arm-btn');
    const armLabel = () => {
      armBtn.querySelector('span').textContent = held ? 'Play animation' : 'Pause animation';
      armBtn.querySelector('use').setAttribute('href', held ? '#i-play' : '#i-pause');
    };
    // the arm moves for as long as it is on screen, so it gets its own pause button (WCAG 2.2.2)
    if (armBtn) armBtn.addEventListener('click', () => { held = !held; armLabel(); held ? stop() : start(); });
    const enable = () => {
      if (armBtn) armBtn.hidden = reduce.matches;
      if (reduce.matches) { stop(); hero.classList.remove('live'); return; }
      resize();
      lastStep = 0;
      draw();
      requestAnimationFrame(() => hero.classList.add('live'));
      start();
    };
    const sizer = new ResizeObserver(() => { resize(); if (!raf && !reduce.matches) draw(); });
    sizer.observe(box);
    const seen = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; onScreen ? start() : stop(); });
    seen.observe(hero);
    document.addEventListener('visibilitychange', () => { document.hidden ? stop() : start(); });
    reduce.addEventListener('change', enable);
    if (!reduce.matches) document.fonts.ready.then(enable);
  }
}

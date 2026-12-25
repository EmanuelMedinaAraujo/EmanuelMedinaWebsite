// Prototype A: header state, the menu, the section marker, the first-screen clip and enlarged screenshots.
// Everything here is an enhancement: the page is complete without it.
{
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

  /* the next page, before you ask for it: once this one has loaded, fetch the pages in the menu into the browser cache
     (about 5 KB each, styles included), so a click shows the page at once. Any other page of the site is fetched when a
     finger or the pointer reaches its link. Not with Save-Data or on a 2G connection. */
  {
    const net = navigator.connection;
    const seen = new Set([location.pathname]);
    const warm = a => {
      if (!a || a.origin !== location.origin || a.hasAttribute('download') || seen.has(a.pathname)) return;
      if (!/(\/|\.html)$/.test(a.pathname)) return;
      seen.add(a.pathname);
      fetch(a.pathname, { priority: 'low' }).then(r => r.text()).catch(() => seen.delete(a.pathname));
    };
    if (!(net && (net.saveData || /2g/.test(net.effectiveType)))) {
      const menu = () => (window.requestIdleCallback || setTimeout)(() => document.querySelectorAll('.nav a').forEach(warm));
      if (document.readyState === 'complete') menu(); else addEventListener('load', menu, { once: true });
      for (const ev of ['pointerover', 'touchstart', 'focusin']) {
        document.addEventListener(ev, e => warm(e.target.closest && e.target.closest('a[href]')), { passive: true });
      }
    }
  }
}

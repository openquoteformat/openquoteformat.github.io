// Plain JS, no dependency. Network: the demo iframe the visitor asks for, and the 3D carousel (same-origin files) when it comes into view.
(function () {
  var esc = function (s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
  var fr = document.documentElement.lang === 'fr';

  // JSON highlighting
  document.querySelectorAll('pre[data-json]').forEach(function (pre) {
    var re = /("(?:\\.|[^"\\])*")(\s*:)?|(-?\d+(?:\.\d+)?)|(true|false|null)|([{}\[\],:])/g;
    var src = pre.textContent, out = '', last = 0, m;
    while ((m = re.exec(src))) {
      out += esc(src.slice(last, m.index));
      if (m[1] && m[2]) out += '<span class="k">' + esc(m[1]) + '</span><span class="p">' + m[2] + '</span>';
      else if (m[1]) out += '<span class="s">' + esc(m[1]) + '</span>';
      else if (m[3] || m[4]) out += '<span class="n">' + m[0] + '</span>';
      else out += '<span class="p">' + m[0] + '</span>';
      last = re.lastIndex;
    }
    pre.innerHTML = out + esc(src.slice(last));
    pre.tabIndex = 0;
  });

  // Copy buttons
  document.querySelectorAll('pre[data-copy]').forEach(function (pre) {
    var b = document.createElement('button');
    b.className = 'copybtn'; b.type = 'button'; b.textContent = fr ? 'Copier' : 'Copy';
    b.addEventListener('click', function () {
      if (!navigator.clipboard) return;
      navigator.clipboard.writeText(pre.textContent).then(function () {
        b.textContent = fr ? 'Copié' : 'Copied'; setTimeout(function () { b.textContent = fr ? 'Copier' : 'Copy'; }, 1500);
      });
    });
    pre.parentNode.appendChild(b);
    pre.tabIndex = 0;
  });

  // Tabs: WAI-ARIA tablist with arrow keys, Home and End. Without script every panel stays visible.
  document.querySelectorAll('[data-tabs]').forEach(function (root, n) {
    var panels = [].slice.call(root.querySelectorAll(':scope > .tabpanel'));
    if (!panels.length) return;
    var list = document.createElement('div');
    list.className = 'tablist'; list.setAttribute('role', 'tablist');
    list.setAttribute('aria-label', root.getAttribute('data-label') || '');
    var tabs = panels.map(function (p, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'tab'; b.setAttribute('role', 'tab');
      b.id = 'tab-' + n + '-' + i; b.textContent = p.getAttribute('data-tab');
      b.setAttribute('aria-controls', p.id || (p.id = 'panel-' + n + '-' + i));
      p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id); p.tabIndex = 0;
      b.addEventListener('click', function () { select(i, false); });
      list.appendChild(b);
      return b;
    });
    function select(i, focus) {
      tabs.forEach(function (b, j) {
        var on = i === j;
        b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1;
        panels[j].hidden = !on;
      });
      if (focus) tabs[i].focus();
    }
    list.addEventListener('keydown', function (e) {
      var i = tabs.indexOf(document.activeElement); if (i < 0) return;
      var k = e.key, j = k === 'ArrowRight' ? (i + 1) % tabs.length : k === 'ArrowLeft' ? (i + tabs.length - 1) % tabs.length : k === 'Home' ? 0 : k === 'End' ? tabs.length - 1 : -1;
      if (j < 0) return;
      e.preventDefault(); select(j, true);
    });
    root.insertBefore(list, panels[0]);
    root.classList.add('on');
    select(0, false);
  });

  // Live demo: the iframe loads only when asked (click, or a chip), never on its own.
  var box = document.getElementById('demobox');
  if (box) {
    var stage = document.getElementById('stage'), poster = document.getElementById('poster'), launch = document.getElementById('launch');
    var full = document.getElementById('demofull'), chips = [].slice.call(box.querySelectorAll('.chip'));
    var ex = box.getAttribute('data-ex'), vq = box.getAttribute('data-vq').replace(/&amp;/g, '&');
    var frame = null, product = 'pg_bio';
    var url = function () { return '/viewer/#example=' + ex + '&product=' + product + vq; };
    var mark = function () { chips.forEach(function (c) { c.setAttribute('aria-pressed', c.getAttribute('data-p') === product ? 'true' : 'false'); }); full.href = url(); };
    var start = function () {
      if (frame) return;
      frame = document.createElement('iframe');
      frame.title = fr ? 'Visualiseur OQF, démo en direct' : 'OQF viewer, live demo';
      frame.setAttribute('allow', 'fullscreen');
      frame.src = url();
      stage.appendChild(frame);
      poster.remove(); launch.remove();
    };
    launch.addEventListener('click', start);
    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        product = c.getAttribute('data-p'); mark();
        if (!frame) start(); else frame.src = url(); // same document, only the hash changes: the viewer follows it
      });
    });
    mark();
  }

  // Live 3D carousel: posters first; the 3D plugin (/assets/oqf-3d.js) and the slides load when the section comes into view.
  // Plays on its own, pauses while the mouse is over it, the tab is hidden or the visitor drags the model; a click opens the product.
  var car = document.getElementById('carousel');
  if (car) (function () {
    var L = +car.getAttribute('data-i'), vq = car.getAttribute('data-vq').replace(/&amp;/g, '&'), contains = car.getAttribute('data-contains');
    var stage = document.getElementById('cstage'), box = document.getElementById('c3d'), poster = document.getElementById('cposter');
    var bar = document.getElementById('cbar'), thumbs = [].slice.call(car.querySelectorAll('.cthumb'));
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var FULL = { car: 1, bicycle: 1, bench: 1, pergola: 1, gate: 1 }; // turn all around; the others sway in front of their wall
    var DUR = 7000, slides = null, idx = 0, h = null, elapsed = 0, last = 0, az = 0, base = 0, spin = true;
    var hover = false, down = null, moved = false, visible = false, raf = 0;
    var fmt = function (s) { return new Intl.NumberFormat(L ? 'fr-FR' : 'en-GB', { style: 'currency', currency: s.currency }).format(+s.total); };
    var href = function (s) { return '/viewer/#example=' + s.example + '&' + (s.state || 'product=' + s.product) + vq; };
    var set = function (id, v) { document.getElementById(id).textContent = v; };
    var caption = function (s) {
      set('ctrade', s.trade[L]); set('cname', s.name[L]); set('cprice', fmt(s));
      set('ckids', s.children.length ? contains + ' ' + s.children.map(function (c) { return c[0] + ' × ' + c[1][L]; }).join(', ') : '');
      document.getElementById('cgo').href = href(s);
    };
    var mark = function () {
      thumbs.forEach(function (t) { t.setAttribute('aria-selected', +t.getAttribute('data-i') === slides[idx].n ? 'true' : 'false'); });
      var cur = thumbs[slides[idx].n]; if (cur && cur.scrollIntoView && visible) cur.parentNode.scrollTo({ left: cur.offsetLeft - cur.parentNode.offsetLeft - 8, behavior: reduce ? 'auto' : 'smooth' });
    };
    var camera = function () { if (h) try { h.viewer.setCamera({ azimuth: az, elevation: 0.2 }); } catch (e) {} };
    var show = function (i) {
      idx = (i + slides.length) % slides.length; elapsed = 0; spin = true;
      var s = slides[idx]; caption(s); mark();
      var full = FULL[s.key]; base = full ? 0.75 : 0; az = base;
      if (!h) { if (poster && s.image) poster.src = s.image; return; }
      box.classList.add('fade');
      setTimeout(function () {
        try { h.update(s.item); h.viewer.fit(); camera(); } catch (e) { slides.splice(idx, 1); if (slides.length) show(idx); return; }
        box.classList.remove('fade');
      }, reduce ? 0 : 300);
    };
    var loop = function (now) {
      raf = 0; var dt = last ? Math.min(now - last, 100) : 0; last = now;
      if (!slides || !visible || document.hidden) { last = 0; return; }
      if (!hover && !down && !reduce) { elapsed += dt; if (elapsed >= DUR) show(idx + 1); }
      bar.style.width = (reduce ? 0 : Math.min(100, elapsed / DUR * 100)) + '%';
      if (h && spin && !down && !reduce) {
        var t = now / 1000;
        az = FULL[slides[idx].key] ? az + dt * 0.00025 : base + Math.sin(t * 0.45) * 0.42;
        camera();
      }
      raf = requestAnimationFrame(loop);
    };
    var kick = function () { if (!raf) { last = 0; raf = requestAnimationFrame(loop); } };
    var start = function () {
      fetch('/assets/carousel.json').then(function (r) { return r.json(); }).then(function (data) {
        slides = data.map(function (s, n) { s.n = n; return s; });
        var s0 = document.createElement('script'); s0.src = '/assets/oqf-3d.js';
        s0.onload = function () {
          var P = window.OQF3D;
          slides = slides.filter(function (s) { var ok = false; try { ok = P.supports(s.item); } catch (e) {} if (!ok && thumbs[s.n]) thumbs[s.n].hidden = true; return ok; });
          try { h = P.mount(box, slides[0].item, { tween: 0 }); if (poster) poster.classList.add('gone'); } catch (e) { h = null; } // no WebGL: posters only
          show(0); kick();
        };
        s0.onerror = function () { show(0); kick(); };
        document.head.appendChild(s0);
      }).catch(function () {});
    };
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        if (visible && !slides && !car.started) { car.started = true; start(); }
        if (visible) kick();
      }, { rootMargin: '200px' });
      io.observe(stage);
    } else { visible = true; start(); }
    document.addEventListener('visibilitychange', kick);
    stage.addEventListener('mouseenter', function () { hover = true; });
    stage.addEventListener('mouseleave', function () { hover = false; });
    stage.addEventListener('pointerdown', function (e) { down = [e.clientX, e.clientY]; moved = false; });
    window.addEventListener('pointermove', function (e) { if (down && Math.abs(e.clientX - down[0]) + Math.abs(e.clientY - down[1]) > 6) { moved = true; spin = false; } });
    window.addEventListener('pointerup', function () { down = null; });
    stage.addEventListener('click', function (e) {
      if (e.target.closest('.ccap,.cnav') || moved || !slides) return;
      location.href = href(slides[idx]);
    });
    document.getElementById('cprev').addEventListener('click', function () { if (slides) show(idx - 1); });
    document.getElementById('cnext').addEventListener('click', function () { if (slides) show(idx + 1); });
    thumbs.forEach(function (t) {
      t.addEventListener('click', function (e) {
        if (!slides) return; e.preventDefault();
        var n = +t.getAttribute('data-i');
        for (var k = 0; k < slides.length; k++) if (slides[k].n === n) { show(k); return; }
      });
    });
    car.addEventListener('keydown', function (e) {
      if (!slides) return;
      if (e.key === 'ArrowRight') { show(idx + 1); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { show(idx - 1); e.preventDefault(); }
    });
  })();

  // Language switcher: keep the section anchor, remember the visitor's choice (it then wins over the browser language).
  document.querySelectorAll('.lang a[data-lang]').forEach(function (a) {
    var base = a.getAttribute('href').split('#')[0];
    var sync = function () { a.href = base + location.hash; };
    sync(); window.addEventListener('hashchange', sync);
    a.addEventListener('click', function () { try { localStorage.setItem('oqf-lang', a.getAttribute('data-lang')); } catch (e) {} });
  });
})();

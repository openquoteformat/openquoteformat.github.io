// Plain JS, no dependency, no network except the demo iframe the visitor asks for.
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

  // Language switcher: keep the section anchor, remember the visitor's choice (it then wins over the browser language).
  document.querySelectorAll('.lang a[data-lang]').forEach(function (a) {
    var base = a.getAttribute('href').split('#')[0];
    var sync = function () { a.href = base + location.hash; };
    sync(); window.addEventListener('hashchange', sync);
    a.addEventListener('click', function () { try { localStorage.setItem('oqf-lang', a.getAttribute('data-lang')); } catch (e) {} });
  });
})();

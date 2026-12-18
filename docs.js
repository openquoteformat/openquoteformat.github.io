/* OpenQuote Format site: small enhancements of the documentation pages. No dependency; every page works without it. */
(function () {
  'use strict';
  // remember the visitor's choice of language (the home page follows it)
  document.querySelectorAll('.lang a[data-lang]').forEach(function (a) { a.addEventListener('click', function () { try { localStorage.setItem('oqf-lang', a.getAttribute('data-lang')); } catch (e) {} }); });
  // language switch that keeps the section: the other language heading at the same place (data-altmap on the switch link)
  document.querySelectorAll('.lang a[data-altmap]').forEach(function (a) {
    var map; try { map = JSON.parse(a.getAttribute('data-altmap')); } catch (e) { return; }
    var base = a.getAttribute('href').split('#')[0];
    var sync = function () { var h = decodeURIComponent(location.hash.slice(1)); a.setAttribute('href', base + (h && map[h] ? '#' + map[h] : '')); };
    sync(); window.addEventListener('hashchange', sync);
    // while scrolling, the section on screen becomes the target of the switch
    var heads = Array.prototype.filter.call(document.querySelectorAll('.doc :is(h2,h3,h4)[id]'), function (h) { return map[h.id]; });
    if (!heads.length || !('IntersectionObserver' in window)) return;
    var cur = null;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) cur = e.target.id; });
      if (cur && !location.hash) a.setAttribute('href', base + '#' + map[cur]);
    }, { rootMargin: '0px 0px -75% 0px' });
    heads.forEach(function (h) { io.observe(h); });
  });
  // side table of contents: highlight the section on screen
  var links = Array.prototype.slice.call(document.querySelectorAll('.toc ul a[href^="#"]'));
  if (links.length && 'IntersectionObserver' in window) {
    var byId = {}; links.forEach(function (a) { byId[decodeURIComponent(a.getAttribute('href').slice(1))] = a; });
    var on = null;
    var io2 = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting && byId[e.target.id]) { if (on) on.classList.remove('on'); on = byId[e.target.id]; on.classList.add('on'); } });
    }, { rootMargin: '-72px 0px -70% 0px' });
    Object.keys(byId).forEach(function (id) { var el = document.getElementById(id); if (el) io2.observe(el); });
  }
  // on a narrow screen the table of contents starts closed
  var det = document.querySelector('.toc > details');
  if (det && window.matchMedia('(max-width:980px)').matches) det.removeAttribute('open');

  // function reference: filter by text and kind
  var q = document.getElementById('fnq');
  if (q) {
    var items = Array.prototype.slice.call(document.querySelectorAll('.fngrid li')), kind = '';
    var apply = function () {
      var s = q.value.trim().toLowerCase();
      items.forEach(function (li) { li.hidden = !((!s || li.getAttribute('data-fn').indexOf(s) >= 0) && (!kind || li.getAttribute('data-kind') === kind)); });
      document.querySelectorAll('.fncat').forEach(function (h) { var ul = h.nextElementSibling; h.hidden = ul.querySelectorAll('li:not([hidden])').length === 0; ul.hidden = h.hidden; });
    };
    q.addEventListener('input', apply);
    document.querySelectorAll('[data-kindfilter]').forEach(function (b) { b.addEventListener('click', function () { kind = b.getAttribute('data-kindfilter'); apply(); }); });
  }

  // rendered examples: the frame takes the height of its content (it has no script of its own)
  var fit = function (f) { try { var d = f.contentDocument; if (d && d.documentElement) f.style.height = Math.min(900, d.documentElement.scrollHeight + 6) + 'px'; } catch (e) { /* cross-origin: keep the default */ } };
  document.querySelectorAll('iframe[data-autosize]').forEach(function (f) { f.addEventListener('load', function () { fit(f); setTimeout(function () { fit(f); }, 300); }); if (f.contentDocument && f.contentDocument.readyState === 'complete') fit(f); });

  // gallery filters
  var grid = document.getElementById('ggrid');
  if (grid) {
    var cards = Array.prototype.slice.call(grid.children), fs = { style: document.getElementById('gf-style'), lang: document.getElementById('gf-lang'), example: document.getElementById('gf-ex') };
    var out = document.getElementById('gf-count');
    var run = function () {
      var n = 0;
      cards.forEach(function (c) {
        var ok = ['style', 'lang', 'example'].every(function (k) { return !fs[k].value || c.getAttribute('data-' + k) === fs[k].value; });
        c.hidden = !ok; if (ok) n++;
      });
      out.textContent = n + ' / ' + out.getAttribute('data-total') + ' ' + out.getAttribute('data-label');
    };
    var hash = location.hash.slice(1), target = hash && document.getElementById(hash);
    fs.lang.value = target ? '' : fs.lang.getAttribute('data-default'); // a link to one card shows everything
    Object.keys(fs).forEach(function (k) { fs[k].addEventListener('change', run); });
    run();
    if (target) target.scrollIntoView({ block: 'center' });
  }
}());

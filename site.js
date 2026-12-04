// Plain-JS JSON highlighting and copy buttons. No dependency, no network.
(function () {
  var esc = function (s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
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
  document.querySelectorAll('pre[data-copy]').forEach(function (pre) {
    var b = document.createElement('button');
    b.className = 'copybtn'; b.type = 'button'; b.textContent = 'Copy';
    b.addEventListener('click', function () {
      if (!navigator.clipboard) return;
      navigator.clipboard.writeText(pre.textContent).then(function () {
        b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 1500);
      });
    });
    pre.parentNode.appendChild(b);
    pre.tabIndex = 0;
  });
})();

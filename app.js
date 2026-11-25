// Fills the page from releases.json (same folder). No tracking, no third-party requests, no cookies.
(function () {
  'use strict';
  const $ = function (id) { return document.getElementById(id); };
  function fmtSize(b) { return b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.round(b / 1024) + ' KB'; }
  function el(tag, text, cls) { const n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; }
  function repoUrl(d, path) { return 'https://github.com/' + d.repository + path; }

  fetch('releases.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
    const list = d.releases || [];
    const latest = list[0];
    const btn = $('download'), meta = $('latest-meta');
    if (!latest) {
      btn.textContent = 'First release coming soon';
      btn.setAttribute('aria-disabled', 'true');
      btn.removeAttribute('href');
      meta.textContent = 'No version has been published yet.';
      $('history-empty').hidden = false;
      return;
    }
    btn.textContent = 'Download Konnect ' + latest.version + ' (APK, ' + fmtSize(latest.size) + ')';
    btn.href = repoUrl(d, '/releases/latest/download/' + d.asset);
    meta.textContent = '';
    meta.appendChild(document.createTextNode('Version ' + latest.version + ' \u00b7 ' + latest.date + ' \u00b7 Android ' + latest.minAndroid + ' or newer \u00b7 SHA-256 '));
    meta.appendChild(el('code', latest.sha256));
    $('fact-version').textContent = latest.version;
    $('fact-date').textContent = latest.date;
    $('fact-android').textContent = latest.minAndroid + ' or newer';
    $('fact-size').textContent = fmtSize(latest.size);
    $('facts').hidden = false;
    $('fp').textContent = d.signerSha256 || latest.signerSha256 || '';
    $('verify-sha').textContent = latest.sha256;
    $('verify').hidden = false;
    const host = $('history'); host.textContent = '';
    list.forEach(function (r) {
      const box = el('article', '', 'release');
      box.appendChild(el('h3', 'Konnect ' + r.version + ' \u2014 ' + r.date));
      const ul = el('ul'); (r.notes || []).forEach(function (n) { ul.appendChild(el('li', n)); }); box.appendChild(ul);
      const p = el('p', '', 'meta');
      const a = el('a', r.apk + ' (' + fmtSize(r.size) + ')'); a.href = repoUrl(d, '/releases/download/v' + r.version + '/' + r.apk);
      p.appendChild(a); p.appendChild(document.createTextNode(' \u00b7 SHA-256 ')); p.appendChild(el('code', r.sha256));
      box.appendChild(p); host.appendChild(box);
    });
    const shots = d.screenshots || [];
    if (shots.length) {
      const g = $('shots'); shots.forEach(function (s) { const i = el('img'); i.src = s.src; i.alt = s.alt || 'Konnect screenshot'; i.loading = 'lazy'; g.appendChild(i); });
      $('shots-section').hidden = false;
    }
    document.querySelectorAll('[data-issues]').forEach(function (a) { a.href = repoUrl(d, '/issues'); });
    document.querySelectorAll('[data-releases]').forEach(function (a) { a.href = repoUrl(d, '/releases'); });
  }).catch(function () {
    $('latest-meta').textContent = 'Could not load version information. Open the Releases page on GitHub instead.';
  });
})();

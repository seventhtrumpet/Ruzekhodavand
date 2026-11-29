/* Bible share: verse + book + ref + tappable URL (OG profile preview) */
(function () {
  var SITE = 'https://seventhtrumpet.org';

  function isEn() {
    try {
      return ((typeof currentLang !== 'undefined' && currentLang) || localStorage.getItem('cog_lang') || 'fa') === 'en';
    } catch (e) { return false; }
  }

  function brandLine() {
    return isEn() ? 'Seventh Trumpet' : '\u0634\u06cc\u067e\u0648\u0631 \u0647\u0641\u062a\u0645';
  }

  function stripNum(s) {
    return String(s || '').replace(/^\d+\s*/, '').trim();
  }

  function bookName() {
    try {
      var btn = document.getElementById('mb-ref');
      if (btn) {
        var t = (btn.textContent || '').trim();
        if (t && t !== '\u2014' && t !== '\u2014') {
          var m = t.match(/^(.+?)\s+\d/);
          if (m) return m[1].trim();
          return t;
        }
      }
    } catch (e) {}
    try {
      var h = document.getElementById('bible-heading');
      if (h && (h.textContent || '').trim()) return (h.textContent || '').trim();
    } catch (e2) {}
    return '';
  }

  function getShareRoute() {
    var params = new URLSearchParams();
    try {
      var saved = JSON.parse(localStorage.getItem('cog_bible_state') || localStorage.getItem('cog_bible_share_route') || 'null');
      if (saved) {
        var b = saved.bookId || saved.b || saved.book;
        var c = saved.chapter || saved.c;
        var v = saved.verse || saved.v;
        if (Number(b) > 0) params.set('b', String(b));
        if (Number(c) > 0) params.set('c', String(c));
        if (Number(v) > 0) params.set('v', String(v));
      }
    } catch (e) {}
    try {
      var incoming = new URLSearchParams(window.location.search);
      ['b', 'book', 'c', 'chapter', 'v', 'verse', 'lang', 'version', 'slug'].forEach(function (key) {
        if (incoming.has(key)) {
          var out = key === 'book' ? 'b' : key === 'chapter' ? 'c' : key === 'verse' ? 'v' : key;
          params.set(out, incoming.get(key));
        }
      });
    } catch (e2) {}
    try {
      var sel = document.querySelector('.mb-verse.selected');
      if (sel) {
        if (sel.getAttribute('data-chapter')) params.set('c', sel.getAttribute('data-chapter'));
        if (sel.getAttribute('data-verse')) params.set('v', sel.getAttribute('data-verse'));
      }
    } catch (e3) {}
    return params;
  }

  function versePayload() {
    var text = '';
    var ref = '';
    var book = bookName();
    try {
      var selected = document.querySelectorAll('.mb-verse.selected');
      if (selected.length) {
        var lines = [];
        selected.forEach(function (el) {
          lines.push(stripNum(el.textContent || ''));
        });
        text = lines.join('\n');
        var first = selected[0];
        var last = selected[selected.length - 1];
        var ch = first.getAttribute('data-chapter') || '';
        var v1 = first.getAttribute('data-verse') || '';
        var v2 = last.getAttribute('data-verse') || '';
        if (ch) ref = ch + ':' + v1 + (v2 && v2 !== v1 ? '-' + v2 : '');
      }
    } catch (e) {}
    if (!text) {
      var route = getShareRoute();
      var routeChapter = route.get('c') || route.get('chapter');
      var routeVerse = route.get('v') || route.get('verse');
      if (routeChapter && routeVerse) {
        var linkedVerse = document.getElementById('v-' + routeChapter + '-' + routeVerse);
        if (linkedVerse) text = stripNum(linkedVerse.textContent || '');
        ref = routeChapter + ':' + routeVerse;
      }
    }
    if (!text) {
      try {
        var vt = document.getElementById('verse-text');
        if (vt) text = (vt.textContent || '').trim();
      } catch (e2) {}
    }
    var fullRef = '';
    if (book && ref) fullRef = book + ' ' + ref;
    else if (book) fullRef = book;
    else if (ref) fullRef = ref;
    return { text: (text || '').trim(), ref: (ref || '').trim(), book: book, fullRef: fullRef };
  }

  function sharePageUrl() {
    try {
      var route = getShareRoute();
      var lang = isEn() ? 'en' : 'fa';
      var version = '';
      try {
        version = localStorage.getItem(lang === 'en' ? 'cog_bible_en_version' : 'cog_bible_fa_version') || (lang === 'en' ? 'kjv' : 'opcb');
      } catch (e) {
        version = lang === 'en' ? 'kjv' : 'opcb';
      }
      route.set('lang', lang);
      route.set('version', version);
      return SITE + '/bible.html?' + route.toString();
    } catch (e3) {}
    return SITE + '/bible.html?lang=' + (isEn() ? 'en' : 'fa');
  }

  function buildParts() {
    var p = versePayload();
    var pageUrl = sharePageUrl();
    var brand = brandLine();
    var title = p.fullRef ? (p.fullRef + ' \u2014 ' + brand) : brand;

    var textLines = [];
    if (p.text) textLines.push(p.text);
    if (p.fullRef) textLines.push(p.fullRef);
    else if (p.ref) textLines.push(p.ref);
    textLines.push(brand + ' | seventhtrumpet.org');
    textLines.push(pageUrl);
    var text = textLines.join('\n\n');

    return {
      title: title,
      text: text,
      url: pageUrl,
      full: text,
      payload: p
    };
  }

  function toast(msg) {
    var t = document.getElementById('vshare-toast');
    if (t) t.remove();
    t = document.createElement('div');
    t.id = 'vshare-toast';
    t.textContent = msg;
    t.style.cssText = 'position:fixed;left:50%;bottom:5.5rem;transform:translateX(-50%);z-index:6000;background:#0a2540;color:#fff;padding:0.7rem 1rem;border-radius:12px;font-size:0.88rem;font-weight:700;max-width:90%;text-align:center;box-shadow:0 8px 24px rgba(0,0,0,.25)';
    document.body.appendChild(t);
    setTimeout(function () { try { t.remove(); } catch (e) {} }, 2800);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return false; });
    }
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;left:-9999px';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      ta.remove();
      return Promise.resolve(!!ok);
    } catch (e) {
      return Promise.resolve(false);
    }
  }

  function doShare(app) {
    var parts = buildParts();
    var en = isEn();

    if (app === 'more' || app === 'system' || app === 'signal') {
      if (navigator.share) {
        navigator.share({ title: parts.title, text: parts.text, url: parts.url }).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          copyText(parts.full).then(function (ok) {
            if (ok) toast(en ? 'Copied — link included' : '\u06a9\u067e\u06cc \u0634\u062f \u2014 \u0644\u06cc\u0646\u06a9 \u0647\u0645 \u0647\u0633\u062a');
          });
        });
      } else {
        copyText(parts.full).then(function (ok) {
          if (ok) toast(en ? 'Copied' : '\u06a9\u067e\u06cc \u0634\u062f');
        });
      }
      return;
    }

    if (app === 'wa') {
      if (navigator.share) {
        navigator.share({ title: parts.title, text: parts.text, url: parts.url }).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          window.location.href = 'https://wa.me/?text=' + encodeURIComponent(parts.full);
        });
      } else {
        window.location.href = 'https://wa.me/?text=' + encodeURIComponent(parts.full);
      }
      return;
    }

    if (app === 'tg') {
      window.open(
        'https://t.me/share/url?url=' + encodeURIComponent(parts.url) + '&text=' + encodeURIComponent(parts.text),
        '_blank',
        'noopener'
      );
      return;
    }

    if (app === 'photo') {
      copyText(parts.full);
      if (typeof window.ST_sharePhoto === 'function') {
        window.ST_sharePhoto(false, 'ig', {
          text: parts.payload.text,
          ref: parts.payload.fullRef || parts.payload.ref,
          url: parts.url,
          title: parts.title
        });
      } else {
        doShare('more');
      }
      return;
    }

    if (app === 'copy') {
      copyText(parts.full).then(function (ok) {
        toast(ok ? (en ? 'Copied with link' : '\u06a9\u067e\u06cc \u0634\u062f \u0628\u0627 \u0644\u06cc\u0646\u06a9') : (en ? 'Copy failed' : '\u06a9\u067e\u06cc \u0646\u0634\u062f'));
      });
      return;
    }

    copyText(parts.full);
  }

  function ensureCss() {
    if (document.getElementById('vshare-css')) return;
    var st = document.createElement('style');
    st.id = 'vshare-css';
    st.textContent =
      '.vshare-overlay{position:fixed;inset:0;z-index:5500;background:rgba(8,16,28,.55);display:flex;align-items:flex-end;justify-content:center;padding:1rem}' +
      '.vshare-panel{width:100%;max-width:420px;background:#fff;border-radius:18px 18px 12px 12px;padding:1rem 1rem 1.2rem;box-shadow:0 -8px 30px rgba(0,0,0,.25)}' +
      'body.dark .vshare-panel{background:#152536;color:#e8eef5}' +
      '.vshare-title{font-weight:800;font-size:1rem;margin:0 0 .75rem;text-align:center}' +
      '.vshare-grid{display:grid;grid-template-columns:1fr 1fr;gap:.5rem}' +
      '.vshare-grid button{border:1px solid #d0d7e0;background:#f5f7fa;border-radius:12px;padding:.7rem .5rem;font-family:inherit;font-weight:700;font-size:.88rem;cursor:pointer;color:#0a2540}' +
      'body.dark .vshare-grid button{background:#1a2b3c;border-color:#2a3a4c;color:#e8eef5}' +
      '.vshare-cancel{margin-top:.65rem;width:100%;border:none;background:transparent;color:#667;font-weight:700;padding:.55rem;cursor:pointer;font-family:inherit}';
    document.head.appendChild(st);
  }

  function openSharePanel() {
    ensureCss();
    var old = document.getElementById('vshare-overlay');
    if (old) old.remove();
    var en = isEn();
    var overlay = document.createElement('div');
    overlay.id = 'vshare-overlay';
    overlay.className = 'vshare-overlay';
    overlay.innerHTML =
      '<div class="vshare-panel" role="dialog" aria-label="Share">' +
      '<div class="vshare-title">' + (en ? 'Share verse' : '\u0627\u0634\u062a\u0631\u0627\u06a9\u200c\u06af\u0630\u0627\u0631\u06cc \u0622\u06cc\u0647') + '</div>' +
      '<div class="vshare-grid">' +
      '<button type="button" data-go="wa">' + (en ? 'WhatsApp' : '\u0648\u0627\u062a\u0633\u0627\u067e') + '</button>' +
      '<button type="button" data-go="tg">' + (en ? 'Telegram' : '\u062a\u0644\u06af\u0631\u0627\u0645') + '</button>' +
      '<button type="button" data-go="more">' + (en ? 'Share\u2026' : '\u0627\u0634\u062a\u0631\u0627\u06a9\u2026') + '</button>' +
      '<button type="button" data-go="copy">' + (en ? 'Copy + link' : '\u06a9\u067e\u06cc + \u0644\u06cc\u0646\u06a9') + '</button>' +
      '</div>' +
      '<button type="button" class="vshare-cancel" data-go="cancel">' + (en ? 'Cancel' : '\u0644\u063a\u0648') + '</button>' +
      '</div>';
    document.body.appendChild(overlay);
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) overlay.remove();
    });
    overlay.querySelectorAll('[data-go]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var go = btn.getAttribute('data-go');
        if (go === 'cancel') { overlay.remove(); return; }
        overlay.remove();
        setTimeout(function () { doShare(go); }, 80);
      });
    });
  }

  function setLabels() {
    var en = isEn();
    var mb = document.getElementById('mb-share');
    if (mb) mb.textContent = en ? 'Share' : '\u0627\u0634\u062a\u0631\u0627\u06a9';
    var cp = document.getElementById('mb-copy');
    if (cp) cp.textContent = en ? 'Copy' : '\u06a9\u067e\u06cc';
  }

  function bindCopyWithLink() {
    var btn = document.getElementById('mb-copy');
    if (!btn || btn.__stLinkCopy) return;
    btn.__stLinkCopy = true;
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      doShare('copy');
    }, true);
  }

  function bindBible() {
    var btn = document.getElementById('mb-share');
    if (btn && !btn.__stShareBound) {
      btn.__stShareBound = true;
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        openSharePanel();
      });
    }
    bindCopyWithLink();
    setLabels();
  }

  function boot() {
    try {
      if (document.body && document.body.getAttribute('data-page') === 'bible') {
        var old = document.getElementById('daily-share');
        if (old) old.remove();
      }
    } catch (e) {}
    bindBible();
    setTimeout(bindBible, 400);
    setTimeout(bindBible, 1200);
    window.addEventListener('cog-lang-changed', setLabels);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.ST_openVerseShare = openSharePanel;
  window.ST_shareVerse = function (app) { doShare(app || 'more'); };
  window.ST_buildVerseShareParts = buildParts;
})();

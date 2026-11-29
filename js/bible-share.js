/* Bible share — same pattern as Fresh Bread: profile OG card + tappable links */
(function () {
  var SITE = 'https://seventhtrumpet.org/';
  var SITE_BARE = 'https://seventhtrumpet.org';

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

  function deepVerseUrl() {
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
      return SITE_BARE + '/bible.html?' + route.toString();
    } catch (e3) {}
    return SITE_BARE + '/bible.html?lang=' + (isEn() ? 'en' : 'fa');
  }

  function buildParts() {
    var p = versePayload();
    var deep = deepVerseUrl();
    var brand = brandLine();
    var title = p.fullRef ? (p.fullRef + ' \u2014 ' + brand) : brand;

    var textLines = [];
    if (p.text) textLines.push(p.text);
    if (p.fullRef) textLines.push(p.fullRef);
    else if (p.ref) textLines.push(p.ref);
    textLines.push(brand);
    textLines.push(deep);

    var text = textLines.join('\n\n');
    return {
      title: title,
      text: text,
      url: SITE,
      deep: deep,
      full: text + '\n\n' + SITE,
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

  function shareVerseNative() {
    var parts = buildParts();
    var en = isEn();

    if (!parts.payload.text && !parts.payload.fullRef) {
      toast(en ? 'Select a verse first' : '\u0627\u0628\u062a\u062f\u0627 \u06cc\u06a9 \u0622\u06cc\u0647 \u0631\u0627 \u0627\u0646\u062a\u062e\u0627\u0628 \u06a9\u0646\u06cc\u062f');
      return;
    }

    if (navigator.share) {
      navigator.share({
        title: parts.title,
        text: parts.text,
        url: parts.url
      }).catch(function (err) {
        if (err && err.name === 'AbortError') return;
        try {
          window.location.href = 'https://wa.me/?text=' + encodeURIComponent(parts.full);
        } catch (e) {
          copyText(parts.full).then(function (ok) {
            if (ok) toast(en ? 'Copied with link' : '\u06a9\u067e\u06cc \u0634\u062f \u0628\u0627 \u0644\u06cc\u0646\u06a9');
          });
        }
      });
      return;
    }

    try {
      window.location.href = 'https://wa.me/?text=' + encodeURIComponent(parts.full);
    } catch (e2) {
      copyText(parts.full).then(function (ok) {
        if (ok) toast(en ? 'Copied with link' : '\u06a9\u067e\u06cc \u0634\u062f \u0628\u0627 \u0644\u06cc\u0646\u06a9');
      });
    }
  }

  function copyVerseWithLink() {
    var parts = buildParts();
    var en = isEn();
    copyText(parts.full).then(function (ok) {
      toast(ok
        ? (en ? 'Copied — verse, book, and links' : '\u06a9\u067e\u06cc \u0634\u062f \u2014 \u0622\u06cc\u0647\u060c \u06a9\u062a\u0627\u0628 \u0648 \u0644\u06cc\u0646\u06a9')
        : (en ? 'Copy failed' : '\u06a9\u067e\u06cc \u0646\u0634\u062f'));
    });
  }

  function setLabels() {
    var en = isEn();
    var mb = document.getElementById('mb-share');
    if (mb) mb.textContent = en ? 'Share' : '\u0627\u0634\u062a\u0631\u0627\u06a9';
    var cp = document.getElementById('mb-copy');
    if (cp) cp.textContent = en ? 'Copy' : '\u06a9\u067e\u06cc';
  }

  function bindBible() {
    var btn = document.getElementById('mb-share');
    if (btn && !btn.__stShareBound) {
      btn.__stShareBound = true;
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        shareVerseNative();
      });
    }
    var copyBtn = document.getElementById('mb-copy');
    if (copyBtn && !copyBtn.__stLinkCopy) {
      copyBtn.__stLinkCopy = true;
      copyBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        copyVerseWithLink();
      }, true);
    }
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

  window.ST_openVerseShare = shareVerseNative;
  window.ST_shareVerse = function () { shareVerseNative(); };
  window.ST_buildVerseShareParts = buildParts;
})();

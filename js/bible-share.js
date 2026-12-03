/* Bible share — system share sheet (any app) + OG profile via homepage URL */
(function () {
  var SITE = 'https://seventhtrumpet.org';

  function isEn() {
    try {
      return ((typeof currentLang !== 'undefined' && currentLang) || localStorage.getItem('cog_lang') || 'fa') === 'en';
    } catch (e) { return false; }
  }

  function brand() {
    return 'Seventh Trumpet | \u0634\u06cc\u067e\u0648\u0631 \u0647\u0641\u062a\u0645';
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
          var m = t.match(/^(.+?)\s+[\d\u06f0-\u06f9]/);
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

  function parseRefFromBar() {
    try {
      var btn = document.getElementById('mb-ref');
      var t = (btn && btn.textContent || '').trim();
      var m = t.match(/(\d+)\s*:\s*(\d+)/);
      if (m) return { chapter: m[1], verse: m[2] };
    } catch (e) {}
    return null;
  }

  function getShareRoute() {
    var route = {};
    try { route = JSON.parse(localStorage.getItem('cog_bible_share_route') || '{}'); } catch (e) {}
    try {
      var params = new URLSearchParams(location.search);
      if (!route.bookId) route.bookId = Number(params.get('b') || params.get('book') || 0);
      if (!route.chapter) route.chapter = Number(params.get('c') || params.get('chapter') || 0);
      if (!route.verse) route.verse = Number(params.get('v') || params.get('verse') || 0);
      if (!route.slug) route.slug = params.get('slug') || '';
    } catch (e2) {}
    return route;
  }

  function verseData() {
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
      var params = getShareRoute();
      var route = params;
      var routeChapter = String(route.chapter || '');
      var routeVerse = String(route.verse || '');
      var chapter = routeChapter, verse = routeVerse;
      try {
        var st = JSON.parse(localStorage.getItem('cog_bible_state') || '{}');
        if (!chapter) chapter = String(st.chapter || st.c || '');
        if (!verse) verse = String(st.verse || st.v || '');
      } catch (e2) {}
      try {
        var params = new URLSearchParams(location.search);
        if (!chapter) chapter = params.get('c') || params.get('chapter') || '';
        if (!verse) verse = params.get('v') || params.get('verse') || '';
      } catch (e3) {}
      if (!chapter || !verse) {
        var bar = parseRefFromBar();
        if (bar) { chapter = bar.chapter; verse = bar.verse; }
      }
      if (chapter && verse) {
        var linkedVerse = document.getElementById('v-' + chapter + '-' + verse);
        if (linkedVerse) text = stripNum(linkedVerse.textContent || '');
        ref = routeChapter && routeVerse ? routeChapter + ':' + routeVerse : chapter + ':' + verse;
      }
    }

    if (!text) {
      try {
        var firstVerse = document.querySelector('.mb-verse');
        if (firstVerse) {
          text = stripNum(firstVerse.textContent || '');
          var c = firstVerse.getAttribute('data-chapter') || '';
          var v = firstVerse.getAttribute('data-verse') || '';
          if (c && v) ref = c + ':' + v;
        }
      } catch (e4) {}
    }

    var fullRef = '';
    if (book && ref) fullRef = book + ' ' + ref;
    else if (book) fullRef = book;
    else if (ref) fullRef = ref;

    return { text: (text || '').trim(), ref: fullRef };
  }

  function buildReaderUrl() {
    var lang = isEn() ? 'en' : 'fa';
    var version = lang === 'en'
      ? (localStorage.getItem('cog_bible_en_version') || 'kjv')
      : (localStorage.getItem('cog_bible_fa_version') || 'opv');
    var state = {};
    try { state = JSON.parse(localStorage.getItem('cog_bible_state') || '{}'); } catch (e) {}
    var route = new URLSearchParams();
    route.set('lang', lang);
    route.set('version', version);
    var incomingRoute = getShareRoute();
    var slug = incomingRoute.slug || localStorage.getItem('cog_bible_book_slug') || '';
    var bookId = Number(incomingRoute.bookId || state.bookId || 0);
    if (!slug && window.__stBibleSlugByCanonicalId && window.__stBibleSlugByCanonicalId[String(bookId)]) {
      slug = window.__stBibleSlugByCanonicalId[String(bookId)];
    }
    if (slug) route.set('slug', slug);
    if (bookId) route.set('b', String(bookId));
    var routeChapter = Number(incomingRoute.chapter || state.chapter || 1);
    var routeVerse = Number(incomingRoute.verse || state.verse || 1);
    var chapter = routeChapter;
    var verse = routeVerse;
    var selected = document.querySelector('.mb-verse.selected');
    if (selected) {
      chapter = Number(selected.getAttribute('data-chapter')) || chapter;
      verse = Number(selected.getAttribute('data-verse')) || verse;
    }
    route.set('c', String(chapter));
    route.set('v', String(verse));
    return SITE + '/bible.html?' + route.toString();
  }

  function buildSharePayload() {
    var data = verseData();
    if (!data.text) return null;
    var textParts = [data.text];
    if (data.ref) textParts.push(data.ref);
    textParts.push(brand());
    var body = textParts.join('\n\n');
    var url = buildReaderUrl();
    return {
      title: brand(),
      text: body,
      ref: data.ref,
      url: url,
      full: body + '\n\n' + url
    };
  }

  function copyFallback(text) {
    var en = isEn();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () {
        alert(en ? 'Verse and website link copied.' : '\u0622\u06cc\u0647 \u0648 \u0644\u06cc\u0646\u06a9 \u0648\u0628\u200c\u0633\u0627\u06cc\u062a \u06a9\u067e\u06cc \u0634\u062f.');
        return true;
      }).catch(function () {
        try { prompt(en ? 'Copy:' : '\u06a9\u067e\u06cc:', text); } catch (e) {}
        return false;
      });
    }
    try { prompt(en ? 'Copy:' : '\u06a9\u067e\u06cc:', text); } catch (e) {}
    return Promise.resolve(false);
  }

  function ensureCss() {
    if (document.getElementById('vshare-css')) return;
    var st = document.createElement('style');
    st.id = 'vshare-css';
    st.textContent =
      '.vshare-overlay{position:fixed;inset:0;z-index:5500;background:rgba(8,16,28,.5);display:flex;align-items:flex-end;justify-content:center;padding:1rem}' +
      '.vshare-panel{width:100%;max-width:420px;background:#fff;border-radius:16px;padding:1rem;box-shadow:0 -8px 30px rgba(0,0,0,.2)}' +
      'body.dark .vshare-panel{background:#152536;color:#e8eef5}' +
      '.vshare-title{font-weight:800;text-align:center;margin:0 0 .75rem}' +
      '.vshare-grid{display:grid;grid-template-columns:1fr 1fr;gap:.5rem}' +
      '.vshare-grid button{border:1px solid #d0d7e0;background:#f5f7fa;border-radius:12px;padding:.75rem .5rem;font-family:inherit;font-weight:700;cursor:pointer;color:#0a2540}' +
      'body.dark .vshare-grid button{background:#1a2b3c;border-color:#2a3a4c;color:#e8eef5}' +
      '.vshare-cancel{margin-top:.6rem;width:100%;border:none;background:transparent;color:#667;font-weight:700;padding:.5rem;font-family:inherit;cursor:pointer}';
    document.head.appendChild(st);
  }

  function shareWhatsAppPhoto(payload) {
    function openPhoto() {
      if (typeof window.ST_sharePhoto === 'function') {
        window.ST_sharePhoto(false, 'wa', payload);
        return;
      }
      window.location.href = 'https://wa.me/?text=' + encodeURIComponent(payload.full);
    }
    if (typeof window.ST_sharePhoto === 'function') { openPhoto(); return; }
    var script = document.createElement('script');
    script.src = '/js/bible-share-photo.js?v=profile-photo-wa-20261203';
    script.onload = openPhoto;
    script.onerror = function () {
      window.location.href = 'https://wa.me/?text=' + encodeURIComponent(payload.full);
    };
    document.body.appendChild(script);
  }

  function openFallbackPanel(p) {
    ensureCss();
    var old = document.getElementById('vshare-overlay');
    if (old) old.remove();
    var en = isEn();
    var ov = document.createElement('div');
    ov.id = 'vshare-overlay';
    ov.className = 'vshare-overlay';
    ov.innerHTML =
      '<div class="vshare-panel" role="dialog">' +
      '<div class="vshare-title">' + (en ? 'Share verse' : '\u0627\u0634\u062a\u0631\u0627\u06a9\u200c\u06af\u0630\u0627\u0631\u06cc \u0622\u06cc\u0647') + '</div>' +
      '<div class="vshare-grid">' +
      '<button type="button" data-go="system">' + (en ? 'More apps\u2026' : '\u0628\u0631\u0646\u0627\u0645\u0647\u200c\u0647\u0627\u06cc \u0628\u06cc\u0634\u062a\u0631\u2026') + '</button>' +
      '<button type="button" data-go="wa">WhatsApp</button>' +
      '<button type="button" data-go="tg">Telegram</button>' +
      '<button type="button" data-go="copy">' + (en ? 'Copy + link' : '\u06a9\u067e\u06cc + \u0644\u06cc\u0646\u06a9') + '</button>' +
      '</div>' +
      '<button type="button" class="vshare-cancel" data-go="cancel">' + (en ? 'Cancel' : '\u0644\u063a\u0648') + '</button>' +
      '</div>';
    document.body.appendChild(ov);
    ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); });
    ov.querySelectorAll('[data-go]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var go = btn.getAttribute('data-go');
        ov.remove();
        if (go === 'cancel') return;
        if (go === 'wa') {
          shareWhatsAppPhoto(p);
          return;
        }
        if (go === 'tg') {
          window.open(
            'https://t.me/share/url?url=' + encodeURIComponent(p.url) + '&text=' + encodeURIComponent(p.text),
            '_blank',
            'noopener'
          );
          return;
        }
        if (go === 'copy') {
          copyFallback(p.full);
          return;
        }
        // system again
        if (navigator.share) {
          navigator.share({ title: p.title, text: p.text, url: p.url }).catch(function () {
            copyFallback(p.full);
          });
        } else {
          copyFallback(p.full);
        }
      });
    });
  }

  function shareBibleVerse() {
    var p = buildSharePayload();
    var en = isEn();
    if (!p) {
      alert(en ? 'The verse is not ready yet. Please try again.' : '\\u0622\\u06cc\\u0647 \\u0647\\u0646\\u0648\\u0632 \\u0622\\u0645\\u0627\\u062f\\u0647 \\u0646\\u06cc\\u0633\\u062a. \\u0644\\u0637\\u0641\\u0627\\u064b \\u062f\\u0648\\u0628\\u0627\\u0631\\u0647 \\u062a\\u0644\\u0627\\u0634 \\u06a9\\u0646\\u06cc\\u062f.');
      return;
    }
    // Keep WhatsApp's branded photo path explicit; "More apps" opens the
    // native share sheet for every other installed app.
    openFallbackPanel(p);
  }

  function setLabels() {
    var en = isEn();
    var mb = document.getElementById('mb-share');
    if (mb) mb.textContent = en ? 'Share' : '\u0627\u0634\u062a\u0631\u0627\u06a9';
    var cp = document.getElementById('mb-copy');
    if (cp) cp.textContent = en ? 'Copy' : '\u06a9\u067e\u06cc';
  }

  function bind() {
    var btn = document.getElementById('mb-share');
    if (btn && !btn.__stFreshShare) {
      btn.__stFreshShare = true;
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopImmediatePropagation();
        shareBibleVerse();
      }, true);
    }
    var copyBtn = document.getElementById('mb-copy');
    if (copyBtn && !copyBtn.__stFreshCopy) {
      copyBtn.__stFreshCopy = true;
      copyBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopImmediatePropagation();
        var p = buildSharePayload();
        if (!p) {
          alert(isEn() ? 'The verse is not ready yet.' : '\u0622\u06cc\u0647 \u0647\u0646\u0648\u0632 \u0622\u0645\u0627\u062f\u0647 \u0646\u06cc\u0633\u062a.');
          return;
        }
        copyFallback(p.full);
      }, true);
    }
    setLabels();
  }

  function boot() {
    bind();
    setTimeout(bind, 300);
    setTimeout(bind, 1000);
    window.addEventListener('cog-lang-changed', setLabels);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.ST_openVerseShare = shareBibleVerse;
  window.ST_shareVerse = shareBibleVerse;
  window.ST_buildVerseShareParts = buildSharePayload;
})();

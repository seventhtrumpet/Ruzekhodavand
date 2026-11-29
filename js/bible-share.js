/* Bible share — EXACT same share model as Fresh Bread / Daily Status
   navigator.share({ text: verse+ref+brand, url: homepage })
   → WhatsApp shows profile photo + tappable site card
   Do NOT put extra URLs in text (breaks the OG card). */
(function () {
  var SITE = 'https://seventhtrumpet.org/';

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
      try {
        var st = JSON.parse(localStorage.getItem('cog_bible_state') || '{}');
        var c = st.chapter || st.c;
        var v = st.verse || st.v;
        if (c && v) {
          var el = document.getElementById('v-' + c + '-' + v);
          if (el) text = stripNum(el.textContent || '');
          ref = c + ':' + v;
        }
      } catch (e2) {}
    }

    if (!text) {
      try {
        var params = new URLSearchParams(location.search);
        var c2 = params.get('c') || params.get('chapter');
        var v2 = params.get('v') || params.get('verse');
        if (c2 && v2) {
          var el2 = document.getElementById('v-' + c2 + '-' + v2);
          if (el2) text = stripNum(el2.textContent || '');
          ref = c2 + ':' + v2;
        }
      } catch (e3) {}
    }

    var fullRef = '';
    if (book && ref) fullRef = book + ' ' + ref;
    else if (book) fullRef = book;
    else if (ref) fullRef = ref;

    return { text: (text || '').trim(), ref: fullRef };
  }

  /* Same shape as daily-bread-status.js buildSharePayload */
  function buildSharePayload() {
    var data = verseData();
    if (!data.text) return null;

    var textParts = [data.text];
    if (data.ref) textParts.push(data.ref);
    textParts.push(brand());

    return {
      title: brand(),
      text: textParts.join('\n\n'),
      url: SITE,
      full: textParts.join('\n\n') + '\n\n' + SITE
    };
  }

  function copyFallback(text) {
    var en = isEn();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        alert(en ? 'Verse and website link copied.' : '\u0622\u06cc\u0647 \u0648 \u0644\u06cc\u0646\u06a9 \u0648\u0628\u200c\u0633\u0627\u06cc\u062a \u06a9\u067e\u06cc \u0634\u062f.');
      }).catch(function () {
        try { prompt(en ? 'Copy:' : '\u06a9\u067e\u06cc:', text); } catch (e) {}
      });
    } else {
      try { prompt(en ? 'Copy:' : '\u06a9\u067e\u06cc:', text); } catch (e) {}
    }
  }

  function shareBibleVerse() {
    var p = buildSharePayload();
    var en = isEn();
    if (!p) {
      alert(en ? 'Select a verse first, then Share.' : '\u0627\u0628\u062a\u062f\u0627 \u06cc\u06a9 \u0622\u06cc\u0647 \u0631\u0627 \u0627\u0646\u062a\u062e\u0627\u0628 \u06a9\u0646\u06cc\u062f\u060c \u0633\u067e\u0633 \u0627\u0634\u062a\u0631\u0627\u06a9.');
      return;
    }

    if (navigator.share) {
      navigator.share({ title: p.title, text: p.text, url: p.url }).catch(function (err) {
        if (err && err.name === 'AbortError') return;
        try { window.location.href = 'https://wa.me/?text=' + encodeURIComponent(p.full); }
        catch (e) { copyFallback(p.full); }
      });
      return;
    }

    try { window.location.href = 'https://wa.me/?text=' + encodeURIComponent(p.full); }
    catch (e) { copyFallback(p.full); }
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
          alert(isEn() ? 'Select a verse first.' : '\u0627\u0628\u062a\u062f\u0627 \u06cc\u06a9 \u0622\u06cc\u0647 \u0631\u0627 \u0627\u0646\u062a\u062e\u0627\u0628 \u06a9\u0646\u06cc\u062f.');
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

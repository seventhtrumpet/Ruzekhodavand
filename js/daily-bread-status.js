/* Fresh Bread share — OG profile card + tappable link (no image file).
   This is the only Daily Bread share button on the home page.
   Use www. to avoid 308 redirect (faster OG preview). */
(function () {
  var SITE = 'https://www.seventhtrumpet.org/';
  var BUTTON_ID = 'daily-status-share-card';

  function isEn() {
    try {
      var saved = localStorage.getItem('cog_lang');
      if (saved) return saved === 'en';
      return (document.documentElement.lang || 'fa') === 'en';
    } catch (e) { return false; }
  }

  function msg(en, fa) { return isEn() ? en : fa; }

  function brand() {
    return 'Seventh Trumpet | \u0634\u06cc\u067e\u0648\u0631 \u0647\u0641\u062a\u0645';
  }

  function verseData() {
    var textEl = document.getElementById('verse-text');
    var refEl = document.getElementById('verse-ref');
    var text = (textEl && textEl.textContent || '').trim();
    var ref = (refEl && refEl.textContent || '').trim();

    var fa = '';
    var en = '';
    var refFa = '';
    var refEn = '';
    try {
      if (window.__stDailyVerses && window.__stDailyVerses.length) {
        var list = window.__stDailyVerses;
        var matchIndex = -1;
        for (var i = 0; i < list.length; i++) {
          var v = list[i];
          var texts = [v.fa, v.en];
          var refs = [v.refFa, v.refEn, v.ref];
          var textHit = text && texts.some(function (t) { return t && String(t).trim() === text; });
          var refHit = ref && refs.some(function (r) { return r && String(r).trim() === ref; });
          if (refHit || textHit) { matchIndex = i; break; }
        }
        if (matchIndex >= 0) {
          fa = list[matchIndex].fa || text;
          en = list[matchIndex].en || text;
          refFa = list[matchIndex].refFa || list[matchIndex].ref || ref;
          refEn = list[matchIndex].refEn || list[matchIndex].ref || ref;
        }
      }
    } catch (e) {}

    if (!fa && !en) {
      if (isEn()) en = text; else fa = text;
    }
    if (!refFa && !refEn) {
      if (isEn()) refEn = ref; else refFa = ref;
    }

    return {
      fa: isEn() ? '' : (fa || text),
      en: isEn() ? (en || text) : '',
      refFa: isEn() ? '' : (refFa || ref),
      refEn: isEn() ? (refEn || ref) : ''
    };
  }

  function buildSharePayload() {
    var data = verseData();
    var verse = isEn() ? data.en : data.fa;
    var reference = isEn() ? data.refEn : data.refFa;
    if (!verse) return null;

    var textParts = [verse];
    if (reference) textParts.push(reference);
    textParts.push(brand());

    return {
      title: brand(),
      text: textParts.join('\n\n'),
      url: SITE,
      full: textParts.join('\n\n') + '\n\n' + SITE
    };
  }

  function copyFallback(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        alert(msg('Verse and website link copied.', '\u0622\u06cc\u0647 \u0648 \u0644\u06cc\u0646\u06a9 \u0648\u0628\u200c\u0633\u0627\u06cc\u062a \u06a9\u067e\u06cc \u0634\u062f.'));
      }).catch(function () {
        try { prompt(msg('Copy:', '\u06a9\u067e\u06cc:'), text); } catch (e) {}
      });
    } else {
      try { prompt(msg('Copy:', '\u06a9\u067e\u06cc:'), text); } catch (e) {}
    }
  }

  function shareFreshBread() {
    var p = buildSharePayload();
    if (!p) {
      alert(msg('The daily verse is not ready yet. Please try again.', '\u0622\u06cc\u0647 \u0627\u0645\u0631\u0648\u0632 \u0647\u0646\u0648\u0632 \u0622\u0645\u0627\u062f\u0647 \u0646\u06cc\u0633\u062a. \u0644\u0637\u0641\u0627\u064b \u062f\u0648\u0628\u0627\u0631\u0647 \u062a\u0644\u0627\u0634 \u06a9\u0646\u06cc\u062f.'));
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

  window.ST_shareFreshBread = shareFreshBread;

  function removeRivals() {
    ['daily-share', 'daily-status-share', 'daily-status-share-image'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) try { el.remove(); } catch (e) {}
    });
  }

  function ensureButton() {
    removeRivals();
    var host = document.getElementById('daily-verse') || document.querySelector('.daily-verse') || document.querySelector('[data-daily]');
    if (!host) return;
    var button = document.getElementById(BUTTON_ID);
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.id = BUTTON_ID;
      button.className = 'daily-share-btn';
      host.appendChild(button);
    }
    button.textContent = msg('Share', '\u0627\u0634\u062a\u0631\u0627\u06a9');
    button.setAttribute('aria-label',
      msg('Share daily verse with profile card and tappable website link',
          '\u0627\u0634\u062a\u0631\u0627\u06a9\u200c\u06af\u0630\u0627\u0631\u06cc \u0622\u06cc\u0647 \u0631\u0648\u0632 \u0628\u0627 \u06a9\u0627\u0631\u062a \u067e\u0631\u0648\u0641\u0627\u06cc\u0644'));
    if (!button.__stBound) {
      button.__stBound = true;
      button.addEventListener('click', function (e) {
        e.preventDefault();
        shareFreshBread();
      });
    }
  }

  function boot() {
    ensureButton();
    setTimeout(ensureButton, 400);
    setTimeout(ensureButton, 1200);
    window.addEventListener('cog-lang-changed', ensureButton);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

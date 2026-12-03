/* Site-wide share photo – faster version
   Loads profile from OG image URL (cached) + smaller canvas */
(function () {
  var SITE = 'https://seventhtrumpet.org';
  var PROFILE = 'https://iili.io/n8MSJBp.jpg';
  var W = 720, H = 900;

  var lastCache = { key: null, blob: null, dataUrl: null };
  var logoImg = null;
  var logoPromise = null;

  function isEn() {
    try {
      return (localStorage.getItem('cog_lang') || document.documentElement.lang || 'fa') === 'en';
    } catch (e) { return false; }
  }

  function brand() {
    return 'Seventh Trumpet | \u0634\u06cc\u067e\u0648\u0631 \u0647\u0641\u062a\u0645';
  }

  function siteUrl() {
    return SITE + '/';
  }

  function versePayload(payload) {
    if (payload && (payload.text || payload.ref)) {
      return { text: (payload.text || '').trim(), ref: (payload.ref || '').trim() };
    }
    var text = '', ref = '';
    try {
      var vt = document.getElementById('verse-text');
      if (vt) text = (vt.textContent || '').trim();
      var vr = document.getElementById('verse-ref');
      if (vr) ref = (vr.textContent || '').trim();
    } catch (e) {}
    var selected = document.querySelectorAll('.mb-verse.selected');
    if (selected.length) {
      var lines = [];
      selected.forEach(function (el) { lines.push((el.textContent || '').trim()); });
      text = lines.join('\n');
      var first = selected[0];
      var ch = first.getAttribute('data-chapter') || '';
      var vs = first.getAttribute('data-verse') || '';
      if (ch || vs) ref = ch + ':' + vs;
    }
    return { text: (text || '').trim(), ref: (ref || '').trim() };
  }

  function cacheKey(p) {
    return (p.ref || '') + '|' + (p.text || '').slice(0, 80);
  }

  function wrapText(ctx, text, maxWidth) {
    var words = String(text || '').split(/\s+/);
    var lines = [];
    var line = '';
    for (var i = 0; i < words.length; i++) {
      var test = line ? (line + ' ' + words[i]) : words[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = words[i];
      } else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }

  function waitForSiteLogo() {
    return new Promise(function (resolve) {
      var attempts = 0;
      function check() {
        if (typeof window.ST_LOGO === 'string' && window.ST_LOGO.length > 200) {
          resolve(window.ST_LOGO);
          return;
        }
        attempts += 1;
        if (attempts >= 20) {
          resolve(null);
          return;
        }
        setTimeout(check, 100);
      }
      check();
    });
  }

  function preloadLogo() {
    if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) return Promise.resolve(logoImg);
    if (logoPromise) return logoPromise;
    logoPromise = waitForSiteLogo().then(function (siteLogo) {
      return new Promise(function (resolve) {
        function load(src, next) {
          if (!src) { if (next) return next(); return resolve(null); }
          var img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = function () { logoImg = img; resolve(img); };
          img.onerror = function () { if (next) next(); else resolve(null); };
          img.src = src;
        }
        // Prefer the site's assembled logo; use the Open Graph profile image only
        // as a fallback if the assembled asset is not available.
        load(siteLogo, function () { load(PROFILE); });
      });
    });
    return logoPromise;
  }
  preloadLogo();

  function makeCanvas(payload) {
    return preloadLogo().then(function (logo) {
      var p = versePayload(payload);
      var canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      var ctx = canvas.getContext('2d');

      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#0a2540');
      g.addColorStop(1, '#163a5f');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      var cx = W / 2, cy = 150, r = 72;
      if (logo) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(logo, cx - r, cy - r, r * 2, r * 2);
        ctx.restore();
        ctx.beginPath();
        ctx.arc(cx, cy, r + 3, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 4;
        ctx.stroke();
      }

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.direction = 'rtl';
      var y = 280;

      if (p.ref) {
        ctx.font = '700 28px Vazirmatn, Tahoma, sans-serif';
        ctx.fillStyle = '#c9a227';
        ctx.fillText(p.ref, W / 2, y);
        y += 46;
      }

      ctx.fillStyle = '#ffffff';
      ctx.font = '600 26px Vazirmatn, Tahoma, sans-serif';
      var lines = wrapText(ctx, p.text || brand(), W - 80);
      for (var i = 0; i < lines.length && i < 12; i++) {
        ctx.fillText(lines[i], W / 2, y);
        y += 36;
      }

      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(0, H - 110, W, 110);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 22px Vazirmatn, Tahoma, sans-serif';
      ctx.fillText('@seventhtrumpet.media', W / 2, H - 60);
      ctx.font = '500 18px Vazirmatn, Tahoma, sans-serif';
      ctx.fillStyle = '#9ec5ea';
      ctx.fillText(siteUrl().replace('https://', ''), W / 2, H - 30);

      return canvas;
    });
  }

  function pregenerate(payload) {
    var p = versePayload(payload);
    var key = cacheKey(p);
    if (lastCache.key === key && lastCache.blob) return Promise.resolve(lastCache);

    return makeCanvas(payload).then(function (canvas) {
      return new Promise(function (resolve) {
        canvas.toBlob(function (blob) {
          if (!blob) return resolve(null);
          var dataUrl = canvas.toDataURL('image/jpeg', 0.68);
          lastCache = { key: key, blob: blob, dataUrl: dataUrl };
          resolve(lastCache);
        }, 'image/jpeg', 0.68);
      });
    });
  }

  function tryPregenerate() {
    var section = document.querySelector('.daily-verse, #daily-verse, .daily-verse-inner');
    if (!section) return;
    setTimeout(function () {
      pregenerate(null).catch(function () {});
    }, 800);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', tryPregenerate);
  } else {
    tryPregenerate();
  }
  document.addEventListener('click', function (e) {
    if (e.target && e.target.classList && e.target.classList.contains('verse-refresh')) {
      setTimeout(function () { pregenerate(null).catch(function () {}); }, 400);
    }
  });

  function ensureCss() {
    if (document.getElementById('st-photo-css')) return;
    var st = document.createElement('style');
    st.id = 'st-photo-css';
    st.textContent =
      '.st-photo-overlay{position:fixed;inset:0;z-index:5500;background:rgba(8,16,28,0.6);display:flex;align-items:center;justify-content:center;padding:1rem}' +
      '.st-photo-card{background:#fff;border-radius:16px;padding:1rem;max-width:360px;width:100%;text-align:center;box-shadow:0 12px 40px rgba(0,0,0,.3)}' +
      'body.dark .st-photo-card{background:#152536;color:#e8eef5}' +
      '.st-photo-title{font-weight:800;margin:0 0 0.75rem;color:#0a2540}' +
      'body.dark .st-photo-title{color:#9ec5ea}' +
      '.st-photo-preview{width:100%;border-radius:12px;margin-bottom:0.75rem}' +
      '.st-photo-hint{font-size:0.78rem;color:#6b7785;margin:0 0 0.75rem;line-height:1.4}' +
      '.st-photo-actions{display:flex;flex-direction:column;gap:0.4rem}' +
      '.st-photo-save,.st-photo-open{border:none;border-radius:10px;padding:0.75rem;font-weight:800;font-family:inherit;cursor:pointer;color:#fff;background:#0a2540}' +
      '.st-photo-open{background:#1877F2}' +
      '.st-photo-close{border:none;background:transparent;color:#6b7785;font-weight:600;padding:0.5rem;font-family:inherit;cursor:pointer}';
    document.head.appendChild(st);
  }

  function closePreview() {
    var ov = document.getElementById('st-photo-overlay');
    if (ov) try { ov.remove(); } catch (e) {}
  }

  function showLoading() {
    ensureCss();
    closePreview();
    var en = isEn();
    var ov = document.createElement('div');
    ov.id = 'st-photo-overlay';
    ov.className = 'st-photo-overlay';
    ov.innerHTML =
      '<div class="st-photo-card"><p class="st-photo-title">' +
      (en ? 'Making picture\u2026' : '\u062f\u0631 \u062d\u0627\u0644 \u0633\u0627\u062e\u062a \u0639\u06a9\u0633\u2026') +
      '</p></div>';
    document.body.appendChild(ov);
  }

  function showReady(dataUrl, blob, app, payload) {
    ensureCss();
    closePreview();
    var en = isEn();
    var isFb = app === 'fb';
    var isWhatsApp = app === 'wa';
    var ov = document.createElement('div');
    ov.id = 'st-photo-overlay';
    ov.className = 'st-photo-overlay';
    ov.innerHTML =
      '<div class="st-photo-card">' +
      '<p class="st-photo-title">' + (en ? 'Ready' : '\u0622\u0645\u0627\u062f\u0647') + '</p>' +
      '<img class="st-photo-preview" alt="share" src="' + dataUrl + '" />' +
      '<p class="st-photo-hint">' +
      (isWhatsApp
        ? (en ? 'Choose WhatsApp, then My Status.' : '\u0639\u06a9\u0633 \u0631\u0627 \u0627\u0634\u062a\u0631\u0627\u06a9 \u06a9\u0646\u06cc\u062f.')
        : (en ? 'Share sends the photo + verse + website link.' : '\u0627\u0634\u062a\u0631\u0627\u06a9: \u0639\u06a9\u0633 + \u0622\u06cc\u0647 + \u0644\u06cc\u0646\u06a9')) +
      '</p>' +
      '<div class="st-photo-actions">' +
      '<button type="button" class="st-photo-save" id="st-photo-share">' +
      (isWhatsApp ? (en ? 'Share to WhatsApp' : '\u0627\u0634\u062a\u0631\u0627\u06a9 \u062f\u0631 WhatsApp') : (en ? 'Share photo + link' : '\u0627\u0634\u062a\u0631\u0627\u06a9 \u0639\u06a9\u0633 + \u0644\u06cc\u0646\u06a9')) + '</button>' +
      '<button type="button" class="st-photo-save" id="st-photo-save">' +
      (en ? 'Save picture' : '\u0630\u062e\u06cc\u0631\u0647 \u0639\u06a9\u0633') + '</button>' +
      '<button type="button" class="st-photo-close" id="st-photo-close">' +
      (en ? 'Done' : '\u062a\u0645\u0627\u0645') + '</button>' +
      '</div></div>';
    document.body.appendChild(ov);

    function doFileShare() {
      if (!(blob && navigator.canShare)) return false;
      try {
        var file = new File([blob], 'seventh-trumpet-share.jpg', { type: 'image/jpeg' });
        if (!navigator.canShare({ files: [file] })) return false;
        var p = payload || {};
        var text = '';
        if (p.text) text += p.text + '\n\n';
        if (p.ref) text += p.ref + '\n';
        text += (p.url || siteUrl());
        navigator.share({
          files: [file],
          title: p.title || brand(),
          text: text,
          url: p.url || siteUrl()
        }).catch(function () {});
        return true;
      } catch (e) {
        return false;
      }
    }

    var shareBtn = document.getElementById('st-photo-share');
    if (shareBtn) shareBtn.onclick = function () {
      if (!doFileShare()) {
        if (isWhatsApp && payload) {
          var fallbackText = (payload.text ? payload.text + '\n\n' : '') + (payload.ref ? payload.ref + '\n' : '') + (payload.url || siteUrl());
          window.location.href = 'https://wa.me/?text=' + encodeURIComponent(fallbackText);
        } else {
          document.getElementById('st-photo-save').click();
        }
      }
    };

    document.getElementById('st-photo-save').onclick = function () {
      var a = document.createElement('a');
      a.href = dataUrl;
      a.download = 'seventh-trumpet-share.jpg';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { try { a.remove(); } catch (e) {} }, 400);
    };
    document.getElementById('st-photo-close').onclick = closePreview;
    ov.addEventListener('click', function (e) {
      if (e.target === ov) closePreview();
    });
  }

  function showError() {
    ensureCss();
    closePreview();
    var en = isEn();
    var ov = document.createElement('div');
    ov.id = 'st-photo-overlay';
    ov.className = 'st-photo-overlay';
    ov.innerHTML =
      '<div class="st-photo-card">' +
      '<p class="st-photo-title">' + (en ? 'Could not make picture' : '\u0639\u06a9\u0633 \u0633\u0627\u062e\u062a\u0647 \u0646\u0634\u062f') + '</p>' +
      '<button type="button" class="st-photo-close" id="st-photo-close">' +
      (en ? 'Close' : '\u0628\u0633\u062a\u0646') + '</button></div>';
    document.body.appendChild(ov);
    document.getElementById('st-photo-close').onclick = closePreview;
  }

  window.ST_sharePhoto = function (openIg, app, payload) {
    app = app || (openIg ? 'ig' : 'fb');
    var p = versePayload(payload || null);
    var key = cacheKey(p);

    if (lastCache.key === key && lastCache.blob && lastCache.dataUrl) {
      showReady(lastCache.dataUrl, lastCache.blob, app, payload || null);
      return;
    }

    showLoading();
    pregenerate(payload || null).then(function (pack) {
      if (pack && pack.dataUrl) {
        showReady(pack.dataUrl, pack.blob, app, payload || null);
      } else {
        showError();
      }
    }).catch(function () {
      showError();
    });
  };

  window.ST_shareWithPhoto = function (text, ref, app) {
    window.ST_sharePhoto(app === 'ig', app || 'ig', { text: text || '', ref: ref || '' });
  };
})();

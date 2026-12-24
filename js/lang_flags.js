/* Language flags — ONE circular (onion-ring) flag per language, no emoji twin */
(function () {
  if (window.__stFlagsInit) return;
  window.__stFlagsInit = true;

  function readLang() {
    try {
      var L = localStorage.getItem('cog_lang') || document.documentElement.lang || 'fa';
      return L === 'en' ? 'en' : 'fa';
    } catch (e) { return 'fa'; }
  }

  function setLang(lang) {
    lang = lang === 'en' ? 'en' : 'fa';
    try {
      localStorage.setItem('cog_lang', lang);
      localStorage.setItem('cog_lang_chosen', '1');
    } catch (e) {}
    try {
      document.documentElement.lang = lang;
      document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
    } catch (e2) {}
    try { if (typeof currentLang !== 'undefined') currentLang = lang; } catch (e3) {}
    try { window.currentLang = lang; } catch (e4) {}
    try {
      if (typeof applyLanguage === 'function') applyLanguage();
      else if (window.langFix && typeof window.langFix.apply === 'function') window.langFix.apply(lang);
    } catch (e5) {}
    try {
      window.dispatchEvent(new CustomEvent('cog-lang-changed', { detail: { lang: lang } }));
    } catch (e6) {}
    try { location.reload(); } catch (e7) {}
  }

  function syncActive() {
    var lang = readLang();
    document.querySelectorAll('#st-lang-flags .st-lang-flag').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-lang') === lang);
    });
  }

  function ensureCss() {
    var old = document.getElementById('st-lang-flags-css');
    if (old) old.remove();
    var st = document.createElement('style');
    st.id = 'st-lang-flags-css';
    st.textContent =
      /* Hide every legacy language control */
      '#lang-toggle, button.lang-toggle, [data-lang-toggle], .lang-toggle,' +
      '.st-lang-flags:not(#st-lang-flags), .st-lang-flag:not(#st-lang-flags .st-lang-flag){' +
      'display:none!important;visibility:hidden!important}' +

      '#st-lang-flags{display:inline-flex!important;align-items:center;gap:0.35rem;flex-shrink:0;' +
      'order:4;visibility:visible!important;opacity:1!important;position:relative;z-index:30}' +

      /* Onion-ring button: column with circular flag + short label */
      '#st-lang-flags .st-lang-flag{display:inline-flex!important;flex-direction:column;align-items:center;' +
      'justify-content:center;gap:0.12rem;padding:0.15rem 0.2rem;border:none!important;' +
      'background:transparent!important;color:#fff;cursor:pointer;font-family:inherit;' +
      'min-width:0!important;box-shadow:none!important}' +

      /* The ring itself */
      '#st-lang-flags .st-flag-ring{display:block;width:1.7rem;height:1.7rem;border-radius:50%;' +
      'overflow:hidden;flex-shrink:0;' +
      'border:2.5px solid rgba(255,255,255,0.92);' +
      'box-shadow:0 0 0 1px rgba(0,0,0,0.28), 0 1px 3px rgba(0,0,0,0.25);' +
      'background:#0a2540}' +

      '#st-lang-flags .st-lang-flag.is-active .st-flag-ring{' +
      'border-color:#c9a227;box-shadow:0 0 0 2px rgba(201,162,39,0.55), 0 1px 4px rgba(0,0,0,0.3)}' +

      /* Fill the circle (crop rectangular flag art) */
      '#st-lang-flags .st-flag-svg{display:block;width:100%;height:100%;' +
      'object-fit:cover;transform:scale(1.45);transform-origin:center center;' +
      'border-radius:0!important;box-shadow:none!important}' +

      '#st-lang-flags .st-lang-label{font-size:0.58rem;line-height:1.1;font-weight:700;' +
      'letter-spacing:0.01em;opacity:0.95}' +

      /* Kill any second flag (emoji / ::before / extra img) */
      '#st-lang-flags .st-lang-label::before,#st-lang-flags .st-lang-label::after,' +
      '#st-lang-flags .st-lang-emoji,#st-lang-flags img:not(.st-flag-svg){' +
      'content:none!important;display:none!important;width:0!important;height:0!important}' +

      '@media (max-width:860px){' +
      '#st-lang-flags .st-flag-ring{width:1.55rem;height:1.55rem;border-width:2px}' +
      '}';
    document.head.appendChild(st);
  }

  /* Compact flag art (cropped inside the ring) */
  var FA_SVG =
    '<svg class="st-flag-svg" viewBox="0 0 60 36" aria-hidden="true">' +
    '<rect width="60" height="12" y="0" fill="#239f40"/>' +
    '<rect width="60" height="12" y="12" fill="#fff"/>' +
    '<rect width="60" height="12" y="24" fill="#da0000"/>' +
    '<circle cx="30" cy="18" r="4.2" fill="none" stroke="#da0000" stroke-width="1.2"/>' +
    '</svg>';

  var EN_SVG =
    '<svg class="st-flag-svg" viewBox="0 0 60 36" aria-hidden="true">' +
    '<rect width="60" height="36" fill="#b22234"/>' +
    '<g fill="#fff">' +
    '<rect y="4" width="60" height="4"/>' +
    '<rect y="12" width="60" height="4"/>' +
    '<rect y="20" width="60" height="4"/>' +
    '<rect y="28" width="60" height="4"/>' +
    '</g>' +
    '<rect width="24" height="16" fill="#3c3b6e"/>' +
    '</svg>';

  function makeBtn(lang, label, svg) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'st-lang-flag';
    btn.setAttribute('data-lang', lang);
    btn.setAttribute('aria-label', label);
    btn.innerHTML =
      '<span class="st-flag-ring">' + svg + '</span>' +
      '<span class="st-lang-label">' + label + '</span>';
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (readLang() !== lang) setLang(lang);
    });
    return btn;
  }

  function clearAllFlagUIs() {
    document.querySelectorAll('#st-lang-flags, .st-lang-flags, .st-lang-flag').forEach(function (n) {
      try { n.remove(); } catch (e) {}
    });
    document.querySelectorAll('#lang-toggle, button.lang-toggle, [data-lang-toggle]').forEach(function (n) {
      try {
        n.classList.add('st-lang-hidden');
        n.style.display = 'none';
        n.setAttribute('aria-hidden', 'true');
      } catch (e2) {}
    });
  }

  function paint() {
    ensureCss();
    var actions = document.querySelector('.header-actions');
    if (!actions) return;

    clearAllFlagUIs();

    var wrap = document.createElement('div');
    wrap.id = 'st-lang-flags';
    wrap.className = 'st-lang-flags';
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', 'Language');

    wrap.appendChild(makeBtn('fa', '\u0641\u0627\u0631\u0633\u06cc', FA_SVG));
    wrap.appendChild(makeBtn('en', 'English', EN_SVG));

    actions.insertBefore(wrap, actions.firstChild);
    syncActive();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paint);
  else paint();
  setTimeout(paint, 250);
  setTimeout(paint, 800);
  setTimeout(paint, 1600);
})();

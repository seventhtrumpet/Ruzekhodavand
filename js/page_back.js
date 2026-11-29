/* Back button — always visible on non-home pages */
(function () {
  function isHome() {
    var p = (location.pathname || '').toLowerCase();
    return p === '/' || p.endsWith('/index.html') || p.endsWith('/index') || p === '';
  }
  function isEn() {
    try {
      return (localStorage.getItem('cog_lang') || document.documentElement.lang || 'fa') === 'en';
    } catch (e) { return false; }
  }
  function label() {
    return isEn() ? 'Back' : '\u0628\u0627\u0632\u06af\u0634\u062a';
  }
  function applyLabel() {
    var a = document.getElementById('page-back');
    if (!a) return;
    var text = a.querySelector('.page-back-text');
    if (text) text.textContent = label();
    a.setAttribute('aria-label', label());
    a.setAttribute('title', label());
  }
  function ensureCss() {
    if (document.getElementById('page-back-css')) return;
    var st = document.createElement('style');
    st.id = 'page-back-css';
    st.textContent =
      '#page-back.page-back,.page-back{display:inline-flex!important;align-items:center;justify-content:center;gap:0.15rem;' +
      'height:1.75rem;padding:0 0.5rem;border-radius:8px;' +
      'background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.35);' +
      'color:#fff!important;text-decoration:none;flex-shrink:0;order:8;' +
      'font-family:inherit;font-weight:700;font-size:0.72rem;line-height:1;white-space:nowrap;' +
      'visibility:visible!important;opacity:1!important;position:relative;z-index:30}' +
      '.page-back-icon{font-size:0.9rem;line-height:1}' +
      'html[dir="rtl"] .page-back-icon{transform:scaleX(-1)}' +
      '.page-back-text{max-width:4rem;overflow:hidden;text-overflow:ellipsis}' +
      '.header .header-actions #page-back{display:inline-flex!important}';
    document.head.appendChild(st);
  }
  function inject() {
    if (isHome()) {
      var existing = document.getElementById('page-back');
      if (existing) existing.remove();
      return;
    }
    ensureCss();
    var a = document.getElementById('page-back');
    if (!a) {
      a = document.createElement('a');
      a.id = 'page-back';
      a.className = 'page-back';
      a.href = 'index.html';
      a.innerHTML = '<span class="page-back-icon" aria-hidden="true">\u2039</span><span class="page-back-text">' + label() + '</span>';
      var actions = document.querySelector('.header-actions');
      var inner = document.querySelector('.header-inner');
      if (actions) actions.appendChild(a);
      else if (inner) inner.appendChild(a);
      else document.body.appendChild(a);
    } else {
      a.style.display = 'inline-flex';
      a.style.visibility = 'visible';
      a.style.opacity = '1';
    }
    applyLabel();
  }
  function boot() {
    inject();
    setTimeout(inject, 200);
    setTimeout(inject, 800);
    setTimeout(inject, 1600);
    window.addEventListener('cog-lang-changed', applyLabel);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

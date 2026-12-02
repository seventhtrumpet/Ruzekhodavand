/* Home page daily media showcase — one featured video per day, avoiding recent repeats. */
(function () {
  var POSTS_KEY = 'cog_posts_v1';
  var DAILY_KEY = 'cog_home_daily_feature_v1';
  var RECENT_DAYS = 5;
  var card = null;
  var titleEl = null;
  var textEl = null;
  var typeEl = null;
  var mediaEl = null;
  var dotsEl = null;
  var items = [];
  var currentPost = null;

  function lang() {
    try { return localStorage.getItem('cog_lang') || 'fa'; }
    catch (e) { return 'fa'; }
  }

  function pickTitle(p) {
    var L = lang();
    if (L === 'fa') return p.title_fa || p.title_en || p.title || '';
    return p.title_en || p.title_fa || p.title || '';
  }

  function pickText(p) {
    var L = lang();
    var t = L === 'fa'
      ? (p.desc_fa || p.desc_en || p.description || p.text || p.body || '')
      : (p.desc_en || p.desc_fa || p.description || p.text || p.body || '');
    t = String(t).replace(/<[^>]+>/g, ' ').replace(/\\s+/g, ' ').trim();
    return t.length > 160 ? t.slice(0, 157) + '\u2026' : t;
  }

  function mediaUrl(p) {
    return String(p.externalUrl || p.dataUrl || p.fileUrl || p.url || '').trim();
  }

  function isYouTube(url) { return /youtu\\.be|youtube\\.com/i.test(url || ''); }

  function ytId(url) {
    if (!url) return null;
    try {
      var u = new URL(url);
      if (u.hostname.indexOf('youtu.be') >= 0) return u.pathname.slice(1).split('/')[0] || null;
      if (u.searchParams.get('v')) return u.searchParams.get('v');
      var parts = u.pathname.split('/').filter(Boolean);
      var i = parts.indexOf('embed');
      if (i >= 0 && parts[i + 1]) return parts[i + 1];
      i = parts.indexOf('shorts');
      if (i >= 0 && parts[i + 1]) return parts[i + 1];
    } catch (e) {}
    return null;
  }

  function isAudio(p, url) {
    return p.type === 'audio' || /\\.(mp3|wav|ogg|m4a|aac|flac)(\\?|$)/i.test(url || '') ||
      /\\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(p.filename || '');
  }

  function isImage(p, url) {
    return p.type === 'image' || p.type === 'photo' ||
      /\\.(jpg|jpeg|png|gif|webp|avif)(\\?|$)/i.test(url || '') ||
      (url && url.indexOf('data:image') === 0);
  }

  function isVideo(p, url) {
    return p.type === 'video' || isYouTube(url) || /\\.(mp4|webm|mov|m4v)(\\?|$)/i.test(url || '');
  }

  function typeLabel(kind) {
    var map = {
      fa: { video: 'ویدئو', audio: 'صوت', image: 'عکس', text: 'متن', file: 'فایل' },
      en: { video: 'Video', audio: 'Audio', image: 'Photo', text: 'Text', file: 'File' }
    };
    return (map[lang()] || map.en)[kind] || kind;
  }

  function typeIcon(kind) {
    return { video: '▶', audio: '♫', image: '🖼', text: '✉', file: '📄' }[kind] || '•';
  }

  function classify(p) {
    var url = mediaUrl(p);
    if (isVideo(p, url)) return 'video';
    if (isAudio(p, url)) return 'audio';
    if (isImage(p, url)) return 'image';
    if (pickText(p) || p.type === 'text' || p.type === 'writing') return 'text';
    return 'file';
  }

  function loadLocal() {
    try {
      var arr = JSON.parse(localStorage.getItem(POSTS_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }

  function normalize(list) {
    return (list || []).filter(function (p) {
      return p && (pickTitle(p) || pickText(p) || mediaUrl(p));
    });
  }

  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
  }

  function readDailyState() {
    try {
      var s = JSON.parse(localStorage.getItem(DAILY_KEY) || '{}');
      return s && typeof s === 'object' ? s : {};
    } catch (e) { return {}; }
  }

  function saveDailyState(s) {
    try { localStorage.setItem(DAILY_KEY, JSON.stringify(s)); } catch (e) {}
  }

  function postDate(p) {
    var value = p.createdAt || p.created_at || p.publishedAt || p.published_at ||
      p.timestamp || p.date || p.updatedAt || p.updated_at;
    if (value && typeof value.toDate === 'function') value = value.toDate();
    if (value && typeof value === 'object' && typeof value.seconds === 'number') value = value.seconds * 1000;
    if (typeof value === 'number') return value < 100000000000 ? value * 1000 : value;
    var parsed = value ? Date.parse(value) : NaN;
    return isNaN(parsed) ? 0 : parsed;
  }

  function sortNewestFirst(list) {
    return list.map(function (post, index) {
      return { post: post, index: index, date: postDate(post) };
    }).sort(function (a, b) {
      return (b.date - a.date) || (a.index - b.index);
    }).map(function (entry) { return entry.post; });
  }

  function chooseDailyItem(list) {
    var all = normalize(list);
    if (!all.length) return null;

    // Prefer videos. If the library has no videos, keep the homepage useful with other media.
    var videos = all.filter(function (p) { return classify(p) === 'video'; });
    var pool = sortNewestFirst(videos.length ? videos : all);
    var state = readDailyState();
    var today = todayKey();

    // Keep today's choice stable across refreshes and cloud-sync updates.
    if (state.day === today && state.id) {
      var same = pool.find(function (p) { return String(p.id || '') === String(state.id); });
      if (same) return same;
    }

    var history = Array.isArray(state.history) ? state.history : [];
    var recentIds = history.slice(0, RECENT_DAYS).map(function (x) { return String(x.id); });
    var chosen = pool.find(function (p) { return p.id && recentIds.indexOf(String(p.id)) < 0; });

    // If there are fewer items than the repeat-avoidance window, relax the window
    // only as much as necessary rather than getting stuck on one item.
    if (!chosen) {
      for (var keep = RECENT_DAYS - 1; keep >= 0 && !chosen; keep--) {
        var excluded = history.slice(0, keep).map(function (x) { return String(x.id); });
        chosen = pool.find(function (p) { return p.id && excluded.indexOf(String(p.id)) < 0; });
      }
    }
    if (!chosen) chosen = pool[0];

    var nextHistory = [{ day: today, id: String(chosen.id || '') }]
      .concat(history.filter(function (x) { return x && x.day !== today; })).slice(0, 14);
    saveDailyState({ day: today, id: String(chosen.id || ''), history: nextHistory });
    return chosen;
  }

  function openCurrent() {
    if (!currentPost || !currentPost.id) return;
    window.location.href = 'media.html?play=' + encodeURIComponent(currentPost.id);
  }

  function showItem(p) {
    if (!card || !p) return;
    currentPost = p;
    var kind = classify(p);
    var url = mediaUrl(p);
    var title = pickTitle(p) || typeLabel(kind);
    var text = pickText(p);
    var hasVisual = false;

    card.classList.remove('is-visible');
    setTimeout(function () {
      typeEl.textContent = typeIcon(kind) + ' ' + typeLabel(kind);
      titleEl.textContent = title;
      textEl.textContent = text;
      mediaEl.innerHTML = '';

      if (kind === 'video' && isYouTube(url)) {
        var id = ytId(url);
        if (id) {
          var img = document.createElement('img');
          img.src = 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg';
          img.alt = title;
          img.loading = 'lazy';
          img.onerror = function () { img.remove(); card.classList.add('no-media'); };
          mediaEl.appendChild(img);
          hasVisual = true;
        }
      } else if (kind === 'image' && url && (!url.startsWith('data:') ||
          (url.indexOf('data:image') === 0 && url.length < 200000))) {
        var im = document.createElement('img');
        im.src = url;
        im.alt = title;
        im.loading = 'lazy';
        mediaEl.appendChild(im);
        hasVisual = true;
      } else if (kind === 'audio') {
        mediaEl.innerHTML = '<div class="media-rotator-audio-icon" aria-hidden="true">♫</div>';
        hasVisual = true;
      } else if (kind === 'text') {
        mediaEl.innerHTML = '<div class="media-rotator-quote" aria-hidden="true">“</div>';
        hasVisual = true;
      }

      if (hasVisual) card.classList.remove('no-media');
      else card.classList.add('no-media');
      card.removeAttribute('href');
      card.setAttribute('role', 'link');
      card.setAttribute('tabindex', '0');
      card.setAttribute('data-id', p.id || '');
      card.style.cursor = 'pointer';
      if (dotsEl) dotsEl.innerHTML = '';
      card.classList.add('is-visible');
    }, 180);
  }

  function applyPosts(list) {
    items = normalize(list);
    if (card) card.classList.remove('is-empty');
    var selected = chooseDailyItem(items);
    if (selected) {
      showItem(selected);
      return;
    }
    if (!card) return;
    card.classList.add('is-empty', 'no-media', 'is-visible');
    typeEl.textContent = '';
    titleEl.textContent = lang() === 'fa' ? 'هنوز رسانه‌ای نیست' : 'No media yet';
    textEl.textContent = lang() === 'fa'
      ? 'پس از انتشار در مدیریت، اینجا نمایش داده می‌شود.'
      : 'Posts will appear here after you publish them.';
    mediaEl.innerHTML = '';
    if (dotsEl) dotsEl.innerHTML = '';
    currentPost = null;
  }

  window.refreshMediaRotator = function (list) {
    applyPosts(Array.isArray(list) ? list : loadLocal());
  };
  window.addEventListener('cog-posts-updated', function (event) {
    var incoming = event && event.detail && event.detail.posts;
    applyPosts(Array.isArray(incoming) ? incoming : loadLocal());
  });

  function initFromSources() {
    applyPosts(loadLocal());
    function tryCloud() {
      if (typeof window.pullMediaFromCloud === 'function') {
        window.pullMediaFromCloud().then(function () { applyPosts(loadLocal()); }).catch(function () {});
        return;
      }
      try {
        if (window.firebase && firebase.firestore) {
          firebase.firestore().collection('site').doc('media').get().then(function (snap) {
            if (!snap.exists) return;
            var data = snap.data() || {};
            if (Array.isArray(data.posts) && data.posts.length) {
              try { localStorage.setItem(POSTS_KEY, JSON.stringify(data.posts)); } catch (e) {}
              applyPosts(data.posts);
            }
          }).catch(function () {});
        }
      } catch (e) {}
    }
    setTimeout(tryCloud, 600);
    setTimeout(tryCloud, 2000);
  }

  function boot() {
    card = document.getElementById('media-rotator-card');
    titleEl = document.getElementById('media-rotator-title');
    textEl = document.getElementById('media-rotator-text');
    typeEl = document.getElementById('media-rotator-type');
    mediaEl = document.getElementById('media-rotator-media');
    dotsEl = document.getElementById('media-rotator-dots');
    if (!card) return;
    initFromSources();
    card.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      openCurrent();
    });
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openCurrent();
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

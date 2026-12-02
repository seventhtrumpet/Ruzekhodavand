/* Home page rotating showcase — few items, random each visit, tap opens on Media page */
(function () {
  var POSTS_KEY = 'cog_posts_v1';
  var INTERVAL_MS = 5000;
  var MAX_ITEMS = 12;
  var card = null;
  var titleEl = null;
  var textEl = null;
  var typeEl = null;
  var mediaEl = null;
  var dotsEl = null;
  var stageEl = null;
  var stackEls = [];
  var items = [];
  var order = [];
  var idx = 0;
  var timer = null;
  var transitionTimer = null;
  var renderTimer = null;
  var isTransitioning = false;
  var appliedSignature = '';
  var currentPost = null;

  function lang() {
    try {
      return localStorage.getItem('cog_lang') || 'fa';
    } catch (e) {
      return 'fa';
    }
  }

  function pickTitle(p) {
    var L = lang();
    if (L === 'fa') return p.title_fa || p.title_en || p.title || '';
    return p.title_en || p.title_fa || p.title || '';
  }

  function pickText(p) {
    var L = lang();
    var t = '';
    if (L === 'fa') t = p.desc_fa || p.desc_en || p.description || p.text || p.body || '';
    else t = p.desc_en || p.desc_fa || p.description || p.text || p.body || '';
    t = String(t).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (t.length > 160) t = t.slice(0, 157) + '\u2026';
    return t;
  }

  function mediaUrl(p) {
    return (p.externalUrl || p.dataUrl || p.fileUrl || p.url || '').trim();
  }

  function isYouTube(url) {
    return /youtu\.be|youtube\.com/i.test(url || '');
  }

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
    if (p.type === 'audio') return true;
    return /\.(mp3|wav|ogg|m4a|aac|flac)(\?|$)/i.test(url || '') ||
      /\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(p.filename || '');
  }

  function isImage(p, url) {
    if (p.type === 'image' || p.type === 'photo') return true;
    return /\.(jpg|jpeg|png|gif|webp|avif)(\?|$)/i.test(url || '') ||
      (url && url.indexOf('data:image') === 0);
  }

  function isVideo(p, url) {
    if (p.type === 'video') return true;
    if (isYouTube(url)) return true;
    return /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url || '');
  }

  function typeLabel(kind) {
    var L = lang();
    var map = {
      fa: { video: '\u0648\u06cc\u062f\u06cc\u0648', audio: '\u0635\u0648\u062a', image: '\u0639\u06a9\u0633', text: '\u0645\u062a\u0646', file: '\u0641\u0627\u06cc\u0644' },
      en: { video: 'Video', audio: 'Audio', image: 'Photo', text: 'Text', file: 'File' }
    };
    return (map[L] || map.en)[kind] || kind;
  }

  function typeIcon(kind) {
    return { video: '\u25b6', audio: '\u266a', image: '\ud83d\uddbc', text: '\u2709', file: '\ud83d\udcc4' }[kind] || '\u2022';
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
    } catch (e) {
      return [];
    }
  }

  function mediaIdentity(p) {
    var url = mediaUrl(p);
    if (isYouTube(url)) {
      var videoId = ytId(url);
      if (videoId) return 'youtube:' + videoId;
    }
    if (url) {
      try {
        var parsed = new URL(url, window.location.href);
        parsed.search = '';
        parsed.hash = '';
        return classify(p) + ':' + parsed.href.toLowerCase();
      } catch (e) {
        return classify(p) + ':' + url.split('?')[0].toLowerCase();
      }
    }
    return 'post:' + stablePostId(p);
  }

  function normalize(list) {
    var seen = {};
    return (list || []).filter(function (p) {
      if (!p) return false;
      if (!(pickTitle(p) || pickText(p) || mediaUrl(p))) return false;
      var identity = mediaIdentity(p);
      if (seen[identity]) return false;
      seen[identity] = true;
      return true;
    });
  }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function pickSubset(list) {
    var all = normalize(list);
    if (all.length <= MAX_ITEMS) return shuffle(all);
    return shuffle(all).slice(0, MAX_ITEMS);
  }

  function renderDots() {
    if (!dotsEl) return;
    if (items.length < 2) {
      dotsEl.innerHTML = '';
      return;
    }
    var n = items.length;
    var html = '';
    for (var i = 0; i < n; i++) {
      html += '<span class="media-rotator-dot' + (i === (idx % n) ? ' active' : '') + '"></span>';
    }
    dotsEl.innerHTML = html;
  }

  function openCurrent() {
    if (!currentPost || !currentPost.id) return;
    stop();
    // Always go to Media page and auto-open this item
    window.location.href = 'media.html?play=' + encodeURIComponent(currentPost.id);
  }

  function previewUrl(p) {
    var u = mediaUrl(p);
    if (isYouTube(u)) {
      var id = ytId(u);
      return id ? 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg' : '';
    }
    if (isImage(p, u)) return u;
    return '';
  }

  function refreshStack() {
    if (!stageEl) return;
    var currentPost = order.length ? items[order[idx]] : currentPost;
    var shown = {};
    if (currentPost) shown[stablePostId(currentPost)] = true;
    for (var n = 0; n < stackEls.length; n++) {
      var nextPosition = (idx + n + 1) % Math.max(order.length, 1);
      var post = order.length ? items[order[nextPosition]] : null;
      var postId = post ? stablePostId(post) : '';
      var src = post && !shown[postId] ? previewUrl(post) : '';
      var img = stackEls[n].querySelector('img');
      if (img) {
        if (src) {
          shown[postId] = true;
          img.src = src;
          img.alt = pickTitle(post);
          stackEls[n].style.display = '';
        } else {
          img.removeAttribute('src');
          img.alt = '';
          stackEls[n].style.display = 'none';
        }
      }
    }
  }

  function showItem(p) {
    if (!card || !p) return;
    currentPost = p;
    var kind = classify(p);
    var url = mediaUrl(p);
    var title = pickTitle(p) || typeLabel(kind);
    var text = pickText(p);
    var hasVisual = false;

    card.classList.toggle('is-video', kind === 'video');
    card.classList.remove('is-visible');
    if (renderTimer) clearTimeout(renderTimer);
    renderTimer = setTimeout(function () {
      renderTimer = null;
      isTransitioning = false;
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
          img.onerror = function () {
            img.remove();
            card.classList.add('no-media');
          };
          mediaEl.appendChild(img);
          hasVisual = true;
        }
      } else if (kind === 'image' && url && ((!url.startsWith('data:')) || (url.indexOf('data:image') === 0 && url.length < 200000))) {
        var im = document.createElement('img');
        im.src = url;
        im.alt = title;
        im.loading = 'lazy';
        mediaEl.appendChild(im);
        hasVisual = true;
      } else if (kind === 'audio') {
        mediaEl.innerHTML = '<div class="media-rotator-audio-icon" aria-hidden="true">\u266a</div>';
        hasVisual = true;
      } else if (kind === 'text') {
        mediaEl.innerHTML = '<div class="media-rotator-quote" aria-hidden="true">\u201c</div>';
        hasVisual = true;
      }

      if (hasVisual) card.classList.remove('no-media');
      else card.classList.add('no-media');

      card.removeAttribute('href');
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      card.setAttribute('data-id', p.id || '');
      card.style.cursor = 'pointer';
      card.classList.remove('is-sliding');
      if (stageEl) stageEl.classList.remove('is-wheel-turning');
      card.classList.add('is-visible');
      refreshStack();
      renderDots();
    }, 180);
  }

  function next() {
    if (!items.length || isTransitioning) return;
    isTransitioning = true;
    if (!order.length || idx >= order.length - 1) {
      order = shuffle(items.map(function (_, i) { return i; }));
      // Avoid showing the same item at the boundary of two shuffled rounds.
      if (order.length > 1 && stablePostId(items[order[0]]) === stablePostId(currentPost)) order.push(order.shift());
      idx = 0;
    } else {
      idx++;
    }
    if (stageEl) stageEl.classList.add('is-wheel-turning');
    if (card) card.classList.add('is-sliding');
    if (transitionTimer) clearTimeout(transitionTimer);
    transitionTimer = setTimeout(function () {
      transitionTimer = null;
      showItem(items[order[idx]]);
    }, 980);
  }

  function start() {
    stop();
    isTransitioning = false;
    if (stageEl) stageEl.classList.remove('is-wheel-turning');
    if (card) card.classList.remove('is-sliding');
    if (!items.length) {
      if (card) {
        card.classList.add('is-empty');
        card.classList.add('no-media');
        typeEl.textContent = '';
        titleEl.textContent = lang() === 'fa' ? 'هنوز رسانه‌ای نیست' : 'No media yet';
        textEl.textContent = lang() === 'fa' ? 'پس از انتشار در ادمین، اینجا نمایش داده می‌شود.' : 'Posts will appear here after you publish them.';
        mediaEl.innerHTML = '';
        card.classList.add('is-visible');
      }
      return;
    }
    if (card) card.classList.remove('is-empty');
    order = shuffle(items.map(function (_, i) { return i; }));
    idx = 0;
    showItem(items[order[idx]]);
    renderDots();
    timer = setInterval(next, INTERVAL_MS);
  }

  function stop() {
    if (timer) clearInterval(timer);
    if (transitionTimer) clearTimeout(transitionTimer);
    if (renderTimer) clearTimeout(renderTimer);
    timer = null;
    transitionTimer = null;
    renderTimer = null;
    isTransitioning = false;
  }


  // Select one video per local calendar day, keeping a short per-device repeat history.
  var DAILY_KEY = 'cog_home_daily_feature_v1';
  var RECENT_DAYS = 5;

  function dailyKey() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
  }

  function stablePostId(p) {
    return String(p.id || mediaUrl(p) || pickTitle(p));
  }

  function postTimestamp(p) {
    var v = p.createdAt || p.created_at || p.publishedAt || p.published_at ||
      p.timestamp || p.date || p.updatedAt || p.updated_at;
    if (v && typeof v.toDate === 'function') v = v.toDate();
    if (v && typeof v === 'object' && typeof v.seconds === 'number') v = v.seconds * 1000;
    if (typeof v === 'number') return v < 100000000000 ? v * 1000 : v;
    var n = v ? Date.parse(v) : 0;
    return isNaN(n) ? 0 : n;
  }

  function chooseDailySubset(list) {
    var all = normalize(list);
    if (!all.length) return [];
    var videos = all.filter(function (p) { return classify(p) === 'video'; });
    var pool = videos.length ? videos : all;
    pool = pool.slice().sort(function (a, b) { return postTimestamp(b) - postTimestamp(a); });

    var today = dailyKey();
    var state = {};
    try { state = JSON.parse(localStorage.getItem(DAILY_KEY) || '{}') || {}; } catch (e) {}
    var byId = {};
    pool.forEach(function (p) { byId[stablePostId(p)] = p; });

    if (state.day === today && Array.isArray(state.ids)) {
      var saved = state.ids.map(function (id) { return byId[String(id)]; }).filter(Boolean);
      if (saved.length) return saved.slice(0, MAX_ITEMS);
    }

    var history = Array.isArray(state.history) ? state.history : [];
    var excluded = [];
    history.slice(0, RECENT_DAYS).forEach(function (entry) {
      if (entry && Array.isArray(entry.ids)) excluded = excluded.concat(entry.ids.map(String));
      else if (entry && entry.id) excluded.push(String(entry.id));
    });

    var fresh = shuffle(pool.filter(function (p) {
      return excluded.indexOf(stablePostId(p)) < 0;
    }));
    var selected = fresh.slice(0, MAX_ITEMS);
    if (selected.length < Math.min(MAX_ITEMS, pool.length)) {
      var selectedIds = selected.map(stablePostId);
      var fill = shuffle(pool.filter(function (p) {
        return selectedIds.indexOf(stablePostId(p)) < 0;
      }));
      selected = selected.concat(fill.slice(0, MAX_ITEMS - selected.length));
    }

    var ids = selected.map(stablePostId);
    var nextHistory = [{ day: today, ids: ids }]
      .concat(history.filter(function (x) { return x && x.day !== today; })).slice(0, 14);
    try { localStorage.setItem(DAILY_KEY, JSON.stringify({ day: today, ids: ids, history: nextHistory })); } catch (e) {}
    return selected;
  }

  function applyPosts(list) {
    var nextItems = chooseDailySubset(list);
    var signature = nextItems.map(mediaIdentity).sort().join('|');
    if (signature && signature === appliedSignature && timer) return;
    items = nextItems;
    appliedSignature = signature;
    if (card) card.classList.remove('is-empty');
    start();
  }

  // Refresh the home showcase whenever cloud sync updates the public media list.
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
        window.pullMediaFromCloud().then(function () {
          applyPosts(loadLocal());
        }).catch(function () {});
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
    if (card) {
      stageEl = document.createElement('div');
      stageEl.className = 'media-rotator-stage';
      card.parentNode.insertBefore(stageEl, card);
      stageEl.appendChild(card);
      for (var s = 0; s < 2; s++) {
        var layer = document.createElement('div');
        layer.className = 'media-rotator-stack-card ' + (s === 0 ? 'stack-one' : 'stack-two');
        var preview = document.createElement('img');
        preview.alt = '';
        preview.loading = 'lazy';
        layer.appendChild(preview);
        stageEl.insertBefore(layer, card);
        stackEls.push(layer);
      }
    }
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

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop();
      else if (items.length) start();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();

/* Secure bilingual admin panel. Firestore rules are the authorization boundary. */
(function () {
  'use strict';
  var ADMIN_EMAIL = 'info.seventhtrumpet@gmail.com';
  var CONFIG = {
    apiKey: 'AIzaSyACmzOLWCtIBboDBTu8IbnjeS9NG-5Z87E',
    authDomain: 'lalala-9a4b6.firebaseapp.com',
    projectId: 'lalala-9a4b6',
    storageBucket: 'lalala-9a4b6.firebasestorage.app',
    messagingSenderId: '304381949568',
    appId: '1:304381949568:web:2178a803c6950d448bd865'
  };
  var auth, db, editingId = null, cachedPosts = [];

  function el(id) { return document.getElementById(id); }
  function setStatus(message, isError) {
    var box = el('admin-status');
    box.textContent = message;
    box.classList.toggle('error', !!isError);
  }
  function showSignedOut() {
    el('login-card').hidden = false;
    el('workspace').hidden = true;
  }
  function showSignedIn(user) {
    el('login-card').hidden = true;
    el('workspace').hidden = false;
    el('signed-in-as').textContent = user.email || '';
  }
  function allowed(user) {
    return !!(user && user.email && user.email.toLowerCase() === ADMIN_EMAIL && user.emailVerified);
  }
  function resetForm() {
    editingId = null;
    el('post-form').reset();
    el('form-heading').textContent = 'افزودن ویدیو / Add a video';
    el('save-post').textContent = 'ذخیره و انتشار / Save & publish';
    el('cancel-edit').hidden = true;
  }
  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c];
    });
  }
  function titleOf(post) { return post.title_en || post.title_fa || post.title || '(Untitled)'; }
  function renderPosts() {
    var root = el('posts-list');
    if (!cachedPosts.length) {
      root.textContent = 'هنوز رسانه‌ای منتشر نشده است. / No media published yet.';
      return;
    }
    root.innerHTML = cachedPosts.slice().sort(function (a,b) {
      return new Date(b.date || b.createdAt || 0) - new Date(a.date || a.createdAt || 0);
    }).map(function (post) {
      return '<div class="post-row"><div><div class="post-title">' + escapeHtml(titleOf(post)) +
        '</div><div class="muted">' + escapeHtml(post.type || 'media') + ' · ' +
        escapeHtml(post.externalUrl || '') + '</div></div><div class="admin-actions">' +
        '<button class="admin-btn secondary" type="button" data-edit="' + escapeHtml(post.id) + '">ویرایش / Edit</button>' +
        '<button class="admin-btn danger" type="button" data-delete="' + escapeHtml(post.id) + '">حذف / Delete</button>' +
        '</div></div>';
    }).join('');
  }
  function loadMedia() {
    setStatus('در حال دریافت رسانه‌ها… / Loading published media…');
    return db.collection('site').doc('media').get().then(function (snap) {
      var data = snap.exists ? (snap.data() || {}) : {};
      cachedPosts = Array.isArray(data.posts) ? data.posts : [];
      renderPosts();
      setStatus('اتصال امن برقرار است. / Secure admin session ready.');
    }).catch(function (err) {
      setStatus('بارگذاری ناموفق بود: ' + (err.code || err.message) + ' / Could not load media.', true);
      throw err;
    });
  }
  function validHttpsUrl(raw) {
    try {
      var u = new URL(raw.trim());
      return u.protocol === 'https:' ? u.href : null;
    } catch (e) { return null; }
  }
  function savePosts(nextPosts) {
    var ref = db.collection('site').doc('media');
    return db.runTransaction(function (tx) {
      return tx.get(ref).then(function (snap) {
        var old = snap.exists ? (snap.data() || {}) : {};
        tx.set(ref, {
          posts: nextPosts,
          playlists: Array.isArray(old.playlists) ? old.playlists : [],
          live: old.live && typeof old.live === 'object' ? old.live : {},
          updatedAt: Date.now()
        });
      });
    }).then(function () {
      cachedPosts = nextPosts;
      renderPosts();
      setStatus('با موفقیت منتشر شد. / Published successfully. The public website will sync shortly.');
    }).catch(function (err) {
      setStatus('انتشار انجام نشد: ' + (err.code || err.message) + ' / Publish failed.', true);
      throw err;
    });
  }
  function fillEdit(id) {
    var post = cachedPosts.find(function (p) { return p.id === id; });
    if (!post) return;
    editingId = id;
    el('title-fa').value = post.title_fa || '';
    el('title-en').value = post.title_en || '';
    el('desc-fa').value = post.desc_fa || '';
    el('desc-en').value = post.desc_en || '';
    el('media-url').value = post.externalUrl || post.url || '';
    el('media-type').value = post.type || 'video';
    el('form-heading').textContent = 'ویرایش رسانه / Edit media';
    el('save-post').textContent = 'ذخیره تغییرات / Save changes';
    el('cancel-edit').hidden = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function deletePost(id) {
    var post = cachedPosts.find(function (p) { return p.id === id; });
    if (!post || !window.confirm('این رسانه حذف شود؟ / Delete this media item?')) return;
    savePosts(cachedPosts.filter(function (p) { return p.id !== id; })).then(function () {
      if (editingId === id) resetForm();
    });
  }
  function bind() {
    el('google-login').addEventListener('click', function () {
      var provider = new firebase.auth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      auth.signInWithPopup(provider).catch(function (err) {
        setStatus('ورود ناموفق بود: ' + (err.code || err.message), true);
      });
    });
    el('email-login').addEventListener('submit', function (event) {
      event.preventDefault();
      auth.signInWithEmailAndPassword(el('email').value.trim(), el('password').value)
        .catch(function (err) { setStatus('ورود ناموفق بود: ' + (err.code || err.message), true); });
    });
    el('sign-out').addEventListener('click', function () { auth.signOut(); });
    el('reload-media').addEventListener('click', loadMedia);
    el('cancel-edit').addEventListener('click', resetForm);
    el('posts-list').addEventListener('click', function (event) {
      var edit = event.target.closest('[data-edit]');
      var del = event.target.closest('[data-delete]');
      if (edit) fillEdit(edit.getAttribute('data-edit'));
      if (del) deletePost(del.getAttribute('data-delete'));
    });
    el('post-form').addEventListener('submit', function (event) {
      event.preventDefault();
      var user = auth.currentUser;
      if (!allowed(user)) {
        setStatus('این حساب اجازه انتشار ندارد. / This account is not authorized to publish.', true);
        return;
      }
      var url = validHttpsUrl(el('media-url').value);
      if (!url) {
        setStatus('لطفاً یک نشانی معتبر HTTPS وارد کنید. / Enter a valid HTTPS URL.', true);
        return;
      }
      var fa = el('title-fa').value.trim(), en = el('title-en').value.trim();
      if (!fa && !en) {
        setStatus('حداقل یک عنوان وارد کنید. / Enter at least one title.', true);
        return;
      }
      var now = new Date().toISOString();
      var id = editingId || ('st_' + Date.now() + '_' + Math.random().toString(36).slice(2,8));
      var previous = cachedPosts.find(function (p) { return p.id === id; }) || {};
      var post = Object.assign({}, previous, {
        id: id, type: el('media-type').value,
        title_fa: fa, title_en: en,
        desc_fa: el('desc-fa').value.trim(), desc_en: el('desc-en').value.trim(),
        externalUrl: url, date: previous.date || now, createdAt: previous.createdAt || now,
        updatedAt: now
      });
      var next = editingId
        ? cachedPosts.map(function (p) { return p.id === id ? post : p; })
        : [post].concat(cachedPosts);
      el('save-post').disabled = true;
      savePosts(next).then(resetForm).finally(function () { el('save-post').disabled = false; });
    });
  }
  function boot() {
    try {
      if (!window.firebase) throw new Error('Firebase SDK did not load.');
      if (!firebase.apps.length) firebase.initializeApp(CONFIG);
      auth = firebase.auth();
      db = firebase.firestore();
      bind();
      auth.onAuthStateChanged(function (user) {
        if (!user) {
          showSignedOut();
          setStatus('برای ادامه وارد شوید. / Sign in to continue.');
          return;
        }
        if (!allowed(user)) {
          showSignedOut();
          setStatus('این حساب در فهرست مدیران مجاز نیست. از حساب info.seventhtrumpet@gmail.com استفاده کنید. / This account is not allowlisted.', true);
          auth.signOut();
          return;
        }
        showSignedIn(user);
        loadMedia().catch(function () {});
      });
    } catch (err) {
      showSignedOut();
      setStatus('راه‌اندازی پنل ناموفق بود: ' + err.message, true);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
/* SeventhTrumpet.org — lightweight PDF/PPTX document mini-player.
   Documents are streamed from their existing public URL; this script does not
   upload files or store file bytes in the website repository. */
(function () {
  'use strict';
  if (window.__stDocumentPlayerInstalled) return;
  window.__stDocumentPlayerInstalled = true;

  var originalOpenPost = window.openPost;
  var panel, frame, titleNode, downloadLink, noteNode, bodyNode;
  var activeUrl = '';

  function getPost(id) {
    if (Array.isArray(window.posts)) {
      var found = window.posts.find(function (p) { return p && String(p.id) === String(id); });
      if (found) return found;
    }
    try {
      if (typeof posts !== 'undefined' && Array.isArray(posts)) {
        return posts.find(function (p) { return p && String(p.id) === String(id); }) || null;
      }
    } catch (e) {}
    return null;
  }

  function getUrl(post) {
    return String(post.externalUrl || post.fileUrl || post.url || post.dataUrl || '').trim();
  }

  function getExtension(post, url) {
    var name = String(post.filename || post.name || '').toLowerCase();
    var cleanUrl = String(url || '').split('#')[0].split('?')[0].toLowerCase();
    var match = (name || cleanUrl).match(/\.(pdf|pptx|ppt)$/);
    return match ? match[1] : '';
  }

  function safeHttpUrl(value) {
    try {
      var u = new URL(value, window.location.href);
      return (u.protocol === 'https:' || u.protocol === 'http:') ? u.href : '';
    } catch (e) {
      return '';
    }
  }

  function addStyles() {
    if (document.getElementById('st-document-player-css')) return;
    var style = document.createElement('style');
    style.id = 'st-document-player-css';
    style.textContent =
      '#st-document-player{position:fixed;z-index:10050;right:16px;bottom:16px;width:min(960px,calc(100vw - 32px));height:min(82vh,760px);display:none;flex-direction:column;background:#fff;color:#172333;border:1px solid rgba(10,37,64,.2);border-radius:14px;box-shadow:0 16px 55px rgba(0,0,0,.28);overflow:hidden;direction:ltr;font-family:Inter,Arial,sans-serif}' +
      '#st-document-player.st-doc-open{display:flex}' +
      '#st-document-player .st-doc-head{min-height:54px;display:flex;align-items:center;gap:10px;padding:8px 12px;background:#0a2540;color:#fff}' +
      '#st-document-player .st-doc-title{font-weight:700;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;text-align:left}' +
      '#st-document-player .st-doc-actions{display:flex;align-items:center;gap:6px;flex-shrink:0}' +
      '#st-document-player button,#st-document-player a{font:inherit}' +
      '#st-document-player .st-doc-action{min-width:34px;height:34px;padding:0 9px;border:1px solid rgba(255,255,255,.28);border-radius:8px;background:rgba(255,255,255,.1);color:#fff;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;font-size:13px}' +
      '#st-document-player .st-doc-action:hover{background:rgba(255,255,255,.2)}' +
      '#st-document-player .st-doc-body{position:relative;flex:1;min-height:0;background:#e9edf2}' +
      '#st-document-player .st-doc-frame{display:block;width:100%;height:100%;border:0;background:#fff}' +
      '#st-document-player .st-doc-note{position:absolute;left:12px;right:12px;bottom:12px;margin:0;padding:9px 12px;border-radius:8px;background:rgba(10,37,64,.92);color:#fff;font-size:12px;line-height:1.5;text-align:center;pointer-events:none}' +
      '#st-document-player.st-doc-mini{width:min(340px,calc(100vw - 24px));height:58px;right:12px;bottom:12px;border-radius:12px}' +
      '#st-document-player.st-doc-mini .st-doc-head{min-height:58px;cursor:pointer}' +
      '#st-document-player.st-doc-mini .st-doc-body{display:none}' +
      '#st-document-player.st-doc-full{inset:10px;width:auto;height:auto;border-radius:12px}' +
      '@media(max-width:600px){#st-document-player{inset:8px;width:auto;height:auto;border-radius:12px}#st-document-player.st-doc-mini{inset:auto 8px 8px auto;width:min(300px,calc(100vw - 16px));height:56px}#st-document-player .st-doc-head{min-height:50px;padding:7px 8px}#st-document-player .st-doc-action{min-width:32px;height:32px;padding:0 7px}#st-document-player.st-doc-full{inset:4px}}';
    document.head.appendChild(style);
  }

  function buildPanel() {
    if (panel) return;
    addStyles();
    panel = document.createElement('section');
    panel.id = 'st-document-player';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Document reader');

    var head = document.createElement('div');
    head.className = 'st-doc-head';

    titleNode = document.createElement('div');
    titleNode.className = 'st-doc-title';
    titleNode.title = 'Tap to restore document';
    titleNode.addEventListener('click', restorePanel);

    var actions = document.createElement('div');
    actions.className = 'st-doc-actions';

    downloadLink = document.createElement('a');
    downloadLink.className = 'st-doc-action';
    downloadLink.textContent = 'Download';
    downloadLink.target = '_blank';
    downloadLink.rel = 'noopener';
    downloadLink.setAttribute('aria-label', 'Download original file');

    var minimize = document.createElement('button');
    minimize.type = 'button';
    minimize.className = 'st-doc-action';
    minimize.textContent = '—';
    minimize.setAttribute('aria-label', 'Minimize reader');
    minimize.addEventListener('click', minimizePanel);

    var expand = document.createElement('button');
    expand.type = 'button';
    expand.className = 'st-doc-action';
    expand.textContent = '□';
    expand.setAttribute('aria-label', 'Toggle full screen');
    expand.addEventListener('click', toggleFull);

    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'st-doc-action';
    close.textContent = '×';
    close.setAttribute('aria-label', 'Close reader');
    close.addEventListener('click', closePanel);

    actions.appendChild(downloadLink);
    actions.appendChild(minimize);
    actions.appendChild(expand);
    actions.appendChild(close);
    head.appendChild(titleNode);
    head.appendChild(actions);

    bodyNode = document.createElement('div');
    bodyNode.className = 'st-doc-body';
    frame = document.createElement('iframe');
    frame.className = 'st-doc-frame';
    frame.title = 'Lesson document';
    frame.loading = 'lazy';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    bodyNode.appendChild(frame);

    noteNode = document.createElement('p');
    noteNode.className = 'st-doc-note';
    noteNode.hidden = true;
    bodyNode.appendChild(noteNode);

    panel.appendChild(head);
    panel.appendChild(bodyNode);
    document.body.appendChild(panel);
  }

  function openDocument(post, url, ext) {
    buildPanel();
    activeUrl = url;
    titleNode.textContent = (post.title_en || post.title_fa || post.title || post.filename || 'Lesson document');
    downloadLink.href = url;
    downloadLink.download = post.filename || '';
    panel.classList.remove('st-doc-mini', 'st-doc-full');
    panel.classList.add('st-doc-open');

    noteNode.hidden = true;
    noteNode.textContent = '';

    if (ext === 'pdf') {
      frame.src = url;
      noteNode.textContent = 'If the PDF does not appear, use Download to open the original file.';
      noteNode.hidden = false;
    } else {
      var officeUrl = 'https://view.officeapps.live.com/op/embed.aspx?src=' + encodeURIComponent(url);
      frame.src = officeUrl;
      noteNode.textContent = 'PowerPoint preview needs a publicly accessible file link. If preview fails, download the original PPTX.';
      noteNode.hidden = false;
    }
  }

  function minimizePanel() {
    if (!panel) return;
    panel.classList.remove('st-doc-full');
    panel.classList.add('st-doc-mini');
  }

  function restorePanel() {
    if (!panel) return;
    panel.classList.remove('st-doc-mini');
  }

  function toggleFull() {
    if (!panel) return;
    if (panel.classList.contains('st-doc-full')) panel.classList.remove('st-doc-full');
    else {
      panel.classList.remove('st-doc-mini');
      panel.classList.add('st-doc-full');
    }
  }

  function closePanel() {
    if (!panel) return;
    panel.classList.remove('st-doc-open', 'st-doc-mini', 'st-doc-full');
    frame.src = 'about:blank';
    activeUrl = '';
  }

  window.openPost = function (id) {
    var post = getPost(id);
    if (!post) {
      if (typeof originalOpenPost === 'function') return originalOpenPost(id);
      return;
    }
    var rawUrl = getUrl(post);
    var url = safeHttpUrl(rawUrl);
    var ext = getExtension(post, rawUrl);
    if (url && (ext === 'pdf' || ext === 'pptx' || ext === 'ppt')) {
      openDocument(post, url, ext);
      return;
    }
    if (typeof originalOpenPost === 'function') return originalOpenPost(id);
  };

  window.closeDocumentPlayer = closePanel;
  window.addEventListener('pagehide', closePanel);
})();
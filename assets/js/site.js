/* Vicky Chen Portfolio — small progressive enhancements.
   Content and navigation work without this script. */
(function () {
  // Mobile menu
  var toggle = document.querySelector('.menu-toggle');
  var nav = document.getElementById('main-nav');
  if (toggle && nav) {
    var close = function () {
      toggle.setAttribute('aria-expanded', 'false');
      nav.classList.remove('is-open');
    };
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      nav.classList.toggle('is-open', !open);
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) close();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        close();
        toggle.focus();
      }
    });
    window.matchMedia('(min-width: 721px)').addEventListener('change', function (mq) {
      if (mq.matches) close();
    });
  }

  // Work tabs (UX / Visual). #ux or #visual in the URL opens that tab.
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.work-tabs [role="tab"]'));
  if (tabs.length) {
    var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
    var workSection = document.getElementById('work');
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var select = function (i, opts) {
      opts = opts || {};
      tabs.forEach(function (t, j) {
        var on = i === j;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        panels[j].classList.toggle('is-active', on);
        panels[j].hidden = !on;
      });
      if (opts.focus) tabs[i].focus();
      if (opts.updateHash && history.replaceState) history.replaceState(null, '', '#' + panels[i].id);
      // If the tab bar has scrolled out of view, bring the section back to the top
      if (opts.keepInView && workSection.getBoundingClientRect().top < 0) {
        workSection.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(i, { updateHash: true, keepInView: true }); });
      t.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = tabs.length - 1;
        if (next !== null) {
          e.preventDefault();
          select(next, { focus: true, updateHash: true });
        }
      });
    });
    var jumpToWork = function (smooth) {
      var header = document.querySelector('.site-header');
      var offset = (header ? header.offsetHeight : 0) + 32; // 浮動導覽列上方 12px + 下方留白 20px（同 CSS scroll-padding-top）
      var top = workSection.getBoundingClientRect().top + window.pageYOffset - offset;
      window.scrollTo({ top: top, behavior: smooth && !reduceMotion ? 'smooth' : 'instant' });
    };
    var fromHash = function (e) {
      var id = location.hash.slice(1);
      for (var i = 0; i < panels.length; i++) {
        if (panels[i].id === id) {
          select(i);
          jumpToWork(Boolean(e)); // smooth for in-page hash changes, instant on page load
          return true;
        }
      }
      return false;
    };
    select(0);
    if (fromHash()) {
      // Re-align once fonts/images have settled
      window.addEventListener('load', function () { jumpToWork(false); }, { once: true });
    }
    window.addEventListener('hashchange', fromHash);
  }

  // 作品卡片：滑鼠在封面或標題上時，游標變成標籤（有案例頁＝See More；沒有＝HTML 裡寫好的 Coming Soon）
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('.project-card').forEach(function (card) {
      var label = card.querySelector('.cursor-label');
      if (!label) {
        if (!card.querySelector('a[href]')) return;
        label = document.createElement('span');
        label.className = 'cursor-label';
        label.setAttribute('aria-hidden', 'true');
        label.textContent = 'See More';
        card.appendChild(label);
      }
      var move = function (e) {
        label.style.setProperty('--cursor-x', e.clientX + 'px');
        label.style.setProperty('--cursor-y', e.clientY + 'px');
        card.classList.add('is-pointing');
      };
      card.querySelectorAll('.cover, h3').forEach(function (t) {
        t.addEventListener('pointerenter', move);
        t.addEventListener('pointermove', move);
        t.addEventListener('pointerleave', function () { card.classList.remove('is-pointing'); });
      });
    });
  }

  // 案例頁的操作錄影：捲到畫面中才播放（靜音循環）；系統設定減少動態時不自動播放
  var videos = Array.prototype.slice.call(document.querySelectorAll('video.phone-video'));
  if (videos.length && 'IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var v = entry.target;
        if (entry.isIntersecting) {
          if (v.dataset.userPaused) return; // 使用者自己按了暫停就不要再自動播
          var p = v.play(); if (p && p.catch) p.catch(function () {});
        } else if (!v.paused) {
          v.dataset.autoPause = '1';
          v.pause();
        }
      });
    }, { threshold: 0.4 });
    videos.forEach(function (v) {
      v.addEventListener('pause', function () {
        if (v.dataset.autoPause) delete v.dataset.autoPause;
        else v.dataset.userPaused = '1';
      });
      v.addEventListener('play', function () { delete v.dataset.userPaused; });
      vio.observe(v);
    });
  }

  // Footer year
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  // Case-study table of contents: mark the section in view
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll('.toc a[href^="#"]'));
  if (tocLinks.length && 'IntersectionObserver' in window) {
    var byId = {};
    tocLinks.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var setActive = function (id) {
      tocLinks.forEach(function (a) { a.removeAttribute('aria-current'); });
      if (byId[id]) byId[id].setAttribute('aria-current', 'true');
    };
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    }, { rootMargin: '-30% 0px -60% 0px' });
    Object.keys(byId).forEach(function (id) {
      var section = document.getElementById(id);
      if (section) observer.observe(section);
    });
  }

  // Image lightbox: links with data-lightbox open fullscreen in a <dialog>.
  // Without JS (or <dialog> support) the link simply opens the full image.
  var lbLinks = Array.prototype.slice.call(document.querySelectorAll('a[data-lightbox]'));
  if (lbLinks.length && typeof HTMLDialogElement === 'function') {
    var dlg = document.createElement('dialog');
    dlg.className = 'lightbox';
    dlg.setAttribute('aria-label', '圖片放大檢視');
    dlg.innerHTML =
      '<div class="lightbox__bar">' +
        '<span class="lightbox__count" aria-live="polite"></span>' +
        '<button type="button" class="lightbox__close"><span aria-hidden="true">✕</span>關閉</button>' +
      '</div>' +
      '<button type="button" class="lightbox__nav lightbox__prev" aria-label="上一張"><span aria-hidden="true">←</span></button>' +
      '<div class="lightbox__stage"><img alt=""></div>' +
      '<button type="button" class="lightbox__nav lightbox__next" aria-label="下一張"><span aria-hidden="true">→</span></button>';
    document.body.appendChild(dlg);
    var lbImg = dlg.querySelector('img');
    var lbCount = dlg.querySelector('.lightbox__count');
    var lbGroup = [], lbIndex = 0, lbOpener = null, lbToken = 0;

    var lbShow = function (i) {
      lbIndex = (i + lbGroup.length) % lbGroup.length;
      var link = lbGroup[lbIndex];
      var thumb = link.querySelector('img');
      var token = ++lbToken;
      // Show the already-loaded thumbnail at once, then swap in the full image.
      // Extra slides of a carousel post are hidden links with no thumbnail (alt in data-alt).
      if (thumb) lbImg.src = thumb.currentSrc || thumb.src;
      else lbImg.removeAttribute('src');
      lbImg.alt = thumb ? thumb.alt : (link.getAttribute('data-alt') || '');
      var full = new Image();
      full.onload = function () { if (token === lbToken) lbImg.src = full.src; };
      full.src = link.href;
      lbCount.textContent = (lbIndex + 1) + ' / ' + lbGroup.length;
      var multi = lbGroup.length > 1;
      dlg.querySelectorAll('.lightbox__nav').forEach(function (b) { b.hidden = !multi; });
    };
    var lbClose = function () {
      document.documentElement.classList.remove('has-lightbox');
      if (dlg.open) dlg.close();
    };

    lbLinks.forEach(function (link) {
      link.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        var name = link.getAttribute('data-lightbox');
        lbGroup = lbLinks.filter(function (l) { return l.getAttribute('data-lightbox') === name; });
        lbOpener = link;
        lbShow(lbGroup.indexOf(link));
        document.documentElement.classList.add('has-lightbox');
        dlg.showModal();
        dlg.querySelector('.lightbox__close').focus();
      });
    });

    dlg.querySelector('.lightbox__close').addEventListener('click', lbClose);
    dlg.querySelector('.lightbox__prev').addEventListener('click', function () { lbShow(lbIndex - 1); });
    dlg.querySelector('.lightbox__next').addEventListener('click', function () { lbShow(lbIndex + 1); });
    // Clicking the dark area around the image closes it.
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg || e.target.classList.contains('lightbox__stage') || e.target.classList.contains('lightbox__bar')) lbClose();
    });
    dlg.addEventListener('keydown', function (e) {
      if (lbGroup.length < 2) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); lbShow(lbIndex - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); lbShow(lbIndex + 1); }
    });
    // Swipe left/right on touch screens.
    var touchX = null;
    dlg.addEventListener('touchstart', function (e) { touchX = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
    dlg.addEventListener('touchend', function (e) {
      if (touchX === null || lbGroup.length < 2) return;
      var dx = e.changedTouches[0].clientX - touchX;
      touchX = null;
      if (Math.abs(dx) > 50) lbShow(lbIndex + (dx < 0 ? 1 : -1));
    });
    // Esc also fires "close" via the native cancel; restore the page either way.
    dlg.addEventListener('close', function () {
      document.documentElement.classList.remove('has-lightbox');
      lbToken++;
      lbImg.removeAttribute('src');
      if (lbOpener) lbOpener.focus();
    });
  }
})();

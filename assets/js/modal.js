(function (global) {
  'use strict';

  var FALLBACK_MODAL_IMG =
    'data:image/svg+xml;charset=UTF-8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800">' +
        '<rect width="600" height="800" fill="#0c091a"/>' +
        '<circle cx="300" cy="320" r="80" fill="#2d1f54"/>' +
        '<path d="M160 610c0-88 62-148 140-148s140 60 140 148" fill="#2d1f54"/>' +
        '<text x="300" y="710" text-anchor="middle" fill="#988eb8" font-family="sans-serif" font-size="22" letter-spacing="4">DIVA INDEX</text>' +
      '</svg>'
    );

  var activeModalKeyHandler = null;
  var previousFocusedEl = null;

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function attachImageHandlers(rootEl) {
    if (!rootEl) return;
    var imgs = rootEl.querySelectorAll('img[data-skeleton-img]');
    for (var i = 0; i < imgs.length; i += 1) {
      (function (img) {
        var wrapper = img.parentElement;
        function markLoaded() {
          if (wrapper) wrapper.classList.add('is-loaded');
        }
        img.addEventListener('load', markLoaded);
        img.addEventListener('error', function () {
          if (img.dataset.fallbackApplied === '1') {
            markLoaded();
            return;
          }
          img.dataset.fallbackApplied = '1';
          img.src = FALLBACK_MODAL_IMG;
          markLoaded();
        });
        if (img.complete && img.naturalWidth > 0) {
          markLoaded();
        }
      })(imgs[i]);
    }
  }

  function closeArtistModal() {
    var modalRoot = document.getElementById('modal-root');
    if (!modalRoot) return;

    var overlay = modalRoot.querySelector('.diva-modal-overlay');
    if (overlay) {
      overlay.classList.remove('is-open');
    }

    document.body.classList.remove('modal-open');

    if (activeModalKeyHandler) {
      document.removeEventListener('keydown', activeModalKeyHandler);
      activeModalKeyHandler = null;
    }

    setTimeout(function () {
      if (modalRoot) {
        modalRoot.innerHTML = '';
      }
      if (previousFocusedEl && typeof previousFocusedEl.focus === 'function') {
        previousFocusedEl.focus();
        previousFocusedEl = null;
      }
    }, 180);
  }

  function openArtistModal(artist) {
    if (!artist || typeof artist !== 'object') return;
    var modalRoot = document.getElementById('modal-root');
    if (!modalRoot) return;

    previousFocusedEl = document.activeElement;

    var categories =
      global.DivaEngine && typeof global.DivaEngine.getCategories === 'function'
        ? global.DivaEngine.getCategories()
        : Object.keys(artist.scores || {});

    var images = Array.isArray(artist.images) ? artist.images : [];
    var galleryImages = [
      images[2] || images[1] || images[0] || FALLBACK_MODAL_IMG,
      images[3] || images[1] || images[0] || FALLBACK_MODAL_IMG,
      images[4] || images[1] || images[0] || FALLBACK_MODAL_IMG
    ];

    var galleryHtml = galleryImages
      .map(function (src, idx) {
        return (
          '<div class="diva-modal-gallery-item stagger-item" style="--stagger-idx:' + idx + '">' +
            '<img src="' + escapeHtml(src) + '" alt="' + escapeHtml(artist.name) + ' editorial portrait ' + (idx + 3) + '" referrerpolicy="no-referrer" loading="lazy" data-skeleton-img="1" />' +
          '</div>'
        );
      })
      .join('');

    var topCategory = artist.achievement && artist.achievement.category;
    var scoresHtml = categories
      .map(function (cat, idx) {
        var scoreVal =
          artist.scores && typeof artist.scores[cat] === 'number'
            ? Math.max(0, Math.min(100, artist.scores[cat]))
            : 0;
        var isTop = topCategory === cat ? ' is-top' : '';
        return (
          '<div class="diva-score-cell interactive-glow-card stagger-item' + isTop + '" style="--stagger-idx:' + (idx + 2) + '">' +
            '<div class="diva-score-row">' +
              '<span class="diva-score-name" title="' + escapeHtml(cat) + '">' + escapeHtml(cat) + '</span>' +
              '<span class="diva-score-val tabular-nums">' + escapeHtml(scoreVal) + '</span>' +
            '</div>' +
            '<div class="diva-score-track" role="progressbar" aria-valuenow="' + escapeHtml(scoreVal) + '" aria-valuemin="0" aria-valuemax="100" aria-label="' + escapeHtml(cat) + ' score">' +
              '<div class="diva-score-fill" data-score-target="' + escapeHtml(scoreVal) + '"></div>' +
            '</div>' +
          '</div>'
        );
      })
      .join('');

    var avgDisplay = Number(artist.averageScore || 0).toFixed(2);
    var metaParts = [];
    if (artist.country) metaParts.push(escapeHtml(artist.country));
    if (artist.department) metaParts.push(escapeHtml(artist.department));
    if (artist.age != null) metaParts.push('Age ' + escapeHtml(artist.age));
    if (artist.rank) metaParts.push('Global Rank #' + String(artist.rank).padStart(2, '0'));

    var metaLine = metaParts.join(' <span aria-hidden="true">&middot;</span> ');
    var badgeMarkup = artist.badge
      ? ' <span aria-hidden="true">&middot;</span> <span class="diva-modal-badge">' + escapeHtml(artist.badge) + '</span>'
      : '';

    modalRoot.innerHTML =
      '<div class="diva-modal-overlay" role="dialog" aria-modal="true" aria-labelledby="diva-modal-artist-name">' +
        '<div class="diva-modal-dialog">' +
          '<div class="diva-modal-header">' +
            '<div class="diva-modal-title-group">' +
              '<h2 id="diva-modal-artist-name" class="diva-modal-name">' + escapeHtml(artist.name) + '</h2>' +
              '<p class="diva-modal-meta">' + metaLine + badgeMarkup + '</p>' +
            '</div>' +
            '<div class="diva-modal-header-right">' +
              '<div class="diva-modal-overall">' +
                '<span class="diva-modal-overall-score tabular-nums">' + escapeHtml(avgDisplay) + '</span>' +
                '<span class="diva-modal-overall-label">Out of 100</span>' +
              '</div>' +
              '<button type="button" class="diva-modal-close has-ripple" aria-label="Close artist details">&times;</button>' +
            '</div>' +
          '</div>' +
          '<div class="diva-modal-body">' +
            '<section>' +
              '<h3 class="diva-modal-section-heading">Editorial Gallery</h3>' +
              '<div class="diva-modal-gallery">' + galleryHtml + '</div>' +
            '</section>' +
            '<section>' +
              '<h3 class="diva-modal-section-heading">Evaluation Breakdown</h3>' +
              '<div class="diva-modal-scores-grid">' + scoresHtml + '</div>' +
            '</section>' +
          '</div>' +
        '</div>' +
      '</div>';

    attachImageHandlers(modalRoot);
    document.body.classList.add('modal-open');

    var overlay = modalRoot.querySelector('.diva-modal-overlay');
    var closeBtn = modalRoot.querySelector('.diva-modal-close');
    var fills = modalRoot.querySelectorAll('.diva-score-fill[data-score-target]');

    requestAnimationFrame(function () {
      if (overlay) overlay.classList.add('is-open');
      requestAnimationFrame(function () {
        for (var f = 0; f < fills.length; f += 1) {
          var targetPct = fills[f].getAttribute('data-score-target') || '0';
          fills[f].style.width = targetPct + '%';
        }
      });
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', closeArtistModal);
      closeBtn.focus();
    }

    if (overlay) {
      overlay.addEventListener('click', function (evt) {
        if (evt.target === overlay) {
          closeArtistModal();
        }
      });
    }

    if (activeModalKeyHandler) {
      document.removeEventListener('keydown', activeModalKeyHandler);
    }
    activeModalKeyHandler = function (evt) {
      if (evt.key === 'Escape') {
        closeArtistModal();
      }
    };
    document.addEventListener('keydown', activeModalKeyHandler);
  }

  global.DivaModal = {
    open: openArtistModal,
    close: closeArtistModal,
    attachImageHandlers: attachImageHandlers
  };
})(window);

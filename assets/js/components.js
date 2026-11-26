(function (global) {
  'use strict';

  var EXPLORATION_MODES = [
    {
      key: 'global',
      title: 'Global Leaderboard',
      subtitle: 'Top 200 highest-ranked artists worldwide',
      href: 'global.html'
    },
    {
      key: 'customize',
      title: 'Customize & Filter',
      subtitle: 'Combine country & department for Top 20 charts',
      href: 'customize.html'
    },
    {
      key: 'country',
      title: 'Browse by Country',
      subtitle: 'Explore national rosters sorted by archive depth',
      href: 'countries.html'
    },
    {
      key: 'department',
      title: 'Browse by Department',
      subtitle: 'Compare artists across K-Pop, Cinema, Music & Sports',
      href: 'departments.html'
    },
    {
      key: 'category',
      title: 'Browse by Category',
      subtitle: 'Unlimited rankings across all 10 evaluation criteria',
      href: 'categories.html'
    }
  ];

  var FALLBACK_THUMB_IMG =
    'data:image/svg+xml;charset=UTF-8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800">' +
        '<rect width="600" height="800" fill="#0c091a"/>' +
        '<circle cx="300" cy="320" r="80" fill="#2d1f54"/>' +
        '<path d="M160 610c0-88 62-148 140-148s140 60 140 148" fill="#2d1f54"/>' +
        '<text x="300" y="710" text-anchor="middle" fill="#988eb8" font-family="sans-serif" font-size="22" letter-spacing="4">DIVA INDEX</text>' +
      '</svg>'
    );

  var effectsWired = false;

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isLandingPage() {
    var pathname = (global.location && global.location.pathname) || '';
    var file = pathname.split('/').pop().toLowerCase();
    return file === '' || file === 'index.html';
  }

  function getCurrentFilename() {
    var pathname = (global.location && global.location.pathname) || '';
    var file = pathname.split('/').pop().toLowerCase();
    return file || 'index.html';
  }

  function attachImageLoadHandlers(rootEl) {
    if (global.DivaModal && typeof global.DivaModal.attachImageHandlers === 'function') {
      global.DivaModal.attachImageHandlers(rootEl);
      return;
    }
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
          img.src = FALLBACK_THUMB_IMG;
          markLoaded();
        });
        if (img.complete && img.naturalWidth > 0) {
          markLoaded();
        }
      })(imgs[i]);
    }
  }

  function openArtistModal(artist) {
    if (global.DivaModal && typeof global.DivaModal.open === 'function') {
      global.DivaModal.open(artist);
    }
  }

  function closeArtistModal() {
    if (global.DivaModal && typeof global.DivaModal.close === 'function') {
      global.DivaModal.close();
    }
  }

  /* =========================================================
     Interactive Micro-Interactions (Glow, Magnetic Lift, Ripples)
     ========================================================= */
  function wireInteractiveEffects() {
    if (effectsWired) return;
    effectsWired = true;

    var prefersReduced =
      global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!prefersReduced) {
      document.addEventListener('pointermove', function (evt) {
        var glowCard = evt.target && evt.target.closest ? evt.target.closest('.interactive-glow-card') : null;
        if (glowCard) {
          var rect = glowCard.getBoundingClientRect();
          glowCard.style.setProperty('--mx', evt.clientX - rect.left + 'px');
          glowCard.style.setProperty('--my', evt.clientY - rect.top + 'px');
        }

        var magEl = evt.target && evt.target.closest ? evt.target.closest('.magnetic-el') : null;
        if (magEl) {
          var mRect = magEl.getBoundingClientRect();
          var dx = ((evt.clientX - mRect.left) / mRect.width - 0.5) * 6;
          var dy = ((evt.clientY - mRect.top) / mRect.height - 0.5) * 6;
          magEl.style.setProperty('--mag-x', dx.toFixed(2) + 'px');
          magEl.style.setProperty('--mag-y', dy.toFixed(2) + 'px');
        }
      });

      document.addEventListener('pointerout', function (evt) {
        var magEl = evt.target && evt.target.closest ? evt.target.closest('.magnetic-el') : null;
        if (magEl && (!evt.relatedTarget || !magEl.contains(evt.relatedTarget))) {
          magEl.style.setProperty('--mag-x', '0px');
          magEl.style.setProperty('--mag-y', '0px');
        }
      });
    }

    document.addEventListener('pointerdown', function (evt) {
      if (prefersReduced) return;
      var target = evt.target && evt.target.closest ? evt.target.closest('.has-ripple') : null;
      if (!target || target.disabled) return;

      var rect = target.getBoundingClientRect();
      var size = Math.max(rect.width, rect.height) * 2;
      var ripple = document.createElement('span');
      ripple.className = 'diva-ripple';
      ripple.style.width = size + 'px';
      ripple.style.height = size + 'px';
      ripple.style.left = evt.clientX - rect.left + 'px';
      ripple.style.top = evt.clientY - rect.top + 'px';

      target.appendChild(ripple);
      ripple.addEventListener('animationend', function () {
        if (ripple.parentNode) ripple.parentNode.removeChild(ripple);
      });
    });
  }

  /* =========================================================
     Shared Navbar, Global Search & Scrollable Slide-Over Drawer
     ========================================================= */
  function renderNavbar() {
    var header = document.getElementById('navbar');
    if (!header) return;

    header.className = 'site-header';
    header.innerHTML =
      '<div class="container navbar-inner">' +
        '<a href="index.html" class="brand-wordmark">DIVA INDEX</a>' +
        '<div class="navbar-actions">' +
          '<div class="nav-search-wrap" id="nav-search-wrap">' +
            '<div class="nav-search-field">' +
              '<svg class="nav-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
                '<circle cx="11" cy="11" r="8"></circle>' +
                '<path d="m21 21-4.3-4.3"></path>' +
              '</svg>' +
              '<input id="global-search-input" class="nav-search-input" type="search" autocomplete="off" spellcheck="false" placeholder="Search artists, countries, departments..." aria-label="Search artists, countries, departments" />' +
              '<button id="global-search-clear" type="button" class="nav-search-clear" aria-label="Clear search" hidden>&times;</button>' +
            '</div>' +
            '<div id="global-search-dropdown" class="search-dropdown" role="listbox" hidden></div>' +
          '</div>' +
          '<button id="nav-menu-toggler" type="button" class="menu-toggler has-ripple magnetic-el" aria-label="Open exploration menu" aria-expanded="false" aria-controls="diva-nav-drawer">' +
            '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
              '<line x1="4" y1="7" x2="20" y2="7"></line>' +
              '<line x1="4" y1="12" x2="20" y2="12"></line>' +
              '<line x1="4" y1="17" x2="20" y2="17"></line>' +
            '</svg>' +
            '<span class="menu-toggler-label">Menu</span>' +
          '</button>' +
        '</div>' +
      '</div>';

    mountDrawer();
    wireNavbarSearch();
  }

  function mountDrawer() {
    var existingBackdrop = document.getElementById('diva-drawer-backdrop');
    var existingDrawer = document.getElementById('diva-nav-drawer');
    if (existingBackdrop) existingBackdrop.remove();
    if (existingDrawer) existingDrawer.remove();

    var currentFile = getCurrentFilename();

    var linksHtml = EXPLORATION_MODES.map(function (mode) {
      var isActive = currentFile === mode.href.toLowerCase() ? ' is-active' : '';
      return (
        '<a href="' + escapeHtml(mode.href) + '" class="drawer-link interactive-glow-card has-ripple' + isActive + '">' +
          '<span class="drawer-link-main">' +
            '<span class="drawer-link-title">' + escapeHtml(mode.title) + '</span>' +
            '<span class="drawer-link-sub">' + escapeHtml(mode.subtitle) + '</span>' +
          '</span>' +
          '<span class="drawer-link-arrow" aria-hidden="true">&rarr;</span>' +
        '</a>'
      );
    }).join('');

    var backdrop = document.createElement('div');
    backdrop.id = 'diva-drawer-backdrop';
    backdrop.className = 'drawer-backdrop';

    var drawer = document.createElement('aside');
    drawer.id = 'diva-nav-drawer';
    drawer.className = 'nav-drawer';
    drawer.setAttribute('aria-label', 'Archive exploration navigation');
    drawer.innerHTML =
      '<div>' +
        '<div class="drawer-header">' +
          '<h2 class="drawer-title">Explore Archive</h2>' +
          '<button type="button" class="drawer-close has-ripple" id="diva-drawer-close" aria-label="Close exploration menu">&times;</button>' +
        '</div>' +
        '<nav class="drawer-nav">' + linksHtml + '</nav>' +
      '</div>' +
      '<p class="drawer-footer-note">Verified global female artist directory covering active talents aged 15&ndash;50.</p>';

    document.body.appendChild(backdrop);
    document.body.appendChild(drawer);

    var toggler = document.getElementById('nav-menu-toggler');
    var closeBtn = document.getElementById('diva-drawer-close');

    function openDrawer() {
      backdrop.classList.add('is-open');
      drawer.classList.add('is-open');
      document.body.classList.add('drawer-open');
      if (toggler) toggler.setAttribute('aria-expanded', 'true');
    }

    function closeDrawer() {
      backdrop.classList.remove('is-open');
      drawer.classList.remove('is-open');
      document.body.classList.remove('drawer-open');
      if (toggler) toggler.setAttribute('aria-expanded', 'false');
    }

    if (toggler) toggler.addEventListener('click', openDrawer);
    if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
    backdrop.addEventListener('click', closeDrawer);

    document.addEventListener('keydown', function (evt) {
      if (evt.key === 'Escape' && drawer.classList.contains('is-open')) {
        closeDrawer();
      }
    });
  }

  function wireNavbarSearch() {
    var wrap = document.getElementById('nav-search-wrap');
    var input = document.getElementById('global-search-input');
    var clearBtn = document.getElementById('global-search-clear');
    var dropdown = document.getElementById('global-search-dropdown');
    if (!wrap || !input || !dropdown || !clearBtn) return;

    var currentArtists = [];

    function hideDropdown() {
      dropdown.hidden = true;
    }

    function renderResults(queryText) {
      var trimmed = queryText.trim();
      clearBtn.hidden = !trimmed;

      if (!trimmed) {
        dropdown.innerHTML = '';
        hideDropdown();
        return;
      }

      if (!global.DivaEngine || !global.DivaEngine.isReady()) {
        if (global.DivaEngine && typeof global.DivaEngine.init === 'function') {
          global.DivaEngine.init().then(function () {
            if (input.value.trim()) {
              renderResults(input.value);
            }
          });
        }
        return;
      }

      if (!global.DivaSearch || typeof global.DivaSearch.query !== 'function') {
        return;
      }

      var result = global.DivaSearch.query(trimmed, { limit: 6 });
      currentArtists = result.artists || [];
      var countries = result.countries || [];
      var departments = result.departments || [];

      if (!currentArtists.length && !countries.length && !departments.length) {
        dropdown.innerHTML = '<div class="search-empty">No matching artists, countries, or departments found.</div>';
        dropdown.hidden = false;
        return;
      }

      var html = '';

      if (currentArtists.length) {
        html += '<div class="search-group"><div class="search-group-label">Artists</div>';
        html += currentArtists
          .map(function (artist, index) {
            var thumb = (artist.images && artist.images[0]) || FALLBACK_THUMB_IMG;
            return (
              '<button type="button" class="search-result-item has-ripple" data-search-artist-idx="' + index + '">' +
                '<span class="search-artist-left">' +
                  '<span class="search-artist-thumb">' +
                    '<img src="' + escapeHtml(thumb) + '" alt="' + escapeHtml(artist.name) + '" referrerpolicy="no-referrer" />' +
                  '</span>' +
                  '<span class="search-artist-copy">' +
                    '<span class="search-item-title">' + escapeHtml(artist.name) + '</span>' +
                    '<span class="search-item-meta">' + escapeHtml(artist.country) + ' &middot; ' + escapeHtml(artist.department) + '</span>' +
                  '</span>' +
                '</span>' +
                '<span class="search-item-score tabular-nums">' + Number(artist.averageScore || 0).toFixed(2) + '</span>' +
              '</button>'
            );
          })
          .join('');
        html += '</div>';
      }

      if (countries.length) {
        html += '<div class="search-group"><div class="search-group-label">Countries</div>';
        html += countries
          .map(function (item) {
            return (
              '<a class="search-result-item has-ripple" href="leaderboard.html?mode=country&country=' + encodeURIComponent(item.country) + '">' +
                '<span class="search-item-title">' + escapeHtml(item.country) + '</span>' +
                '<span class="search-item-meta tabular-nums">' + escapeHtml(item.count) + ' artists</span>' +
              '</a>'
            );
          })
          .join('');
        html += '</div>';
      }

      if (departments.length) {
        html += '<div class="search-group"><div class="search-group-label">Departments</div>';
        html += departments
          .map(function (item) {
            return (
              '<a class="search-result-item has-ripple" href="leaderboard.html?mode=department&department=' + encodeURIComponent(item.department) + '">' +
                '<span class="search-item-title">' + escapeHtml(item.department) + '</span>' +
                '<span class="search-item-meta tabular-nums">' + escapeHtml(item.count) + ' artists</span>' +
              '</a>'
            );
          })
          .join('');
        html += '</div>';
      }

      dropdown.innerHTML = html;
      dropdown.hidden = false;
    }

    input.addEventListener('input', function () {
      renderResults(input.value);
    });

    input.addEventListener('focus', function () {
      if (input.value.trim()) {
        renderResults(input.value);
      }
    });

    clearBtn.addEventListener('click', function () {
      input.value = '';
      clearBtn.hidden = true;
      dropdown.innerHTML = '';
      hideDropdown();
      input.focus();
    });

    dropdown.addEventListener('click', function (evt) {
      var artistBtn = evt.target.closest('[data-search-artist-idx]');
      if (artistBtn) {
        var idx = parseInt(artistBtn.getAttribute('data-search-artist-idx'), 10);
        var chosen = currentArtists[idx];
        if (chosen) {
          hideDropdown();
          openArtistModal(chosen);
        }
      }
    });

    document.addEventListener('click', function (evt) {
      if (!wrap.contains(evt.target)) {
        hideDropdown();
      }
    });

    document.addEventListener('keydown', function (evt) {
      if (evt.key === 'Escape' && !dropdown.hidden) {
        hideDropdown();
      }
    });
  }

  /* =========================================================
     Dual Footer Injector
     ========================================================= */
  function renderFooter() {
    var footer = document.getElementById('footer');
    if (!footer) return;

    var landing = isLandingPage();
    footer.className = landing ? 'site-footer' : 'site-footer site-footer--minimal';

    if (landing) {
      var quickPillsHtml = EXPLORATION_MODES.map(function (mode) {
        return (
          '<a href="' + escapeHtml(mode.href) + '" class="footer-pill-link has-ripple">' +
            escapeHtml(mode.title) +
          '</a>'
        );
      }).join('');

      footer.innerHTML =
        '<div class="container footer-inner">' +
          '<div class="footer-brand">DIVA INDEX</div>' +
          '<p class="footer-tagline">Curated global encyclopedia &amp; quantitative leaderboard celebrating standout female artists across music, screen, and sport.</p>' +
          '<div class="footer-credits">' +
            '<div class="credit-collab">&lt;&gt; Lead Architecture, UI &amp; UX Collaboration &middot; <strong>RAYAAN TASNIM</strong></div>' +
            '<div class="credit-thanks-box">' +
              'Special Thanks to IDAI Universe' +
              '<span class="credit-thanks-sep" aria-hidden="true">/</span>' +
              'Powered by Olympiad Edge' +
            '</div>' +
          '</div>' +
          '<nav class="footer-pills" aria-label="Footer quick navigation">' + quickPillsHtml + '</nav>' +
          '<p class="footer-copyright">&copy; 2026 DIVA INDEX. All rights reserved.</p>' +
        '</div>';
    } else {
      footer.innerHTML =
        '<div class="container footer-inner">' +
          '<div class="footer-brand">DIVA INDEX</div>' +
          '<p class="footer-tagline">Curated global encyclopedia &amp; quantitative leaderboard for female artists worldwide.</p>' +
          '<p class="footer-copyright">&copy; 2026 DIVA INDEX. All rights reserved.</p>' +
        '</div>';
    }
  }

  /* =========================================================
     Floating Bottom-Left Scroll-to-Top Button
     ========================================================= */
  function mountScrollTopButton() {
    if (document.getElementById('diva-scroll-top')) return;

    var btn = document.createElement('button');
    btn.id = 'diva-scroll-top';
    btn.type = 'button';
    btn.className = 'scroll-top-btn has-ripple';
    btn.setAttribute('aria-label', 'Scroll to top');
    btn.innerHTML = '&uarr;';

    document.body.appendChild(btn);

    function toggleVisibility() {
      if (global.scrollY > 240) {
        btn.classList.add('is-visible');
      } else {
        btn.classList.remove('is-visible');
      }
    }

    global.addEventListener('scroll', toggleVisibility, { passive: true });
    toggleVisibility();

    btn.addEventListener('click', function () {
      global.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  function initSharedComponents() {
    wireInteractiveEffects();
    renderNavbar();
    renderFooter();
    mountScrollTopButton();

    if (global.DivaEngine && typeof global.DivaEngine.init === 'function') {
      global.DivaEngine.init().catch(function (err) {
        console.warn('[DivaUI] Engine pre-initialization warning:', err);
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSharedComponents);
  } else {
    initSharedComponents();
  }

  global.DivaUI = {
    EXPLORATION_MODES: EXPLORATION_MODES.slice(),
    openArtistModal: openArtistModal,
    closeArtistModal: closeArtistModal,
    attachImageLoadHandlers: attachImageLoadHandlers,
    escapeHtml: escapeHtml
  };
})(window);

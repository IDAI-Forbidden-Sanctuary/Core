(function (global) {
  'use strict';

  function escapeHtml(value) {
    if (global.DivaUI && typeof global.DivaUI.escapeHtml === 'function') {
      return global.DivaUI.escapeHtml(value);
    }
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getExplorationModes() {
    if (global.DivaUI && Array.isArray(global.DivaUI.EXPLORATION_MODES)) {
      return global.DivaUI.EXPLORATION_MODES;
    }
    return [
      { key: 'global', title: 'Global Leaderboard', subtitle: 'Top 200 highest-ranked artists worldwide', href: 'global.html' },
      { key: 'customize', title: 'Customize & Filter', subtitle: 'Combine country & department for Top 20 charts', href: 'customize.html' },
      { key: 'country', title: 'Browse by Country', subtitle: 'Explore national rosters sorted by archive depth', href: 'countries.html' },
      { key: 'department', title: 'Browse by Department', subtitle: 'Compare artists across K-Pop, Cinema, Music & Sports', href: 'departments.html' },
      { key: 'category', title: 'Browse by Category', subtitle: 'Unlimited rankings across all 10 evaluation criteria', href: 'categories.html' }
    ];
  }

  function animateCounter(el, targetValue, durationMs) {
    var target = Math.max(0, Math.round(Number(targetValue) || 0));
    var prefersReduced =
      global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || target === 0) {
      el.textContent = String(target);
      return;
    }

    var startTime = null;
    var duration = durationMs || 900;

    function step(timestamp) {
      if (!startTime) startTime = timestamp;
      var elapsed = timestamp - startTime;
      var progress = Math.min(1, elapsed / duration);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = String(Math.round(eased * target));
      if (progress < 1) {
        global.requestAnimationFrame(step);
      } else {
        el.textContent = String(target);
      }
    }

    el.textContent = '0';
    global.requestAnimationFrame(step);
  }

  function setupStatObservers(container) {
    var statEls = container.querySelectorAll('[data-count-target]');
    if (!statEls.length) return;

    if (!('IntersectionObserver' in global)) {
      for (var i = 0; i < statEls.length; i += 1) {
        animateCounter(statEls[i], statEls[i].getAttribute('data-count-target'), 900);
      }
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        for (var e = 0; e < entries.length; e += 1) {
          var entry = entries[e];
          if (entry.isIntersecting) {
            var targetEl = entry.target;
            if (targetEl.dataset.animated !== '1') {
              targetEl.dataset.animated = '1';
              animateCounter(targetEl, targetEl.getAttribute('data-count-target'), 950);
            }
            observer.unobserve(targetEl);
          }
        }
      },
      { threshold: 0.25 }
    );

    for (var j = 0; j < statEls.length; j += 1) {
      observer.observe(statEls[j]);
    }
  }

  var FEATURED_ICONS = {
    global:
      '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">' +
        '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path>' +
        '<path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path>' +
        '<path d="M4 22h16"></path>' +
        '<path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"></path>' +
        '<path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"></path>' +
        '<path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"></path>' +
      '</svg>',
    country:
      '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">' +
        '<circle cx="12" cy="12" r="10"></circle>' +
        '<path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"></path>' +
        '<path d="M2 12h20"></path>' +
      '</svg>',
    department:
      '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">' +
        '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>' +
      '</svg>'
  };

  function renderHome(stats) {
    var app = document.getElementById('app');
    if (!app) return;

    var modes = getExplorationModes();
    var modesGridHtml = modes
      .map(function (mode, index) {
        var num = '0' + (index + 1);
        return (
          '<a href="' + escapeHtml(mode.href) + '" class="mode-btn-card interactive-glow-card has-ripple stagger-item" style="--stagger-idx:' + index + '">' +
            '<div>' +
              '<div class="mode-btn-index tabular-nums">' + num + '</div>' +
              '<div class="mode-btn-title">' + escapeHtml(mode.title) + '</div>' +
            '</div>' +
            '<div class="mode-btn-sub">' + escapeHtml(mode.subtitle) + '</div>' +
          '</a>'
        );
      })
      .join('');

    var featuredCards = [
      {
        themeClass: 'featured-artwork--global',
        icon: FEATURED_ICONS.global,
        previewTag: 'Top 200',
        index: 'Mode 01',
        meta: stats.artists + ' ranked entries',
        title: 'Global Leaderboard',
        desc: 'The definitive worldwide ranking ordered by 10-category arithmetic mean, Global Popularity tie-breakers, and dynamic category highlights.',
        href: 'global.html',
        cta: 'View Global Chart'
      },
      {
        themeClass: 'featured-artwork--country',
        icon: FEATURED_ICONS.country,
        previewTag: stats.countries + ' Nations',
        index: 'Mode 02',
        meta: 'National rosters',
        title: 'Browse by Country',
        desc: 'Explore curated national directories ordered by roster depth, comparing regional icons across every creative discipline.',
        href: 'countries.html',
        cta: 'Explore Countries'
      },
      {
        themeClass: 'featured-artwork--department',
        icon: FEATURED_ICONS.department,
        previewTag: stats.departments + ' Disciplines',
        index: 'Mode 03',
        meta: 'Cross-craft index',
        title: 'Browse by Department',
        desc: 'Filter the archive by stage, screen, music, or athletics to uncover standout leaders within each craft.',
        href: 'departments.html',
        cta: 'Explore Departments'
      }
    ];

    var featuredHtml = featuredCards
      .map(function (card, index) {
        return (
          '<a href="' + escapeHtml(card.href) + '" class="featured-card interactive-glow-card has-ripple stagger-item" style="--stagger-idx:' + index + '">' +
            '<div class="featured-artwork-banner ' + card.themeClass + '">' +
              '<span class="featured-banner-icon">' + card.icon + '</span>' +
              '<span class="featured-preview-tag tabular-nums">' + escapeHtml(card.previewTag) + '</span>' +
            '</div>' +
            '<div class="featured-card-body">' +
              '<div class="featured-meta tabular-nums">' + escapeHtml(card.index) + ' &middot; ' + escapeHtml(card.meta) + '</div>' +
              '<h3 class="featured-title">' + escapeHtml(card.title) + '</h3>' +
              '<p class="featured-desc">' + escapeHtml(card.desc) + '</p>' +
            '</div>' +
            '<div class="featured-footer">' +
              '<span>' + escapeHtml(card.cta) + '</span>' +
              '<span class="featured-footer-arrow" aria-hidden="true">&rarr;</span>' +
            '</div>' +
          '</a>'
        );
      })
      .join('');

    app.innerHTML =
      '<section class="hero-section">' +
        '<div class="container">' +
          '<div class="hero-inner">' +
            '<div class="hero-editorial-pill stagger-item" style="--stagger-idx:0">' +
              '<span class="hero-pill-ornament" aria-hidden="true">&#9670;</span>' +
              '<span>International Archival Directory &middot; Ages 15&ndash;50</span>' +
            '</div>' +
            '<h1 class="hero-headline stagger-item" style="--stagger-idx:1">Curated Grace, Measured Across <em>Ten Dimensions</em>.</h1>' +
            '<p class="hero-description stagger-item" style="--stagger-idx:2">DIVA INDEX is a structured international encyclopedia profiling leading female artists across music, cinema, and sport&mdash;evaluated by craft, presence, cultural reach, and timeless poise.</p>' +
            '<div class="hero-cta-row stagger-item" style="--stagger-idx:3">' +
              '<button id="explore-deeper-btn" type="button" class="cta-primary has-ripple magnetic-el" aria-expanded="false" aria-controls="exploration-modes-dock">' +
                '<span>Explore Deeper</span>' +
                '<span aria-hidden="true">&darr;</span>' +
              '</button>' +
              '<span class="cta-secondary-note">Instant access to all 5 exploration modes</span>' +
            '</div>' +
          '</div>' +
          '<div id="exploration-modes-dock" class="modes-dock" hidden>' +
            '<p class="modes-dock-label">Select an exploration mode</p>' +
            '<div class="modes-button-grid">' + modesGridHtml + '</div>' +
          '</div>' +
        '</div>' +
      '</section>' +

      '<section class="editorial-section" aria-labelledby="archive-stats-heading">' +
        '<div class="container">' +
          '<div class="section-header">' +
            '<h2 id="archive-stats-heading" class="section-title"><span class="section-title-num tabular-nums">01.</span>Archive Overview</h2>' +
            '<p class="section-subtitle">Verified active index for female artists aged 15 to 50</p>' +
          '</div>' +
          '<div class="stats-grid">' +
            '<div class="stat-card interactive-glow-card stagger-item" style="--stagger-idx:0">' +
              '<div class="stat-value tabular-nums" data-count-target="' + escapeHtml(stats.countries) + '">0</div>' +
              '<div class="stat-label">Countries Indexed</div>' +
              '<div class="stat-note">Active national directories loaded dynamically</div>' +
            '</div>' +
            '<div class="stat-card interactive-glow-card stagger-item" style="--stagger-idx:1">' +
              '<div class="stat-value tabular-nums" data-count-target="' + escapeHtml(stats.artists) + '">0</div>' +
              '<div class="stat-label">Verified Artists</div>' +
              '<div class="stat-note">Automatically age-validated between 15 and 50</div>' +
            '</div>' +
            '<div class="stat-card interactive-glow-card stagger-item" style="--stagger-idx:2">' +
              '<div class="stat-value tabular-nums" data-count-target="' + escapeHtml(stats.departments) + '">0</div>' +
              '<div class="stat-label">Creative Departments</div>' +
              '<div class="stat-note">Normalized across stage, screen, music &amp; sport</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>' +

      '<section class="editorial-section" aria-labelledby="featured-selection-heading">' +
        '<div class="container">' +
          '<div class="section-header">' +
            '<h2 id="featured-selection-heading" class="section-title"><span class="section-title-num tabular-nums">02.</span>Featured Archive Selection</h2>' +
            '<p class="section-subtitle">Primary pathways into the global index</p>' +
          '</div>' +
          '<div class="featured-grid">' + featuredHtml + '</div>' +
        '</div>' +
      '</section>';

    var exploreBtn = document.getElementById('explore-deeper-btn');
    var modesDock = document.getElementById('exploration-modes-dock');
    if (exploreBtn && modesDock) {
      exploreBtn.addEventListener('click', function () {
        modesDock.hidden = false;
        exploreBtn.setAttribute('aria-expanded', 'true');
        modesDock.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }

    setupStatObservers(app);
  }

  function initHomePage() {
    if (!global.DivaEngine || typeof global.DivaEngine.init !== 'function') {
      renderHome({ countries: 0, artists: 0, departments: 0 });
      return;
    }

    global.DivaEngine.init()
      .then(function (allArtists) {
        var countries = global.DivaEngine.getCountryCounts();
        var departments = global.DivaEngine.getDepartmentCounts();

        renderHome({
          countries: countries.length,
          artists: allArtists.length,
          departments: departments.length
        });
      })
      .catch(function (err) {
        console.warn('[DivaHome] Failed to initialize archive stats:', err);
        renderHome({ countries: 0, artists: 0, departments: 0 });
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHomePage);
  } else {
    initHomePage();
  }
})(window);

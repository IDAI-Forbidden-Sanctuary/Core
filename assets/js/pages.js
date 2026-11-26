(function (global) {
  'use strict';

  var PAGE_SIZE = 20;
  var GLOBAL_MAX_ITEMS = 200;

  var FALLBACK_THUMB =
    'data:image/svg+xml;charset=UTF-8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800">' +
        '<rect width="600" height="800" fill="#0c091a"/>' +
        '<circle cx="300" cy="320" r="80" fill="#2d1f54"/>' +
        '<path d="M160 610c0-88 62-148 140-148s140 60 140 148" fill="#2d1f54"/>' +
        '<text x="300" y="710" text-anchor="middle" fill="#988eb8" font-family="sans-serif" font-size="22" letter-spacing="4">DIVA INDEX</text>' +
      '</svg>'
    );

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

  function openArtistDetails(artist) {
    if (global.DivaModal && typeof global.DivaModal.open === 'function') {
      global.DivaModal.open(artist);
      return;
    }
    if (global.DivaUI && typeof global.DivaUI.openArtistModal === 'function') {
      global.DivaUI.openArtistModal(artist);
    }
  }

  function getPageType() {
    var attr = document.body && document.body.getAttribute('data-page');
    if (attr) return attr.toLowerCase();
    var file = ((global.location && global.location.pathname) || '').split('/').pop().toLowerCase();
    return file.replace('.html', '') || 'global';
  }

  function getQueryParam(key) {
    var params = new URLSearchParams(global.location.search || '');
    return (params.get(key) || '').trim();
  }

  function updateQueryParam(key, value) {
    var url = new URL(global.location.href);
    if (value) {
      url.searchParams.set(key, value);
    } else {
      url.searchParams.delete(key);
    }
    global.history.pushState({}, '', url.toString());
  }

  function formatRankTwoDigits(num) {
    return String(num).padStart(2, '0');
  }

  function renderBreadcrumbs(crumbs) {
    var html = crumbs
      .map(function (crumb, idx) {
        var isLast = idx === crumbs.length - 1;
        if (isLast || !crumb.href) {
          return '<span class="breadcrumb-current">' + escapeHtml(crumb.label) + '</span>';
        }
        return '<a class="breadcrumb-link" href="' + escapeHtml(crumb.href) + '">' + escapeHtml(crumb.label) + '</a>';
      })
      .join('<span class="breadcrumb-sep" aria-hidden="true">/</span>');

    return '<nav class="breadcrumb-bar" aria-label="Breadcrumb">' + html + '</nav>';
  }

  function renderSortOptions(selectedSort) {
    var categories = global.DivaEngine.getCategories();
    var optionsHtml = '<option value="">Overall Average Score</option>';
    optionsHtml += categories
      .map(function (cat) {
        var sel = selectedSort === cat ? ' selected' : '';
        return '<option value="' + escapeHtml(cat) + '"' + sel + '>' + escapeHtml(cat) + '</option>';
      })
      .join('');
    return optionsHtml;
  }

  /* =========================================================
     A. Selection List Views (Stacked Horizontal Rows)
     ========================================================= */
  function renderCountriesSelection() {
    var app = document.getElementById('app');
    var countries = global.DivaEngine.getCountryCounts();

    var rowsHtml = countries
      .map(function (item, idx) {
        var href = 'leaderboard.html?mode=country&country=' + encodeURIComponent(item.country);
        var countLabel = item.count === 1 ? '1 artist' : item.count + ' artists';
        return (
          '<a href="' + escapeHtml(href) + '" class="selection-row-card interactive-glow-card has-ripple stagger-item" style="--stagger-idx:' + Math.min(idx, 12) + '">' +
            '<div class="selection-row-left">' +
              '<span class="selection-row-index tabular-nums">' + formatRankTwoDigits(idx + 1) + '</span>' +
              '<div class="selection-row-copy">' +
                '<h2 class="selection-row-title">' + escapeHtml(item.country) + '</h2>' +
                '<p class="selection-row-sub">National roster ranked across all creative departments</p>' +
              '</div>' +
            '</div>' +
            '<div class="selection-row-right">' +
              '<span class="selection-count-badge tabular-nums">' + escapeHtml(countLabel) + '</span>' +
              '<span class="selection-row-arrow" aria-hidden="true">&rarr;</span>' +
            '</div>' +
          '</a>'
        );
      })
      .join('');

    app.innerHTML =
      '<div class="container page-shell">' +
        renderBreadcrumbs([
          { label: 'Home', href: 'index.html' },
          { label: 'Browse by Country' }
        ]) +
        '<div class="page-header">' +
          '<div>' +
            '<h1 class="page-title">Browse by Country</h1>' +
            '<p class="page-subtitle">Nations ordered descending by verified artist count. Select a country to open its full leaderboard.</p>' +
          '</div>' +
        '</div>' +
        '<div class="selection-stack">' + rowsHtml + '</div>' +
      '</div>';
  }

  function renderDepartmentsSelection() {
    var app = document.getElementById('app');
    var departments = global.DivaEngine.getDepartmentCounts();

    var rowsHtml = departments
      .map(function (item, idx) {
        var href = 'leaderboard.html?mode=department&department=' + encodeURIComponent(item.department);
        var countLabel = item.count === 1 ? '1 artist' : item.count + ' artists';
        return (
          '<a href="' + escapeHtml(href) + '" class="selection-row-card interactive-glow-card has-ripple stagger-item" style="--stagger-idx:' + Math.min(idx, 12) + '">' +
            '<div class="selection-row-left">' +
              '<span class="selection-row-index tabular-nums">' + formatRankTwoDigits(idx + 1) + '</span>' +
              '<div class="selection-row-copy">' +
                '<h2 class="selection-row-title">' + escapeHtml(item.department) + '</h2>' +
                '<p class="selection-row-sub">Global leaders active within this creative discipline</p>' +
              '</div>' +
            '</div>' +
            '<div class="selection-row-right">' +
              '<span class="selection-count-badge tabular-nums">' + escapeHtml(countLabel) + '</span>' +
              '<span class="selection-row-arrow" aria-hidden="true">&rarr;</span>' +
            '</div>' +
          '</a>'
        );
      })
      .join('');

    app.innerHTML =
      '<div class="container page-shell">' +
        renderBreadcrumbs([
          { label: 'Home', href: 'index.html' },
          { label: 'Browse by Department' }
        ]) +
        '<div class="page-header">' +
          '<div>' +
            '<h1 class="page-title">Browse by Department</h1>' +
            '<p class="page-subtitle">Creative departments ordered descending by active artist count. Select a department to view its leaderboard.</p>' +
          '</div>' +
        '</div>' +
        '<div class="selection-stack">' + rowsHtml + '</div>' +
      '</div>';
  }

  function renderCategoriesSelection() {
    var app = document.getElementById('app');
    var categories = global.DivaEngine.getCategories();
    var totalArtists = global.DivaEngine.getAllArtists().length;

    var rowsHtml = categories
      .map(function (cat, idx) {
        var href = 'leaderboard.html?mode=category&category=' + encodeURIComponent(cat);
        return (
          '<a href="' + escapeHtml(href) + '" class="selection-row-card interactive-glow-card has-ripple stagger-item" style="--stagger-idx:' + Math.min(idx, 12) + '">' +
            '<div class="selection-row-left">' +
              '<span class="selection-row-index tabular-nums">' + formatRankTwoDigits(idx + 1) + '</span>' +
              '<div class="selection-row-copy">' +
                '<h2 class="selection-row-title">' + escapeHtml(cat) + '</h2>' +
                '<p class="selection-row-sub">Unlimited archive ranking sorted strictly by ' + escapeHtml(cat) + '</p>' +
              '</div>' +
            '</div>' +
            '<div class="selection-row-right">' +
              '<span class="selection-count-badge tabular-nums">' + escapeHtml(totalArtists) + ' ranked</span>' +
              '<span class="selection-row-arrow" aria-hidden="true">&rarr;</span>' +
            '</div>' +
          '</a>'
        );
      })
      .join('');

    app.innerHTML =
      '<div class="container page-shell">' +
        renderBreadcrumbs([
          { label: 'Home', href: 'index.html' },
          { label: 'Browse by Category' }
        ]) +
        '<div class="page-header">' +
          '<div>' +
            '<h1 class="page-title">Browse by Category</h1>' +
            '<p class="page-subtitle">Select any of the 10 evaluation criteria to rank every verified artist in the archive.</p>' +
          '</div>' +
        '</div>' +
        '<div class="selection-stack">' + rowsHtml + '</div>' +
      '</div>';
  }

  function renderCustomizeFlow() {
    var app = document.getElementById('app');
    var selectedCountry = getQueryParam('country');

    function draw() {
      var countries = global.DivaEngine.getCountryCounts();

      if (!selectedCountry) {
        var countryRows = countries
          .map(function (item, idx) {
            var countLabel = item.count === 1 ? '1 artist' : item.count + ' artists';
            return (
              '<button type="button" class="selection-row-card interactive-glow-card has-ripple stagger-item" style="--stagger-idx:' + Math.min(idx, 12) + '" data-custom-country="' + escapeHtml(item.country) + '">' +
                '<div class="selection-row-left">' +
                  '<span class="selection-row-index tabular-nums">' + formatRankTwoDigits(idx + 1) + '</span>' +
                  '<div class="selection-row-copy">' +
                    '<h2 class="selection-row-title">' + escapeHtml(item.country) + '</h2>' +
                    '<p class="selection-row-sub">Select this nation to filter its active departments</p>' +
                  '</div>' +
                '</div>' +
                '<div class="selection-row-right">' +
                  '<span class="selection-count-badge tabular-nums">' + escapeHtml(countLabel) + '</span>' +
                  '<span class="selection-row-arrow" aria-hidden="true">&rarr;</span>' +
                '</div>' +
              '</button>'
            );
          })
          .join('');

        app.innerHTML =
          '<div class="container page-shell">' +
            renderBreadcrumbs([
              { label: 'Home', href: 'index.html' },
              { label: 'Customize & Filter' }
            ]) +
            '<div class="page-header">' +
              '<div>' +
                '<h1 class="page-title">Customize &amp; Filter</h1>' +
                '<p class="page-subtitle">Build a focused Top 20 leaderboard by pairing a country with one of its active departments.</p>' +
              '</div>' +
            '</div>' +
            '<div class="selection-step-indicator">Step 1 of 2 &middot; Choose a Country</div>' +
            '<div class="selection-stack">' + countryRows + '</div>' +
          '</div>';

        var btns = app.querySelectorAll('[data-custom-country]');
        for (var i = 0; i < btns.length; i += 1) {
          (function (btn) {
            btn.addEventListener('click', function () {
              selectedCountry = btn.getAttribute('data-custom-country');
              updateQueryParam('country', selectedCountry);
              draw();
              global.scrollTo({ top: 0, behavior: 'smooth' });
            });
          })(btns[i]);
        }
        return;
      }

      var countryArtists = global.DivaEngine.getFilteredLeaderboard({
        mode: 'country',
        country: selectedCountry
      });

      var deptCountMap = Object.create(null);
      for (var j = 0; j < countryArtists.length; j += 1) {
        var deptName = countryArtists[j].department;
        deptCountMap[deptName] = (deptCountMap[deptName] || 0) + 1;
      }

      var availableDepts = Object.keys(deptCountMap)
        .map(function (dept) {
          return { department: dept, count: deptCountMap[dept] };
        })
        .sort(function (a, b) {
          if (b.count !== a.count) return b.count - a.count;
          return a.department.localeCompare(b.department, 'en', { sensitivity: 'base' });
        });

      var deptRowsHtml = availableDepts.length
        ? availableDepts
            .map(function (item, idx) {
              var href =
                'leaderboard.html?mode=customize&country=' +
                encodeURIComponent(selectedCountry) +
                '&department=' +
                encodeURIComponent(item.department);
              var countLabel = item.count === 1 ? '1 artist' : item.count + ' artists';
              return (
                '<a href="' + escapeHtml(href) + '" class="selection-row-card interactive-glow-card has-ripple stagger-item" style="--stagger-idx:' + Math.min(idx, 12) + '">' +
                  '<div class="selection-row-left">' +
                    '<span class="selection-row-index tabular-nums">' + formatRankTwoDigits(idx + 1) + '</span>' +
                    '<div class="selection-row-copy">' +
                      '<h2 class="selection-row-title">' + escapeHtml(item.department) + '</h2>' +
                      '<p class="selection-row-sub">Top 20 leaderboard for ' + escapeHtml(selectedCountry) + ' &middot; ' + escapeHtml(item.department) + '</p>' +
                    '</div>' +
                  '</div>' +
                  '<div class="selection-row-right">' +
                    '<span class="selection-count-badge tabular-nums">' + escapeHtml(countLabel) + '</span>' +
                    '<span class="selection-row-arrow" aria-hidden="true">&rarr;</span>' +
                  '</div>' +
                '</a>'
              );
            })
            .join('')
        : '<div class="empty-state-box">No active departments found for ' + escapeHtml(selectedCountry) + '.</div>';

      app.innerHTML =
        '<div class="container page-shell">' +
          renderBreadcrumbs([
            { label: 'Home', href: 'index.html' },
            { label: 'Customize & Filter', href: 'customize.html' },
            { label: selectedCountry }
          ]) +
          '<div class="page-header">' +
            '<div>' +
              '<h1 class="page-title">' + escapeHtml(selectedCountry) + '</h1>' +
              '<p class="page-subtitle">Select an active department in ' + escapeHtml(selectedCountry) + ' to view the Top 20 leaderboard.</p>' +
            '</div>' +
            '<button type="button" id="customize-back-btn" class="back-action-btn has-ripple magnetic-el">&larr; Choose Another Country</button>' +
          '</div>' +
          '<div class="selection-step-indicator">Step 2 of 2 &middot; Choose a Department in ' + escapeHtml(selectedCountry) + '</div>' +
          '<div class="selection-stack">' + deptRowsHtml + '</div>' +
        '</div>';

      var backBtn = document.getElementById('customize-back-btn');
      if (backBtn) {
        backBtn.addEventListener('click', function () {
          selectedCountry = '';
          updateQueryParam('country', '');
          draw();
        });
      }
    }

    global.addEventListener('popstate', function () {
      selectedCountry = getQueryParam('country');
      draw();
    });

    draw();
  }

  /* =========================================================
     B. Leaderboard View (global.html & leaderboard.html)
     ========================================================= */
  function getLeaderboardConfig(pageType) {
    if (pageType === 'global') {
      return {
        mode: 'global',
        country: '',
        department: '',
        category: '',
        title: 'Global Leaderboard',
        subtitle: 'Top 200 highest-ranked female artists worldwide evaluated across ten dimensions.',
        crumbs: [
          { label: 'Home', href: 'index.html' },
          { label: 'Global Leaderboard' }
        ],
        backHref: 'index.html',
        backLabel: 'Back to Home'
      };
    }

    var mode = (getQueryParam('mode') || 'global').toLowerCase();
    var country = getQueryParam('country');
    var department = getQueryParam('department');
    var category = getQueryParam('category');

    if (mode === 'country' && country) {
      return {
        mode: 'country',
        country: country,
        department: '',
        category: '',
        title: country,
        subtitle: 'Complete national leaderboard for verified female artists representing ' + country + '.',
        crumbs: [
          { label: 'Home', href: 'index.html' },
          { label: 'Countries', href: 'countries.html' },
          { label: country }
        ],
        backHref: 'countries.html',
        backLabel: 'All Countries'
      };
    }

    if (mode === 'department' && department) {
      return {
        mode: 'department',
        country: '',
        department: department,
        category: '',
        title: department,
        subtitle: 'Complete international ranking for artists active in ' + department + '.',
        crumbs: [
          { label: 'Home', href: 'index.html' },
          { label: 'Departments', href: 'departments.html' },
          { label: department }
        ],
        backHref: 'departments.html',
        backLabel: 'All Departments'
      };
    }

    if (mode === 'category' && category) {
      return {
        mode: 'category',
        country: '',
        department: '',
        category: category,
        title: category,
        subtitle: 'Unlimited archive leaderboard ranked strictly by ' + category + '.',
        crumbs: [
          { label: 'Home', href: 'index.html' },
          { label: 'Categories', href: 'categories.html' },
          { label: category }
        ],
        backHref: 'categories.html',
        backLabel: 'All Categories'
      };
    }

    if (mode === 'customize') {
      var comboLabel = [country, department].filter(Boolean).join(' · ') || 'Custom Selection';
      return {
        mode: 'customize',
        country: country,
        department: department,
        category: '',
        title: comboLabel,
        subtitle: 'Curated Top 20 leaderboard filtered for ' + comboLabel + '.',
        crumbs: [
          { label: 'Home', href: 'index.html' },
          { label: 'Customize & Filter', href: 'customize.html' },
          { label: comboLabel }
        ],
        backHref: country ? 'customize.html?country=' + encodeURIComponent(country) : 'customize.html',
        backLabel: 'Change Selection'
      };
    }

    return {
      mode: 'global',
      country: '',
      department: '',
      category: '',
      title: 'Global Leaderboard',
      subtitle: 'Top 200 highest-ranked female artists worldwide evaluated across ten dimensions.',
      crumbs: [
        { label: 'Home', href: 'index.html' },
        { label: 'Global Leaderboard' }
      ],
      backHref: 'index.html',
      backLabel: 'Back to Home'
    };
  }

  function buildContextMetaLine(artist, config, sortBy) {
    var avgScore = Number(artist.averageScore || 0).toFixed(2);
    var parts = [
      '<span class="entry-score-highlight tabular-nums">' + escapeHtml(avgScore) + ' / 100 Out of 100</span>',
      '<span>Age ' + escapeHtml(artist.age) + '</span>'
    ];

    if (config.mode === 'country') {
      parts.push('<span>' + escapeHtml(artist.department) + '</span>');
    } else if (config.mode === 'department') {
      parts.push('<span>' + escapeHtml(artist.country) + '</span>');
    } else {
      parts.push('<span>' + escapeHtml(artist.country) + '</span>');
      parts.push('<span>' + escapeHtml(artist.department) + '</span>');
    }

    if (sortBy && artist.scores && typeof artist.scores[sortBy] === 'number') {
      parts.push(
        '<span class="entry-category-subscore tabular-nums">' +
          escapeHtml(sortBy) + ': ' + escapeHtml(artist.scores[sortBy]) + '/100' +
        '</span>'
      );
    }

    return parts.join('<span aria-hidden="true">&middot;</span>');
  }

  function renderStackedEntryCards(pageEntries, config, sortBy) {
    if (!pageEntries.length) {
      return (
        '<div class="empty-state-box">' +
          '<p>No artists matched your filter or search query.</p>' +
        '</div>'
      );
    }

    var cardsHtml = pageEntries
      .map(function (entry, idx) {
        var artist = entry.artist;
        var rankNum = entry.displayRank;
        var rankClass =
          rankNum === 1
            ? ' is-rank-1'
            : rankNum === 2
              ? ' is-rank-2'
              : rankNum === 3
                ? ' is-rank-3'
                : '';

        var thumbPrimary = (artist.images && artist.images[0]) || FALLBACK_THUMB;
        var thumbSecondary = (artist.images && artist.images[1]) || thumbPrimary;
        var globalNote =
          rankNum !== artist.rank
            ? '<span class="entry-global-rank-note tabular-nums">Global #' + formatRankTwoDigits(artist.rank) + '</span>'
            : '';

        return (
          '<article class="entry-card interactive-glow-card stagger-item' + rankClass + '" style="--stagger-idx:' + Math.min(idx, 10) + '">' +
            '<div class="entry-content-stack">' +
              '<div class="entry-rank-row">' +
                '<span class="entry-rank-badge tabular-nums">' + formatRankTwoDigits(rankNum) + '</span>' +
                globalNote +
              '</div>' +
              '<h2 class="entry-artist-name">' + escapeHtml(artist.name) + '</h2>' +
              '<div class="entry-meta-line">' + buildContextMetaLine(artist, config, sortBy) + '</div>' +
              (artist.badge ? '<div class="entry-achievement-line">' + escapeHtml(artist.badge) + '</div>' : '') +
              '<button type="button" class="entry-details-btn has-ripple magnetic-el" data-entry-idx="' + idx + '">' +
                '<span>Details View</span>' +
                '<span aria-hidden="true">&rarr;</span>' +
              '</button>' +
            '</div>' +
            '<div class="entry-dual-thumbs">' +
              '<div class="artist-thumb-frame entry-thumb-wrap">' +
                '<img src="' + escapeHtml(thumbPrimary) + '" alt="' + escapeHtml(artist.name) + ' portrait 1" referrerpolicy="no-referrer" loading="lazy" data-skeleton-img="1" />' +
              '</div>' +
              '<div class="artist-thumb-frame entry-thumb-wrap">' +
                '<img src="' + escapeHtml(thumbSecondary) + '" alt="' + escapeHtml(artist.name) + ' portrait 2" referrerpolicy="no-referrer" loading="lazy" data-skeleton-img="1" />' +
              '</div>' +
            '</div>' +
          '</article>'
        );
      })
      .join('');

    return '<div class="leaderboard-list">' + cardsHtml + '</div>';
  }

  function renderStickyPagination(totalItems, currentPage, pageSize) {
    if (totalItems <= pageSize) {
      return '';
    }

    var totalPages = Math.ceil(totalItems / pageSize);
    var startItem = (currentPage - 1) * pageSize + 1;
    var endItem = Math.min(totalItems, currentPage * pageSize);

    var buttonsHtml =
      '<button type="button" class="page-btn has-ripple" data-page-target="' + (currentPage - 1) + '"' +
      (currentPage <= 1 ? ' disabled' : '') + '>Prev</button>';

    var maxVisible = 5;
    var startPage = Math.max(1, currentPage - 2);
    var endPage = Math.min(totalPages, startPage + maxVisible - 1);
    if (endPage - startPage + 1 < maxVisible) {
      startPage = Math.max(1, endPage - maxVisible + 1);
    }

    for (var p = startPage; p <= endPage; p += 1) {
      var activeClass = p === currentPage ? ' is-active' : '';
      buttonsHtml +=
        '<button type="button" class="page-btn has-ripple tabular-nums' + activeClass + '" data-page-target="' + p + '">' + p + '</button>';
    }

    buttonsHtml +=
      '<button type="button" class="page-btn has-ripple" data-page-target="' + (currentPage + 1) + '"' +
      (currentPage >= totalPages ? ' disabled' : '') + '>Next</button>';

    return (
      '<div class="pagination-sticky" role="navigation" aria-label="Leaderboard pagination">' +
        '<span class="pagination-summary tabular-nums">Showing ' + startItem + '&ndash;' + endItem + ' of ' + totalItems + '</span>' +
        '<div class="pagination-controls">' + buttonsHtml + '</div>' +
      '</div>'
    );
  }

  function computeSummaryStats(artists, sortBy) {
    var count = artists.length;
    var countrySet = Object.create(null);
    var deptSet = Object.create(null);
    var sumAvg = 0;
    var topScore = 0;

    for (var i = 0; i < artists.length; i += 1) {
      var a = artists[i];
      countrySet[a.country] = true;
      deptSet[a.department] = true;
      sumAvg += Number(a.averageScore || 0);
      var metric = sortBy && a.scores && typeof a.scores[sortBy] === 'number'
        ? a.scores[sortBy]
        : Number(a.averageScore || 0);
      if (metric > topScore) topScore = metric;
    }

    return {
      total: count,
      countries: Object.keys(countrySet).length,
      departments: Object.keys(deptSet).length,
      topScore: sortBy ? String(topScore) : topScore.toFixed(2),
      meanAvg: count ? (sumAvg / count).toFixed(2) : '0.00'
    };
  }

  function renderLeaderboardPage(pageType) {
    var app = document.getElementById('app');
    var config = getLeaderboardConfig(pageType);
    var sortBy = config.mode === 'category' ? config.category : '';
    var searchTerm = '';
    var currentPage = 1;

    document.title = config.title + ' — DIVA INDEX';

    function getBaseRankedList() {
      var list = global.DivaEngine.getFilteredLeaderboard({
        mode: config.mode,
        country: config.country,
        department: config.department,
        category: config.category,
        sortBy: sortBy
      });
      if (config.mode === 'global') {
        list = list.slice(0, GLOBAL_MAX_ITEMS);
      }
      return list;
    }

    function buildShell() {
      var baseList = getBaseRankedList();
      var stats = computeSummaryStats(baseList, sortBy);

      app.innerHTML =
        '<div class="container page-shell">' +
          renderBreadcrumbs(config.crumbs) +
          '<div class="page-header">' +
            '<div>' +
              '<h1 class="page-title">' + escapeHtml(config.title) + '</h1>' +
              '<p class="page-subtitle">' + escapeHtml(config.subtitle) + '</p>' +
            '</div>' +
            '<a href="' + escapeHtml(config.backHref) + '" class="back-action-btn has-ripple magnetic-el">&larr; ' + escapeHtml(config.backLabel) + '</a>' +
          '</div>' +
          '<div id="lb-stats-bar" class="stats-summary-4col">' +
            '<div class="summary-stat-box interactive-glow-card">' +
              '<span class="summary-stat-val tabular-nums" id="stat-total">' + escapeHtml(stats.total) + '</span>' +
              '<span class="summary-stat-label">Ranked Artists</span>' +
            '</div>' +
            '<div class="summary-stat-box interactive-glow-card">' +
              '<span class="summary-stat-val tabular-nums" id="stat-countries">' + escapeHtml(stats.countries) + '</span>' +
              '<span class="summary-stat-label">Countries</span>' +
            '</div>' +
            '<div class="summary-stat-box interactive-glow-card">' +
              '<span class="summary-stat-val tabular-nums" id="stat-depts">' + escapeHtml(stats.departments) + '</span>' +
              '<span class="summary-stat-label">Departments</span>' +
            '</div>' +
            '<div class="summary-stat-box interactive-glow-card">' +
              '<span class="summary-stat-val tabular-nums" id="stat-top">' + escapeHtml(stats.topScore) + '</span>' +
              '<span class="summary-stat-label" id="stat-top-label">' + escapeHtml(sortBy ? 'Top Category Score' : 'Top Average Score') + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="leaderboard-toolbar">' +
            '<div class="control-group">' +
              '<label class="control-label" for="lb-live-search">In-Page Live Search</label>' +
              '<input id="lb-live-search" class="toolbar-search-input" type="search" autocomplete="off" spellcheck="false" placeholder="Filter this leaderboard by name, country, or badge..." />' +
            '</div>' +
            '<div class="control-group">' +
              '<label class="control-label" for="lb-sort-select">Sort By Category</label>' +
              '<select id="lb-sort-select" class="control-select">' + renderSortOptions(sortBy) + '</select>' +
            '</div>' +
            '<button type="button" id="lb-reset-btn" class="control-reset-btn has-ripple magnetic-el">Reset View</button>' +
          '</div>' +
          '<div id="lb-results-region"></div>' +
        '</div>';

      var searchInput = document.getElementById('lb-live-search');
      var sortSelect = document.getElementById('lb-sort-select');
      var resetBtn = document.getElementById('lb-reset-btn');

      searchInput.addEventListener('input', function () {
        searchTerm = searchInput.value;
        currentPage = 1;
        renderResults();
      });

      sortSelect.addEventListener('change', function () {
        sortBy = sortSelect.value;
        currentPage = 1;
        renderResults();
      });

      resetBtn.addEventListener('click', function () {
        searchTerm = '';
        sortBy = config.mode === 'category' ? config.category : '';
        currentPage = 1;
        searchInput.value = '';
        sortSelect.value = sortBy;
        renderResults();
      });
    }

    function renderResults() {
      var region = document.getElementById('lb-results-region');
      if (!region) return;

      var baseList = getBaseRankedList();
      var stats = computeSummaryStats(baseList, sortBy);

      var statTotal = document.getElementById('stat-total');
      var statCountries = document.getElementById('stat-countries');
      var statDepts = document.getElementById('stat-depts');
      var statTop = document.getElementById('stat-top');
      var statTopLabel = document.getElementById('stat-top-label');
      if (statTotal) statTotal.textContent = String(stats.total);
      if (statCountries) statCountries.textContent = String(stats.countries);
      if (statDepts) statDepts.textContent = String(stats.departments);
      if (statTop) statTop.textContent = String(stats.topScore);
      if (statTopLabel) statTopLabel.textContent = sortBy ? 'Top Category Score' : 'Top Average Score';

      var rankedEntries = baseList.map(function (artist, idx) {
        return {
          artist: artist,
          displayRank: idx + 1
        };
      });

      var trimmedQuery = searchTerm.trim().toLowerCase();
      if (trimmedQuery) {
        rankedEntries = rankedEntries.filter(function (entry) {
          var a = entry.artist;
          var haystack = (
            a.name + ' ' + a.country + ' ' + a.department + ' ' + (a.badge || '')
          ).toLowerCase();
          return haystack.indexOf(trimmedQuery) !== -1;
        });
      }

      var totalItems = rankedEntries.length;
      var totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
      if (currentPage > totalPages) currentPage = totalPages;

      var offset = (currentPage - 1) * PAGE_SIZE;
      var pageEntries = rankedEntries.slice(offset, offset + PAGE_SIZE);

      region.innerHTML =
        renderStackedEntryCards(pageEntries, config, sortBy) +
        renderStickyPagination(totalItems, currentPage, PAGE_SIZE);

      if (global.DivaUI && typeof global.DivaUI.attachImageLoadHandlers === 'function') {
        global.DivaUI.attachImageLoadHandlers(region);
      }

      var detailBtns = region.querySelectorAll('[data-entry-idx]');
      for (var i = 0; i < detailBtns.length; i += 1) {
        (function (btn) {
          btn.addEventListener('click', function () {
            var idx = parseInt(btn.getAttribute('data-entry-idx'), 10);
            var chosen = pageEntries[idx];
            if (chosen && chosen.artist) {
              openArtistDetails(chosen.artist);
            }
          });
        })(detailBtns[i]);
      }

      var pageBtns = region.querySelectorAll('[data-page-target]');
      for (var p = 0; p < pageBtns.length; p += 1) {
        (function (btn) {
          btn.addEventListener('click', function () {
            var next = parseInt(btn.getAttribute('data-page-target'), 10);
            if (!btn.disabled && next >= 1 && next <= totalPages) {
              currentPage = next;
              renderResults();
              global.scrollTo({ top: 0, behavior: 'smooth' });
            }
          });
        })(pageBtns[p]);
      }
    }

    buildShell();
    renderResults();
  }

  function initPageController() {
    var pageType = getPageType();
    if (!global.DivaEngine || typeof global.DivaEngine.init !== 'function') {
      return;
    }

    global.DivaEngine.init()
      .then(function () {
        if (pageType === 'countries') {
          renderCountriesSelection();
        } else if (pageType === 'departments') {
          renderDepartmentsSelection();
        } else if (pageType === 'categories') {
          renderCategoriesSelection();
        } else if (pageType === 'customize') {
          renderCustomizeFlow();
        } else if (pageType === 'global' || pageType === 'leaderboard') {
          renderLeaderboardPage(pageType);
        }
      })
      .catch(function (err) {
        console.warn('[DivaPages] Failed to initialize page:', err);
        var app = document.getElementById('app');
        if (app) {
          app.innerHTML =
            '<div class="container page-shell"><div class="empty-state-box">Unable to load archive data at this moment.</div></div>';
        }
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPageController);
  } else {
    initPageController();
  }
})(window);

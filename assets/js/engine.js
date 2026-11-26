(function (global) {
  'use strict';

  var CATEGORIES = Object.freeze([
    'Performance & Craft',
    'Facial Aesthetics',
    'Fitness & Physique',
    'Aura & Charisma',
    'Fashion & Styling',
    'Global Popularity',
    'Visual Appeal & Expression',
    'Persona & Grace',
    'Cultural Influence',
    'Versatility & Consistency'
  ]);

  var MIN_AGE = 15;
  var MAX_AGE = 50;
  var REQUIRED_IMAGES_COUNT = 4;
  var GLOBAL_LEADERBOARD_LIMIT = 200;
  var CUSTOMIZE_LEADERBOARD_LIMIT = 20;

  var FALLBACK_IMAGE_URL =
    'data:image/svg+xml;charset=UTF-8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800">' +
        '<defs>' +
          '<linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
            '<stop offset="0%" stop-color="#18181b"/>' +
            '<stop offset="100%" stop-color="#27272a"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<rect width="600" height="800" fill="url(#g)"/>' +
        '<circle cx="300" cy="320" r="84" fill="#3f3f46"/>' +
        '<path d="M160 610c0-88 62-148 140-148s140 60 140 148" fill="#3f3f46"/>' +
        '<text x="300" y="710" text-anchor="middle" fill="#a1a1aa" font-family="system-ui, sans-serif" font-size="24" letter-spacing="4">DIVA INDEX</text>' +
      '</svg>'
    );

  var KNOWN_DEPARTMENTS = {
    'kpop': 'K-Pop',
    'cinemadrama': 'Cinema & Drama',
    'musicdance': 'Music & Dance',
    'sports': 'Sports'
  };

  var state = {
    ready: false,
    initPromise: null,
    artists: [],
    countryCounts: [],
    departmentCounts: []
  };

  function collapseSpaces(value) {
    return String(value == null ? '' : value)
      .trim()
      .replace(/\s+/g, ' ');
  }

  function normalizeDepartmentKey(value) {
    return collapseSpaces(value)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
  }

  function toSmartTitleCase(text) {
    var cleaned = collapseSpaces(text)
      .replace(/\s*&\s*/g, ' & ')
      .replace(/\s*-\s*/g, '-');

    if (!cleaned) {
      return 'Uncategorized';
    }

    return cleaned
      .split(' ')
      .map(function (word) {
        if (word === '&') {
          return '&';
        }
        return word
          .split('-')
          .map(function (part) {
            if (!part) return '';
            return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
          })
          .join('-');
      })
      .join(' ');
  }

  function formatDepartmentLabel(rawDepartment, deptLabelRegistry) {
    var cleaned = collapseSpaces(rawDepartment)
      .replace(/\s*&\s*/g, ' & ')
      .replace(/\s*-\s*/g, '-');

    if (!cleaned) {
      return 'Uncategorized';
    }

    var key = normalizeDepartmentKey(cleaned);
    if (!key) {
      return 'Uncategorized';
    }

    if (KNOWN_DEPARTMENTS[key]) {
      return KNOWN_DEPARTMENTS[key];
    }

    if (!deptLabelRegistry[key]) {
      var hasMixedCase = cleaned !== cleaned.toLowerCase() && cleaned !== cleaned.toUpperCase();
      deptLabelRegistry[key] = hasMixedCase ? cleaned : toSmartTitleCase(cleaned);
    }

    return deptLabelRegistry[key];
  }

  function normalizeImages(rawImages) {
    var list = [];

    if (Array.isArray(rawImages)) {
      for (var i = 0; i < rawImages.length; i += 1) {
        var url = typeof rawImages[i] === 'string' ? rawImages[i].trim() : '';
        if (url) {
          list.push(url);
        }
      }
    }

    while (list.length < REQUIRED_IMAGES_COUNT) {
      list.push(FALLBACK_IMAGE_URL);
    }

    return list;
  }

  /**
   * Parses YYYY-MM-DD strictly and calculates exact current age.
   * Returns null for invalid dates.
   */
  function calculateAge(dobString, referenceDate) {
    if (typeof dobString !== 'string') {
      return null;
    }

    var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dobString.trim());
    if (!match) {
      return null;
    }

    var year = parseInt(match[1], 10);
    var month = parseInt(match[2], 10);
    var day = parseInt(match[3], 10);

    var probe = new Date(year, month - 1, day);
    if (
      probe.getFullYear() !== year ||
      probe.getMonth() !== month - 1 ||
      probe.getDate() !== day
    ) {
      return null;
    }

    var today = referenceDate instanceof Date ? referenceDate : new Date();
    var age = today.getFullYear() - year;
    var currentMonth = today.getMonth() + 1;
    var currentDay = today.getDate();

    if (currentMonth < month || (currentMonth === month && currentDay < day)) {
      age -= 1;
    }

    return age;
  }

  /**
   * Computes exact arithmetic mean across the 10 categories, rounded to 2 decimals.
   * Missing or invalid score fields safely default to 0.
   */
  function normalizeScoresAndAverage(rawScores) {
    var normalizedScores = {};
    var sum = 0;
    var source = rawScores && typeof rawScores === 'object' ? rawScores : {};

    for (var i = 0; i < CATEGORIES.length; i += 1) {
      var category = CATEGORIES[i];
      var rawVal = source[category];
      var num =
        rawVal === null || rawVal === undefined || rawVal === '' || typeof rawVal === 'boolean'
          ? 0
          : Number(rawVal);

      var safeVal = Number.isFinite(num) ? Math.max(0, Math.min(100, num)) : 0;
      normalizedScores[category] = safeVal;
      sum += safeVal;
    }

    var averageScore = Math.round((sum / CATEGORIES.length) * 100) / 100;
    return {
      scores: normalizedScores,
      averageScore: averageScore
    };
  }

  /**
   * Global ranking comparator:
   * 1) averageScore descending
   * 2) Global Popularity descending
   * 3) alphabetical name ascending
   */
  function compareGlobal(a, b) {
    if (b.averageScore !== a.averageScore) {
      return b.averageScore - a.averageScore;
    }
    var popDiff =
      (b.scores['Global Popularity'] || 0) - (a.scores['Global Popularity'] || 0);
    if (popDiff !== 0) {
      return popDiff;
    }
    return a.name.localeCompare(b.name, 'en', { sensitivity: 'base' });
  }

  /**
   * Category-specific comparator:
   * 1) category score descending
   * 2) averageScore descending
   * 3) Global Popularity descending
   * 4) alphabetical name ascending
   */
  function makeCategoryComparator(category) {
    return function compareByCategory(a, b) {
      var scoreA = a.scores[category] || 0;
      var scoreB = b.scores[category] || 0;
      if (scoreB !== scoreA) {
        return scoreB - scoreA;
      }
      return compareGlobal(a, b);
    };
  }

  function formatBadgeLabel(rank, category) {
    if (rank === 1) {
      return 'Top 1 ' + category;
    }
    if (rank <= 3) {
      return 'Top 3 ' + category;
    }
    if (rank <= 5) {
      return 'Top 5 ' + category;
    }
    if (rank <= 10) {
      return 'Top 10 ' + category;
    }
    if (rank <= 25) {
      return 'Top 25 ' + category;
    }
    if (rank <= 50) {
      return 'Top 50 ' + category;
    }
    if (rank <= 100) {
      return 'Top 100 ' + category;
    }
    var tier = Math.ceil(rank / 50) * 50;
    return 'Top ' + tier + ' ' + category;
  }

  /**
   * Evaluates every valid artist across all 10 categories using competition ranking
   * and assigns the highest-ranking category achievement badge to each artist.
   */
  function assignAchievementBadges(artists) {
    if (!artists.length) {
      return;
    }

    var bestByIndex = new Array(artists.length);
    for (var i = 0; i < artists.length; i += 1) {
      bestByIndex[i] = {
        rank: Infinity,
        score: -Infinity,
        category: CATEGORIES[0]
      };
    }

    var indexed = artists.map(function (artist, idx) {
      return { artist: artist, idx: idx };
    });

    for (var c = 0; c < CATEGORIES.length; c += 1) {
      var category = CATEGORIES[c];

      indexed.sort(function (entryA, entryB) {
        var scoreA = entryA.artist.scores[category] || 0;
        var scoreB = entryB.artist.scores[category] || 0;
        if (scoreB !== scoreA) {
          return scoreB - scoreA;
        }
        return compareGlobal(entryA.artist, entryB.artist);
      });

      var currentRank = 1;
      for (var p = 0; p < indexed.length; p += 1) {
        var currentEntry = indexed[p];
        var currentScore = currentEntry.artist.scores[category] || 0;

        if (p > 0) {
          var prevScore = indexed[p - 1].artist.scores[category] || 0;
          if (currentScore < prevScore) {
            currentRank = p + 1;
          }
        }

        var best = bestByIndex[currentEntry.idx];
        if (
          currentRank < best.rank ||
          (currentRank === best.rank && currentScore > best.score)
        ) {
          bestByIndex[currentEntry.idx] = {
            rank: currentRank,
            score: currentScore,
            category: category
          };
        }
      }
    }

    for (var k = 0; k < artists.length; k += 1) {
      var winner = bestByIndex[k];
      var badgeText = formatBadgeLabel(winner.rank, winner.category);
      artists[k].badge = badgeText;
      artists[k].achievement = {
        badge: badgeText,
        category: winner.category,
        rank: winner.rank,
        score: winner.score
      };
    }
  }

  function buildCountMaps(artists) {
    var countryMap = Object.create(null);
    var deptMap = Object.create(null);

    for (var i = 0; i < artists.length; i += 1) {
      var artist = artists[i];
      countryMap[artist.country] = (countryMap[artist.country] || 0) + 1;
      deptMap[artist.department] = (deptMap[artist.department] || 0) + 1;
    }

    var countryCounts = Object.keys(countryMap)
      .map(function (country) {
        return { country: country, count: countryMap[country] };
      })
      .sort(function (a, b) {
        if (b.count !== a.count) {
          return b.count - a.count;
        }
        return a.country.localeCompare(b.country, 'en', { sensitivity: 'base' });
      });

    var departmentCounts = Object.keys(deptMap)
      .map(function (department) {
        return { department: department, count: deptMap[department] };
      })
      .sort(function (a, b) {
        if (b.count !== a.count) {
          return b.count - a.count;
        }
        return a.department.localeCompare(b.department, 'en', { sensitivity: 'base' });
      });

    return {
      countryCounts: countryCounts,
      departmentCounts: departmentCounts
    };
  }

  /**
   * Fault-tolerant JSON fetcher: safely detects HTTP errors, empty files,
   * and malformed JSON syntax, logging a console warning and returning null.
   */
  function safeFetchJson(url, label) {
    return fetch(url)
      .then(function (response) {
        if (!response.ok) {
          console.warn(
            '[DivaEngine] Skipping "' + label + '": HTTP ' + response.status + ' at ' + url
          );
          return null;
        }
        return response.text();
      })
      .then(function (rawText) {
        if (rawText === null) {
          return null;
        }
        var trimmed = rawText.trim();
        if (!trimmed) {
          console.warn('[DivaEngine] Skipping "' + label + '": empty JSON file at ' + url);
          return null;
        }
        try {
          return JSON.parse(trimmed);
        } catch (parseErr) {
          console.warn(
            '[DivaEngine] Skipping "' + label + '": invalid JSON syntax at ' + url,
            parseErr
          );
          return null;
        }
      })
      .catch(function (networkErr) {
        console.warn(
          '[DivaEngine] Skipping "' + label + '": fetch error at ' + url,
          networkErr
        );
        return null;
      });
  }

  function cloneArtistWithFilteredRank(artist, filteredRank) {
    return {
      name: artist.name,
      dob: artist.dob,
      age: artist.age,
      country: artist.country,
      department: artist.department,
      images: artist.images.slice(),
      scores: Object.assign({}, artist.scores),
      averageScore: artist.averageScore,
      rank: artist.rank,
      filteredRank: filteredRank,
      badge: artist.badge,
      achievement: artist.achievement ? Object.assign({}, artist.achievement) : null
    };
  }

  /**
   * Loads data/countries.json and fetches all mapped nation files in parallel
   * via Promise.allSettled. Fault-tolerant against missing, empty, or malformed files.
   */
  function init(options) {
    var opts = options && typeof options === 'object' ? options : {};
    var force = Boolean(opts.force);
    var basePath =
      typeof opts.basePath === 'string' && opts.basePath
        ? opts.basePath.replace(/\/+$/, '')
        : 'data';

    if (state.ready && !force) {
      return Promise.resolve(getAllArtists());
    }

    if (state.initPromise && !force) {
      return state.initPromise;
    }

    var manifestUrl = basePath + '/countries.json';

    state.initPromise = safeFetchJson(manifestUrl, 'countries.json')
      .then(function (manifest) {
        if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
          if (manifest !== null) {
            console.warn('[DivaEngine] Invalid countries.json manifest format; expected an object.');
          }
          return [];
        }

        var countryKeys = Object.keys(manifest);
        var nationTasks = countryKeys.map(function (rawCountryName) {
          var countryName = collapseSpaces(rawCountryName);
          var rawFilename = manifest[rawCountryName];
          var filename = typeof rawFilename === 'string' ? rawFilename.trim() : '';

          if (!countryName || !filename) {
            console.warn(
              '[DivaEngine] Skipping invalid manifest entry for country "' + rawCountryName + '".'
            );
            return Promise.resolve(null);
          }

          var nationUrl = basePath + '/nations/' + encodeURIComponent(filename);
          return safeFetchJson(nationUrl, countryName + ' (' + filename + ')').then(
            function (records) {
              if (records === null) {
                return null;
              }
              if (!Array.isArray(records)) {
                console.warn(
                  '[DivaEngine] Skipping "' + filename + '": expected a JSON array of artists.'
                );
                return null;
              }
              return {
                country: countryName,
                records: records
              };
            }
          );
        });

        return Promise.allSettled(nationTasks);
      })
      .then(function (settledResults) {
        var today = new Date();
        var validArtists = [];
        var deptLabelRegistry = Object.create(null);

        for (var i = 0; i < settledResults.length; i += 1) {
          var outcome = settledResults[i];
          if (!outcome || outcome.status !== 'fulfilled' || !outcome.value) {
            continue;
          }

          var country = outcome.value.country;
          var records = outcome.value.records;

          for (var j = 0; j < records.length; j += 1) {
            var raw = records[j];
            if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
              continue;
            }

            var cleanName = collapseSpaces(raw.name);
            if (!cleanName) {
              continue;
            }

            var age = calculateAge(raw.dob, today);
            if (age === null || age < MIN_AGE || age > MAX_AGE) {
              continue;
            }

            var cleanDepartment = formatDepartmentLabel(raw.department, deptLabelRegistry);
            var scored = normalizeScoresAndAverage(raw.scores);
            var images = normalizeImages(raw.images);

            validArtists.push({
              name: cleanName,
              dob: String(raw.dob).trim(),
              age: age,
              country: country,
              department: cleanDepartment,
              images: images,
              scores: scored.scores,
              averageScore: scored.averageScore,
              rank: 0,
              badge: '',
              achievement: null
            });
          }
        }

        validArtists.sort(compareGlobal);

        for (var r = 0; r < validArtists.length; r += 1) {
          validArtists[r].rank = r + 1;
        }

        assignAchievementBadges(validArtists);

        var counts = buildCountMaps(validArtists);

        state.artists = validArtists;
        state.countryCounts = counts.countryCounts;
        state.departmentCounts = counts.departmentCounts;
        state.ready = true;

        return getAllArtists();
      });

    return state.initPromise;
  }

  function isReady() {
    return state.ready;
  }

  function getCategories() {
    return CATEGORIES.slice();
  }

  function getAllArtists() {
    return state.artists.map(function (artist) {
      return cloneArtistWithFilteredRank(artist, artist.rank);
    });
  }

  function getGlobalLeaderboard() {
    return state.artists
      .slice(0, GLOBAL_LEADERBOARD_LIMIT)
      .map(function (artist, index) {
        return cloneArtistWithFilteredRank(artist, index + 1);
      });
  }

  function getCountryCounts() {
    return state.countryCounts.map(function (item) {
      return { country: item.country, count: item.count };
    });
  }

  function getDepartmentCounts() {
    return state.departmentCounts.map(function (item) {
      return { department: item.department, count: item.count };
    });
  }

  function matchesCountry(artistCountry, targetCountry) {
    if (!targetCountry) {
      return true;
    }
    return collapseSpaces(artistCountry).toLowerCase() === collapseSpaces(targetCountry).toLowerCase();
  }

  function matchesDepartment(artistDepartment, targetDepartment) {
    if (!targetDepartment) {
      return true;
    }
    return normalizeDepartmentKey(artistDepartment) === normalizeDepartmentKey(targetDepartment);
  }

  /**
   * Filters and dynamically sorts the artist archive.
   * Modes:
   * - 'country': filters by country
   * - 'department': filters by department
   * - 'customize': filters by country + department and limits strictly to Top 20
   * - 'category': unlimited list sorted by category
   * - default / 'global': full list (or matching provided filters)
   *
   * Supports dynamic re-sorting via `sortBy` using any of the 10 categories.
   */
  function getFilteredLeaderboard(params) {
    var options = params && typeof params === 'object' ? params : {};
    var mode = typeof options.mode === 'string' ? options.mode.toLowerCase() : 'global';
    var country = collapseSpaces(options.country);
    var department = collapseSpaces(options.department);
    var category = collapseSpaces(options.category);
    var sortBy = collapseSpaces(options.sortBy);

    var filtered = state.artists.filter(function (artist) {
      if (mode === 'country') {
        return country ? matchesCountry(artist.country, country) : true;
      }
      if (mode === 'department') {
        return department ? matchesDepartment(artist.department, department) : true;
      }
      if (mode === 'customize') {
        return (
          (country ? matchesCountry(artist.country, country) : true) &&
          (department ? matchesDepartment(artist.department, department) : true)
        );
      }
      if (mode === 'category') {
        return true;
      }

      return (
        (country ? matchesCountry(artist.country, country) : true) &&
        (department ? matchesDepartment(artist.department, department) : true)
      );
    });

    var activeSortCategory = null;
    if (CATEGORIES.indexOf(sortBy) !== -1) {
      activeSortCategory = sortBy;
    } else if (mode === 'category' && CATEGORIES.indexOf(category) !== -1) {
      activeSortCategory = category;
    }

    var sorted = filtered.slice();
    if (activeSortCategory) {
      sorted.sort(makeCategoryComparator(activeSortCategory));
    } else {
      sorted.sort(compareGlobal);
    }

    if (mode === 'customize') {
      sorted = sorted.slice(0, CUSTOMIZE_LEADERBOARD_LIMIT);
    }

    return sorted.map(function (artist, index) {
      return cloneArtistWithFilteredRank(artist, index + 1);
    });
  }

  global.DivaEngine = {
    init: init,
    isReady: isReady,
    getAllArtists: getAllArtists,
    getGlobalLeaderboard: getGlobalLeaderboard,
    getCountryCounts: getCountryCounts,
    getDepartmentCounts: getDepartmentCounts,
    getCategories: getCategories,
    getFilteredLeaderboard: getFilteredLeaderboard
  };
})(window);

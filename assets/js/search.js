(function (global) {
  'use strict';

  /**
   * Normalizes text for case-insensitive, diacritic-insensitive matching.
   */
  function normalizeText(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Strips punctuation and whitespace for forgiving comparisons (e.g., "kpop" -> "k-pop").
   */
  function compactText(value) {
    return normalizeText(value).replace(/[^a-z0-9]/g, '');
  }

  /**
   * Bounded Levenshtein distance for short typo tolerance.
   */
  function levenshtein(a, b, maxDist) {
    var lenA = a.length;
    var lenB = b.length;
    if (Math.abs(lenA - lenB) > maxDist) {
      return maxDist + 1;
    }
    if (lenA === 0) return lenB;
    if (lenB === 0) return lenA;

    var prev = new Array(lenB + 1);
    var curr = new Array(lenB + 1);
    for (var j = 0; j <= lenB; j += 1) {
      prev[j] = j;
    }

    for (var i = 1; i <= lenA; i += 1) {
      curr[0] = i;
      var rowMin = curr[0];
      var chA = a.charAt(i - 1);

      for (var k = 1; k <= lenB; k += 1) {
        var cost = chA === b.charAt(k - 1) ? 0 : 1;
        var val = Math.min(
          prev[k] + 1,
          curr[k - 1] + 1,
          prev[k - 1] + cost
        );
        curr[k] = val;
        if (val < rowMin) {
          rowMin = val;
        }
      }

      if (rowMin > maxDist) {
        return maxDist + 1;
      }

      var tmp = prev;
      prev = curr;
      curr = tmp;
    }

    return prev[lenB];
  }

  /**
   * Computes an ordered character subsequence fuzzy score in [0..68], or 0 if no match.
   */
  function subsequenceScore(query, target) {
    if (!query || !target || query.length > target.length) {
      return 0;
    }

    var qIdx = 0;
    var consecutive = 0;
    var maxConsecutive = 0;
    var wordBoundaryHits = 0;
    var firstMatchIdx = -1;
    var lastMatchIdx = -1;

    for (var tIdx = 0; tIdx < target.length && qIdx < query.length; tIdx += 1) {
      if (target.charAt(tIdx) === query.charAt(qIdx)) {
        if (firstMatchIdx === -1) {
          firstMatchIdx = tIdx;
        }
        if (lastMatchIdx === tIdx - 1) {
          consecutive += 1;
        } else {
          consecutive = 1;
        }
        if (consecutive > maxConsecutive) {
          maxConsecutive = consecutive;
        }
        if (tIdx === 0 || /[\s\-_&]/.test(target.charAt(tIdx - 1))) {
          wordBoundaryHits += 1;
        }
        lastMatchIdx = tIdx;
        qIdx += 1;
      }
    }

    if (qIdx < query.length) {
      return 0;
    }

    var span = lastMatchIdx - firstMatchIdx + 1;
    var density = query.length / span;
    var coverage = query.length / target.length;

    // Reject overly sparse accidental matches on short queries
    if (query.length >= 3 && density < 0.35 && maxConsecutive < 2) {
      return 0;
    }

    var score =
      36 +
      density * 18 +
      coverage * 8 +
      Math.min(maxConsecutive, 5) * 2 +
      Math.min(wordBoundaryHits, 3) * 2;

    return Math.min(68, Math.round(score));
  }

  /**
   * Scores how well a normalized query matches a candidate string (0 = no match, 100 = exact).
   */
  function scoreField(queryNorm, queryCompact, targetRaw) {
    var targetNorm = normalizeText(targetRaw);
    if (!targetNorm || !queryNorm) {
      return 0;
    }

    var targetCompact = compactText(targetRaw);

    if (targetNorm === queryNorm || (queryCompact && targetCompact === queryCompact)) {
      return 100;
    }

    if (
      targetNorm.indexOf(queryNorm) === 0 ||
      (queryCompact && targetCompact.indexOf(queryCompact) === 0)
    ) {
      return 92;
    }

    var words = targetNorm.split(/[\s\-_&/]+/);
    for (var w = 0; w < words.length; w += 1) {
      if (words[w] && words[w].indexOf(queryNorm) === 0) {
        return 86;
      }
    }

    if (
      targetNorm.indexOf(queryNorm) !== -1 ||
      (queryCompact && queryCompact.length >= 2 && targetCompact.indexOf(queryCompact) !== -1)
    ) {
      return 78;
    }

    // Multi-token AND match (every query token matches somewhere in target)
    var queryTokens = queryNorm.split(' ').filter(Boolean);
    if (queryTokens.length > 1) {
      var allTokensMatch = true;
      for (var t = 0; t < queryTokens.length; t += 1) {
        var tok = queryTokens[t];
        var tokCompact = compactText(tok);
        if (
          targetNorm.indexOf(tok) === -1 &&
          (!tokCompact || targetCompact.indexOf(tokCompact) === -1)
        ) {
          allTokensMatch = false;
          break;
        }
      }
      if (allTokensMatch) {
        return 74;
      }
    }

    // Subsequence fuzzy match
    var subScore = Math.max(
      subsequenceScore(queryNorm, targetNorm),
      queryCompact.length >= 2 ? subsequenceScore(queryCompact, targetCompact) : 0
    );
    if (subScore > 0) {
      return subScore;
    }

    // Short typo tolerance via bounded Levenshtein against words or full compact string
    if (queryCompact.length >= 3) {
      var maxDist = queryCompact.length <= 5 ? 1 : 2;
      var distFull = levenshtein(queryCompact, targetCompact, maxDist);
      if (distFull <= maxDist) {
        return 62 - distFull * 10;
      }

      for (var i = 0; i < words.length; i += 1) {
        var wordCompact = compactText(words[i]);
        if (wordCompact.length < 3) continue;
        var wordDist = levenshtein(queryCompact, wordCompact, maxDist);
        if (wordDist <= maxDist) {
          return 58 - wordDist * 10;
        }
      }
    }

    return 0;
  }

  /**
   * Executes an instant global fuzzy search across artists (name, country, department, categories),
   * countries, and departments using window.DivaEngine.
   */
  function query(text, options) {
    var opts = options && typeof options === 'object' ? options : {};
    var limit = typeof opts.limit === 'number' && opts.limit > 0 ? opts.limit : 0;

    var queryNorm = normalizeText(text);
    var queryCompact = compactText(text);

    if (!queryNorm || !global.DivaEngine) {
      return {
        artists: [],
        countries: [],
        departments: []
      };
    }

    var allArtists =
      typeof global.DivaEngine.getAllArtists === 'function'
        ? global.DivaEngine.getAllArtists()
        : global.DivaEngine.getGlobalLeaderboard();

    var countryCounts =
      typeof global.DivaEngine.getCountryCounts === 'function'
        ? global.DivaEngine.getCountryCounts()
        : [];

    var departmentCounts =
      typeof global.DivaEngine.getDepartmentCounts === 'function'
        ? global.DivaEngine.getDepartmentCounts()
        : [];

    var categories =
      typeof global.DivaEngine.getCategories === 'function'
        ? global.DivaEngine.getCategories()
        : [];

    // 1. Match Countries
    var matchedCountries = [];
    for (var c = 0; c < countryCounts.length; c += 1) {
      var cItem = countryCounts[c];
      var cScore = scoreField(queryNorm, queryCompact, cItem.country);
      if (cScore > 0) {
        matchedCountries.push({
          country: cItem.country,
          count: cItem.count,
          matchScore: cScore
        });
      }
    }
    matchedCountries.sort(function (a, b) {
      if (b.matchScore !== a.matchScore) {
        return b.matchScore - a.matchScore;
      }
      if (b.count !== a.count) {
        return b.count - a.count;
      }
      return a.country.localeCompare(b.country, 'en', { sensitivity: 'base' });
    });

    // 2. Match Departments
    var matchedDepartments = [];
    for (var d = 0; d < departmentCounts.length; d += 1) {
      var dItem = departmentCounts[d];
      var dScore = scoreField(queryNorm, queryCompact, dItem.department);
      if (dScore > 0) {
        matchedDepartments.push({
          department: dItem.department,
          count: dItem.count,
          matchScore: dScore
        });
      }
    }
    matchedDepartments.sort(function (a, b) {
      if (b.matchScore !== a.matchScore) {
        return b.matchScore - a.matchScore;
      }
      if (b.count !== a.count) {
        return b.count - a.count;
      }
      return a.department.localeCompare(b.department, 'en', { sensitivity: 'base' });
    });

    // 3. Match Category names once for fast artist category-scoring lookup
    var matchedCategories = [];
    for (var catIdx = 0; catIdx < categories.length; catIdx += 1) {
      var catName = categories[catIdx];
      var catScore = scoreField(queryNorm, queryCompact, catName);
      if (catScore >= 45) {
        matchedCategories.push({
          category: catName,
          matchScore: catScore
        });
      }
    }

    // 4. Match Artists across name, country, department, and matched category names
    var queryTokens = queryNorm.split(' ').filter(Boolean);
    var matchedArtists = [];

    for (var a = 0; a < allArtists.length; a += 1) {
      var artist = allArtists[a];

      var nameScore = scoreField(queryNorm, queryCompact, artist.name);
      var countryScore = scoreField(queryNorm, queryCompact, artist.country);
      var deptScore = scoreField(queryNorm, queryCompact, artist.department);

      var bestScore = Math.max(
        nameScore,
        countryScore * 0.78,
        deptScore * 0.78
      );
      var matchedBy = nameScore >= bestScore && nameScore > 0
        ? 'name'
        : countryScore >= deptScore && countryScore > 0
          ? 'country'
          : deptScore > 0
            ? 'department'
            : null;

      // Cross-field multi-token match (e.g. "usa cinema", "kr kpop", "bd sports")
      if (queryTokens.length > 1) {
        var combinedTarget = normalizeText(
          artist.name + ' ' + artist.country + ' ' + artist.department
        );
        var combinedCompact = compactText(combinedTarget);
        var crossHit = true;

        for (var qt = 0; qt < queryTokens.length; qt += 1) {
          var tok = queryTokens[qt];
          var tokCompact = compactText(tok);
          if (
            combinedTarget.indexOf(tok) === -1 &&
            (!tokCompact || combinedCompact.indexOf(tokCompact) === -1)
          ) {
            crossHit = false;
            break;
          }
        }

        if (crossHit && 75 > bestScore) {
          bestScore = 75;
          matchedBy = 'multi-field';
        }
      }

      // Category-name search boost (ranks top scorers in the matched category higher)
      if (matchedCategories.length > 0 && artist.scores) {
        for (var mc = 0; mc < matchedCategories.length; mc += 1) {
          var mcEntry = matchedCategories[mc];
          var artistCatScore = Number(artist.scores[mcEntry.category]) || 0;
          var weightedCatScore = mcEntry.matchScore * 0.62 + (artistCatScore / 100) * 18;
          if (weightedCatScore > bestScore) {
            bestScore = weightedCatScore;
            matchedBy = 'category:' + mcEntry.category;
          }
        }
      }

      if (bestScore > 0) {
        matchedArtists.push({
          artist: artist,
          matchScore: Math.round(bestScore * 100) / 100,
          matchedBy: matchedBy
        });
      }
    }

    matchedArtists.sort(function (a, b) {
      if (b.matchScore !== a.matchScore) {
        return b.matchScore - a.matchScore;
      }
      return a.artist.rank - b.artist.rank;
    });

    var artistsOut = matchedArtists.map(function (entry) {
      return Object.assign({}, entry.artist, {
        matchScore: entry.matchScore,
        matchedBy: entry.matchedBy
      });
    });

    if (limit > 0) {
      artistsOut = artistsOut.slice(0, limit);
      matchedCountries = matchedCountries.slice(0, limit);
      matchedDepartments = matchedDepartments.slice(0, limit);
    }

    return {
      artists: artistsOut,
      countries: matchedCountries,
      departments: matchedDepartments
    };
  }

  global.DivaSearch = {
    query: query
  };
})(window);

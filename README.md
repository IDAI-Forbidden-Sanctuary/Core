# DIVA INDEX

**Global Female Artist Encyclopedia & Quantitative Leaderboard**

**DIVA INDEX** is a 100% static, zero-hardcode, DOM-driven international archive profiling leading female artists across cinema, music, K-Pop, dance, and sport—evaluated across ten quantitative dimensions.

---

## Key Features

- **100% Static & Zero-Hardcode DOM Engine:** Powered purely by modular JSON files and client-side JavaScript—no backend server or database required.
- **5 Exploration Modes:**
  1. **Global Leaderboard:** Overall Top 200 ranked artists across all countries and departments.
  2. **Customize & Filter:** Two-step filtering by Country + Department (Top-20 view).
  3. **Browse by Country:** Unlimited country-specific leaderboards ordered by roster depth.
  4. **Browse by Department:** Unlimited department-specific leaderboards across all nations.
  5. **Browse by Category:** Unlimited rankings sorted by any single scoring dimension.
- **10-Dimension Auto-Scoring & Tie-Breakers:** Dynamically calculates arithmetic mean scores (`Out of 100`), assigns global/filtered ranks, and generates dynamic highlight badges (e.g., *Top 10 Global Popularity*).
- **Real-Time Age Validation (15–50):** Automatically computes current age from `dob` and filters entries strictly within the 15–50 age window.
- **5-Image Visual Architecture:** Displays 2 zero-crop thumbnails on leaderboard cards and a 3-column gallery inside the full-screen **Details View Modal** alongside a **2×5 score breakdown grid**.
- **Global Fuzzy Search & Sticky Pagination:** Instant cross-archive search with direct modal triggers and rank-based sticky pagination (20 entries per page).

---

## Project Architecture

```text
diva-index/
├── index.html               # Landing Page (Hero, Animated Stats, Featured Modes)
├── global.html              # Global Top 200 Leaderboard
├── customize.html           # 2-Step Country + Department Filter
├── countries.html           # Country Directory (Sorted by Member Count)
├── departments.html         # Department Directory (Sorted by Member Count)
├── categories.html          # 10 Scoring Dimensions Directory
├── leaderboard.html         # Universal Dynamic Leaderboard View
├── sitemap.xml              # SEO Sitemap
├── robots.txt               # Crawler Instructions
├── .nojekyll                # GitHub Pages Static Bypass
├── assets/
│   ├── css/
│   │   ├── style.css        # Editorial Dark Theme, Cards, Pagination & Footers
│   │   └── modal.css        # Full-Screen Details Modal & 2x5 Score Grid
│   ├── js/
│   │   ├── components.js    # Shared Navbar, Fuzzy Search UI & Dual Footer Injector
│   │   ├── engine.js        # JSON Loader, Age Validator, Auto-Scorer & Sorter
│   │   ├── search.js        # Global Fuzzy Search Engine
│   │   ├── home.js          # Landing Page Renderer & Count-Up Animations
│   │   ├── pages.js         # Selection Lists & Leaderboard Renderer
│   │   └── modal.js         # Details View Modal Controller
│   └── images/
│       ├── favicon.svg      # Brand Favicon
│       └── fallback.webp    # Broken Image Fallback
└── data/
    ├── countries.json       # Country-to-JSON Filename Manifest
    └── nations/             # Country-Specific Artist Archives
        ├── kr.json
        ├── bd.json
        └── us.json
```

---

## How to Add New Countries & Artists

1. **Create a Country JSON File:** Add a new JSON file inside `data/nations/` (e.g., `jp.json`) using the following structure (unsorted order is completely fine):

```json
[
  {
    "name": "Artist Name",
    "dob": "1998-05-14",
    "department": "Cinema & Drama",
    "images": [
      "https://cloud-storage-url.com",
      "https://cloud-storage-url.com",
      "https://cloud-storage-url.com",
      "https://cloud-storage-url.com",
      "https://cloud-storage-url.com"
    ],
    "scores": {
      "Performance & Craft": 94,
      "Facial Aesthetics": 96,
      "Fitness & Physique": 91,
      "Aura & Charisma": 95,
      "Fashion & Styling": 93,
      "Global Popularity": 92,
      "Visual Appeal & Expression": 95,
      "Persona & Grace": 94,
      "Cultural Influence": 90,
      "Versatility & Consistency": 92
    }
  }
]
```

2. **Register in Manifest:** Open `data/countries.json` and map the country name to its filename:

```json
{
  "South Korea": "kr.json",
  "Bangladesh": "bd.json",
  "United States": "us.json",
  "Japan": "jp.json"
}
```

---

## Deployment (GitHub Pages)

1. Push the repository to GitHub.
2. Go to **Settings → Pages**.
3. Select the `main` branch (`/root`) and click **Save**.
4. Your site will be live automatically with full subpath compatibility.

---

## Credits

- **Lead Architecture, UI & UX Collaboration:** RAYAAN TASNIM
- **Special Thanks:** IDAI Universe
- **Powered by:** Olympiad Edge

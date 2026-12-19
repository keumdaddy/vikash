# Household Chore Wheel

A modern, interactive **Household Chore Wheel** web application designed to help families, roommates, and households distribute daily and weekly chores fairly—and have fun doing it.

## Features

- **Dashboard**: At-a-glance totals (total, pending, overdue, completed chores), household fairness score, completion progress bar, member summaries, recently assigned timeline, and quick access to the wheel.
- **Interactive Spinning Wheel**:
  - High-DPI HTML5 Canvas wheel with colorful customizable palettes, bouncing pointer flapper, and rim lights.
  - Switch between **Spin for Member** (assign a chosen chore) and **Spin for Chore** (pick the next task).
  - Synthesized Web Audio API tick sounds, spin start, winner fanfare, and mute toggle.
  - Spin lock prevents accidental repeated spins while animating.
  - Keyboard shortcut (`Space`) to spin.
  - **Fairness Boost** toggle weights draws toward members with fewer chores/points, plus one-tap **exclude member** chips.
- **Household Member Management**: Add, edit, and delete members with unique colors and avatars, view live stats, and pause/include members in draws.
- **Chore Management**: Add, edit, and delete chores with name, description, category, difficulty (`Easy` / `Medium` / `Hard` point values), estimated time, assigned member, due date, and schedule (`Daily` / `Weekly` / `One-time`). Includes 8 default chores (washing dishes, sweeping, mopping, taking out garbage, cleaning bathrooms, doing laundry, cooking, cleaning rooms).
- **Chore Assignment & Tracking**:
  - Fair **Assign All** scheduler using difficulty-weighted load balancing and repeat avoidance.
  - Manual assignment dropdowns and single-chore fair random pick.
  - **Undo** stack for recent assignments and **Reset Assignments** with confirmation.
  - Mark tasks completed with confetti celebrations and automatic next-occurrence scheduling for recurring chores.
- **History & Statistics**:
  - Interactive **Weekly** and **Monthly** completion bar charts (SVG).
  - Member contribution **donut chart** and ranked breakdown table.
  - Category distribution chart and filterable assignment/completion activity log.
- **Settings & Persistence**:
  - Light and Dark mode.
  - Sound effects toggle, volume slider, and test button.
  - 5 customizable wheel color palettes or match-member-color mode.
  - Fairness algorithm selector (by difficulty points, by count, or pure random).
  - Pending & overdue chore notifications bell.
  - JSON backup **Export / Import** and **Reset All Data** with typed confirmation.
  - Automatic persistence via browser `localStorage`.

## Tech Stack

- **HTML5 / CSS3 / Vanilla JavaScript** (zero build step, modular component architecture)
- **HTML5 Canvas** for the high-DPI spinning wheel & confetti celebration engine
- **SVG** for crisp icons, weekly/monthly bar charts, and contribution donut chart
- **Web Audio API** for synthesized sound effects (no external audio assets)
- **localStorage** for persistent client-side storage

## Project Structure

```text
household-chore-wheel/
├── index.html              # App shell and module loader
├── .env.example            # Optional environment config placeholders
├── .gitignore
├── README.md
├── css/
│   ├── tokens.css          # Design tokens, light & dark theme variables
│   ├── base.css            # Reset, typography, utilities, animations
│   ├── layout.css          # Sidebar, topbar, mobile nav, responsive grids
│   └── components.css      # Cards, buttons, wheel stage, forms, charts, modals
└── js/
    ├── config.js           # Default members, 8 starter chores, palettes, categories
    ├── utils/
    │   ├── helpers.js      # Validation, dates, escaping, crypto random
    │   ├── sound.js        # Web Audio API sound effects
    │   └── confetti.js     # Lightweight Canvas confetti burst
    ├── state/
    │   ├── store.js        # Reactive localStorage store, CRUD, undo, backups
    │   └── fairness.js     # Fairness score, weighted draw & balanced assign-all
    ├── components/
    │   ├── ui.js           # Icons, avatars, badges, modals, toasts, empty states
    │   ├── charts.js       # Reusable SVG bar & donut charts
    │   └── wheel.js        # High-DPI Canvas spinning wheel with tick physics
    ├── pages/
    │   ├── dashboard.js    # Home / Dashboard
    │   ├── wheelPage.js    # Spin the Wheel
    │   ├── chores.js       # Manage Chores
    │   ├── members.js      # Household Members
    │   ├── assignments.js  # Current Assignments & History
    │   ├── stats.js        # Weekly/Monthly Statistics & Log
    │   └── settings.js     # Theme, Sound, Palettes, Backup & Reset
    └── app.js              # Hash router, theme sync, notifications, bootstrap
```

## Getting Started

Because this application uses zero external build dependencies, you can run it immediately:

### Option 1: Open directly in your browser
Double-click `index.html` (or open it in Chrome, Edge, Firefox, or Safari). All classic scripts load in order so it works directly over `file://`.

### Option 2: Run with a local static server
```bash
# Using Python
python -m http.server 8080

# Or using Node.js
npx serve .
```
Then visit `http://localhost:8080`.

### Environment Variables
Copy `.env.example` to `.env` if you decide to connect a backend sync service in the future. No environment variables or API keys are required to run the app locally.

## Deployment (GitHub Pages)

1. Go to your repository **Settings → Pages**.
2. Under **Build and deployment**, select **Deploy from a branch**.
3. Choose the `main` branch and `/ (root)` folder, then click **Save**.
4. Your app will be live in about a minute!

## License

MIT

# NØVA

**Make every day count.**

A private, offline-first personal lifestyle Progressive Web App combining:

- **Expense Tracker** — Track spending in INR (₹) or other currencies with 12 default categories, custom categories (with safe reassignment), payment methods, search/filters, monthly budgets, and undoable deletes.
- **Habit Tracker** — Daily, weekday, weekly-target, and custom-interval habits with accessible checkboxes, streak calculations from real history, pause/archive, completion celebrations, and an interactive calendar heatmap.
- **Daily To-Do Planner** — Strictly separate from habits, with one logical list per local calendar date (`YYYY-MM-DD`), priority labels, drag-and-drop plus keyboard-friendly reordering, rescheduling, and undoable deletes.
- **Interactive Visual Analytics** — Recharts spending & habit charts, range presets + custom ranges, derived insights, empty states, and accessible tabular views.
- **Accessibility & Personalization** — Dark aurora & soft-lavender Light themes, **Comfort Mode** (larger text/controls, higher opacity & contrast, calmer visuals), WCAG-minded focus states, and `prefers-reduced-motion` support.
- **Local-first & Private** — All data persists in browser **IndexedDB** (Dexie), with Zod-validated JSON backup/restore and CSV export. Locally bundled fonts and PWA service worker keep core features working offline.

## Quick Start

```bash
npm install
npm run dev
```

## Production Build & PWA Preview

Offline caching and installability are enabled in production builds:

```bash
npm run build
npm run preview
```

Open the local URL printed by Vite (typically `http://localhost:4173`).

## Checks

```bash
npx tsc -b
npm run lint
```

## Installing on macOS / Mobile

Once running via `npm run build && npm run preview` (or hosted over HTTPS):

- **Chrome / Edge**: Click the **Install** icon in the address bar → **Install**.
- **Safari (macOS Sonoma+)**: **File → Add to Dock…** → **Add**.
- **iOS / Android**: Open in Safari/Chrome and choose **Add to Home Screen** / **Install app**.

## Tech Stack

React 19 · TypeScript · Vite · Tailwind CSS · Framer Motion · Recharts · Lucide React · React Router · Zustand · Dexie (IndexedDB) · React Hook Form · Zod · date-fns · vite-plugin-pwa

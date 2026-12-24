# World Clock Meeting Planner

A lightweight, static web app inspired by [timeanddate.com's World Clock Meeting Planner](https://www.timeanddate.com/worldclock/meeting.html), with first-class support for **named timezone presets** and **curated dropdown city/timezone lists**.

## Features

- **Two-step planner flow**: Pick a date and locations (or load a preset), then click **Show Timetable** to compare a color-coded 24-hour matrix.
- **Accurate IANA & DST calculations**: Handles Daylight Saving Time transitions (including 23-hour and 25-hour days), half/quarter-hour offsets, weekends, and date rollovers directly in the browser.
- **Named timezone presets**: Save, load, reorder, duplicate, and manage groups of locations in one click.
- **Curated dropdown cities**: Control exactly which cities or raw IANA timezones appear in the location dropdown menus.
- **Meeting details & export**: Click any row in the timetable to copy a plain-text summary or download an `.ics` calendar invite.
- **Local persistence & backup**: Settings and presets save automatically to `localStorage` with JSON export/import and reset support.
- **Dark mode by default**: Uses Inter as the base font with a light/dark theme toggle in the header.

## Local Development

```bash
npm install
npm run dev
```

## Testing & Production Build

```bash
npm test
npm run build
```

## GitHub Pages Deployment

The included workflow at `.github/workflows/deploy.yml` runs tests, builds `dist/`, and publishes automatically to GitHub Pages on pushes to `main`.

In your repository settings, go to **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.

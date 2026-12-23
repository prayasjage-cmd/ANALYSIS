---
name: "BGMI Analyst HQ"
description: "High-precision dark esports analytics design system for competitive BGMI match review, team tracking, and tactical intelligence."
---

## Overview

BGMI Analyst HQ is a desktop-first, local-first competitive intelligence workspace built for Battlegrounds Mobile India (BGMI) esports analysts, coaches, and performance directors. The interface embodies **Corporate / Modern** analytical precision: deep charcoal and near-black tonal surfaces, crisp hairline borders, restrained elevation, and high-legibility `Inter` typography paired with `Source Code Pro` for tabular telemetry. Every design choice prioritizes scannability, data density without clutter, and zero decorative distraction—avoiding gaming clichés, neon glows, gradients, and unnecessary motion.

## Colors

The palette is built for sustained dark-mode analytical sessions. Deep charcoal surfaces (`#0B0E13` through `#32353A`) establish clear spatial hierarchy without pure `#000000` halation. **Electric Blue** (`#2563EB` as `primary-container`, paired with `#B4C5FF` `primary` for interactive text/icons) anchors primary actions and active navigation states, while **Subtle Cyan** (`#4CD7F6` `secondary`) highlights comparative series and secondary telemetry.

- **Primary & Primary Container:** Electric blue (`#2563EB`) drives primary CTAs ("Create Match Analysis") and active chart/nav indicators; `#B4C5FF` provides accessible interactive text and icon contrast on dark surfaces.
- **Secondary:** Subtle cyan (`#4CD7F6`) distinguishes secondary comparison series, tactical callouts, and trend highlights.
- **Surfaces:** Tonal layering steps outward from `surface-container-lowest` (`#0B0E13` sidebar/shell) to `surface` (`#101418` workspace ground), `surface-container-low` (`#191C21` standard cards), and `surface-container` (`#1D2025` elevated panels and table headers).
- **Status:** Semantic `success` (`#4EDEA3`), `warning` (`#FFB95F`), and `error` (`#FFB3AD`) are reserved strictly for placement outcomes, form states, and trend deltas.

```yaml
colors:
  primary: "#B4C5FF"
  on-primary: "#002A78"
  primary-container: "#2563EB"
  on-primary-container: "#EEEFFF"
  secondary: "#4CD7F6"
  on-secondary: "#003640"
  secondary-container: "#03B5D3"
  on-secondary-container: "#00424E"
  tertiary: "#FFB596"
  on-tertiary: "#581E00"
  tertiary-container: "#BC4800"
  on-tertiary-container: "#FFEDE6"
  error: "#FFB3AD"
  on-error: "#68000A"
  error-container: "#930013"
  on-error-container: "#FFDAD7"
  background: "#101418"
  on-background: "#E1E2E9"
  surface: "#101418"
  surface-dim: "#101418"
  surface-bright: "#36393F"
  surface-container-lowest: "#0B0E13"
  surface-container-low: "#191C21"
  surface-container: "#1D2025"
  surface-container-high: "#272A2F"
  surface-container-highest: "#32353A"
  on-surface: "#E1E2E9"
  surface-variant: "#434655"
  on-surface-variant: "#C3C6D7"
  outline: "#8D90A0"
  outline-variant: "#434655"
  inverse-surface: "#E1E2E9"
  inverse-on-surface: "#2E3036"
  inverse-primary: "#0053DB"
  shadow: "#000000"
  scrim: "#000000"
  success: "#4EDEA3"
  on-success: "#003824"
  success-container: "#005236"
  on-success-container: "#6FFBBE"
  warning: "#FFB95F"
  on-warning: "#472A00"
  warning-container: "#653E00"
  on-warning-container: "#FFDDB8"
```

## Typography

**Inter** is used across all UI headings, navigation, labels, and body copy for its crisp geometric clarity at dense dashboard sizes. **Source Code Pro** is used for match identifiers, timestamps, tactical coordinates, and monospace code/telemetry tags. All numeric KPIs, table cells, and chart axis values use `tabular-nums` so columns align vertically.

```yaml
typography:
  display-lg:
    fontFamily: "Inter"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.15px
  title-md:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.4px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Designed for a **1440px-wide desktop viewport** with a persistent application shell:
- **Left Sidebar:** Fixed `240px` width on `surface-container-lowest` (`#0B0E13`) with a `1px` right border (`outline-variant`).
- **Top Navigation Bar:** `64px` height, sticky at the top of the workspace column, displaying current page title, global search, notification trigger, and analyst profile.
- **Main Content Workspace:** 12-column fluid CSS Grid inside a padded workspace (`24px` page padding, `16px`–`24px` card gutters) built on a strict `4px` / `8px` spacing scale.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on **tonal surface stepping** paired with **1px low-contrast outlines** (`outline-variant` `#434655`) rather than heavy drop shadows or glassmorphism. Cards sit on `surface-container-low` (`#191C21`) against the `surface` (`#101418`) workspace background, and step up to `surface-container` (`#1D2025`) on hover or for nested headers. Backdrop blur, neon outer glows, and multi-stop decorative gradients are strictly avoided.

## Shapes

Technical, restrained corner radii keep data tables, KPI cards, and action buttons crisp and structured.

```yaml
rounded:
  sm: 4px
  DEFAULT: 6px
  md: 8px
  lg: 12px
  xl: 16px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are immediate and functional (`100ms`–`180ms`), limited to background, border-color, and opacity changes on interactive rows, navigation items, and buttons. No ambient looping animations, pulsing indicators, or layout-shifting transitions are used.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

Copy is direct, analytical, and free of marketing fluff.
- **Capitalisation:** Sentence case for section headings, table headers, and button labels; Title Case for proper nouns (tournament names, map names like Erangel/Miramar/Sanhok, and navigation items).
- **Terminology:** Use consistent esports analyst terms: *Match*, *Placement*, *Kills*, *Points*, *WWCD* (Winner Winner Chicken Dinner), *Rotation*, *Drop Spot*.
- **Button & Action Labels:** Action-oriented verb phrases (*Create Match Analysis*, *Add Tournament*, *Add Team*, *Open Tactical Map*).
- **Data Integrity:** All sample metrics, team names, and match records are clearly illustrative sample data for UI demonstration.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Searchbar** → `@components/searchbar.html` — `searchbar-standard`, `searchbar-with-suggestions`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`

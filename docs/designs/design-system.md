---
name: "KidPlanner"
description: "Clear blue household task and allowance design system for parents, kids, and teenagers."
---

## Overview

KidPlanner is a family task and allowance PWA designed to feel equally welcoming to parents, younger children, and teenagers. The system pairs crisp sky-tinted paper surfaces with a clear blue primary and warm amber accents. Every screen prioritizes clarity, clear role separation, and calm tactile structure across mobile phones and desktop browsers.

## Colors

The palette uses a crisp sky-tinted surface (`#F7F9FB`) paired with a Clear Blue primary (`#0057C0` / `#1D6FE8`) for focus, planning clarity, and trust, and Warm Amber (`#855300` / `#FEA619`) as a sparing highlight for pending approvals, invites, and key moments.

- **Primary & Primary Container:** Clear blue anchors primary actions, verified states, and completed tasks.
- **Secondary & Secondary Container:** Warm amber signals pending states, invites, and highlights without competing with primary actions.
- **Surfaces:** Crisp neutral tones step cleanly from `surface` (`#F7F9FB`) to `surface-container-low` (`#F2F4F6`) and `surface-container-lowest` (`#FFFFFF`) for elevated cards.

```yaml
colors:
  accent: "#1D6FE8"
  success: "#1F6E43"
  warning: "#B16400"
  light:
    primary: "#0057C0"
    on-primary: "#FFFFFF"
    primary-container: "#1D6FE8"
    on-primary-container: "#FDFBFF"
    secondary: "#855300"
    on-secondary: "#FFFFFF"
    secondary-container: "#FEA619"
    on-secondary-container: "#684000"
    tertiary: "#9B4000"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#C25200"
    on-tertiary-container: "#FFFBFF"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F7F9FB"
    on-background: "#191C1E"
    surface: "#F7F9FB"
    surface-dim: "#D8DADC"
    surface-bright: "#F7F9FB"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F2F4F6"
    surface-container: "#ECEEF0"
    surface-container-high: "#E6E8EA"
    surface-container-highest: "#E0E3E5"
    on-surface: "#191C1E"
    surface-variant: "#DEE2F3"
    on-surface-variant: "#424754"
    outline: "#727785"
    outline-variant: "#C2C6D6"
    inverse-surface: "#2D3133"
    inverse-on-surface: "#EFF1F3"
    inverse-primary: "#AEC6FF"
  dark:
    primary: "#AEC6FF"
    on-primary: "#002E6C"
    primary-container: "#1D6FE8"
    on-primary-container: "#FDFBFF"
    secondary: "#FFB95F"
    on-secondary: "#472A00"
    secondary-container: "#EE9800"
    on-secondary-container: "#5B3800"
    tertiary: "#FFB692"
    on-tertiary: "#552000"
    tertiary-container: "#C25200"
    on-tertiary-container: "#FFFBFF"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#101415"
    on-background: "#E0E3E5"
    surface: "#101415"
    surface-dim: "#101415"
    surface-bright: "#363A3B"
    surface-container-lowest: "#0B0F10"
    surface-container-low: "#191C1E"
    surface-container: "#1D2022"
    surface-container-high: "#272A2C"
    surface-container-highest: "#323537"
    on-surface: "#E0E3E5"
    surface-variant: "#424754"
    on-surface-variant: "#C2C6D6"
    outline: "#8C90A0"
    outline-variant: "#424754"
    inverse-surface: "#E0E3E5"
    inverse-on-surface: "#2D3133"
    inverse-primary: "#0059C5"
```

## Typography

**Bricolage Grotesque** brings friendly, distinctive character to headings without feeling juvenile. **Plus Jakarta Sans** handles body copy, form labels, and navigation with crisp legibility across small mobile screens. **IBM Plex Mono** renders shareable group codes, child login codes, and 6-digit OTPs with unambiguous character shapes.

```yaml
typography:
  display-lg:
    fontFamily: "Bricolage Grotesque"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 50px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Bricolage Grotesque"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Bricolage Grotesque"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.5px
  headline-lg-mobile:
    fontFamily: "Bricolage Grotesque"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Bricolage Grotesque"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.25px
  title-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.25px
  mono-lg:
    fontFamily: "IBM Plex Mono"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 1.5px
  mono-md:
    fontFamily: "IBM Plex Mono"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0.5px
```

## Layout & Spacing

The layout uses a **Fluid Grid** on mobile (`390px`, `16px` page margins, single-column stack) and a **Fixed-Max-Width Grid** on desktop (`1280px`, max `1120px` content container, `24px` page margins, 12-column grid with `24px` gutters). A consistent `4px` / `8px` spacing scale keeps form fields, card internals, and section gaps distinct.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on **tonal surface layering** paired with crisp `1px` ghost borders (`outline-variant` at low opacity) and soft, diffused ambient shadows on primary cards. Avoid heavy drop shadows or harsh dark borders.

## Shapes

AllowanceLab uses a **pill-forward** shape language: primary and secondary buttons, segmented toggles, and status badges use full pill radii (`9999px`), while cards use generous `20px` corners and form inputs / code boxes use `12px` corners.

```yaml
rounded:
  sm: 6px
  DEFAULT: 12px
  md: 12px
  lg: 16px
  xl: 20px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp and responsive. Button presses and toggle switches resolve in `100ms`, while dialogs and step transitions enter smoothly over `250ms` with a decelerating curve. Honour `prefers-reduced-motion` and animate only `transform`, `opacity`, and color.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 250ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Warm, practical, and respectful — never condescending to kids or overly corporate to parents.
- **Capitalisation:** Sentence case for headings, buttons, and labels ("Create a group", "Join with code").
- **Terminology:** Use "Group" (for the family/household), "Admin" or "Parent", "Child" or "Kid", "Period" (`daily`, `weekly`, `monthly`), and "Reward" (in real money, e.g. `$20.00` with `tabular-nums`).
- **Button labels:** Verb-led and specific ("Continue with Google", "Send 6-digit code", "Enter family group", "Copy invite code").

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`

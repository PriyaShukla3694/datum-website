# DATUM — GLA University Data Science Club (2026)

Interactive 3D WebGL web experience for **DATUM**, the student Data Science Club at GLA University, Mathura. Built around a cohesive dot-matrix stipple visual language using Next.js App Router, Three.js, custom GLSL shaders, and second-order spring physics.

---

## Routes & 3D Scenes

### `/` — Orbital Home (`OrbitalCanvas.tsx`)
Scroll-snapped six-chapter orbital overview featuring a dual-theme dot-matrix Earth, four revolving artificial satellites, and Earth's natural Moon (`LUNA`):
- **00 · Earth** — Full constellation overview with 4-stage HUD hover callouts on every orbiting body.
- **01 · Our Universe (`SAT-01`)** — Morphs into a 3D Neural Network graph.
- **02 · Club Metrics (`SAT-02`)** — Morphs into a 3D Gaussian probability surface.
- **03 · Events & Builds (`SAT-03`)** — Morphs into a 3D Tensor lattice cube.
- **04 · Placed Seniors (`LUNA`)** — Tracks the cratered Moon and morphs it into a dot-matrix Apollo astronaut planting the DATUM flag.
- **05 · Community & Join (`SAT-04`)** — Dynamically samples `/public/datum.png` into a 9,000-particle DATUM emblem.

### `/team` — Council & Squads (`TeamOrbitalCanvas.tsx`)
- **Planetary Mode:** Ringed exoplanet orbited by five cratered moons (`Tech`, `Event Management`, `Media & Video`, `Design`, `PR`).
- **Bidirectional Hold-to-Bloom:** Press and hold the planet to unfold it into a full-viewport 3D **Leadership Hierarchy Tree** (President, Vice President, General Manager + 5 morphed squad emblems). Hold anywhere in tree mode to collapse back into orbit.
- **Live Orbital Chase Camera:** Selecting any squad transitions back into orbital motion and rides alongside that orbiting moon while the ringed planet and sibling squads continue drifting behind it.

### `/seniors` — Placed Seniors (`SeniorsLunarCanvas.tsx`)
- **Lunar Orbit → Surface Descent:** Scrolling unfolds the cratered Moon into an 18,000-dot rolling lunar ridge beneath Earthrise.
- **12 Posed Apollo A7L Astronauts:** Each senior is rendered via area-weighted procedural surface sampling (~9,000 normal-lit dots per suit on desktop) over depth-only occlusion hulls, featuring mirrored gold visor reflections and distinct group-photo poses.
- **Focus Dossier:** Hover any astronaut to decode their name and company; click to zoom in with their editorial profile, portrait plate, and LinkedIn link.

### `/projects` & `/career-planner`
- **Projects:** Searchable archive with dot-matrix covers and project detail inspection.
- **Career Planner:** Multi-step interactive track recommendation quiz with an SVG orbital radar.

---

## Technical Highlights

- **Custom GLSL Stipple Shaders:** Directional sunlight, Fresnel rim separation, cursor wake repulsion, and mirrored gold visor reflection math with full Dark & Light mode parity (`ThemeProvider.tsx`).
- **Spring Physics (`lib/motion.ts`):** Sub-stepped 2nd-order springs (`stepSpring`, `stepSpringVec3`) and frame-rate independent exponential damping (`damp`, `dampVec3`) so motion feels identical across 60Hz and 144Hz displays.
- **Browser History Sync:** Every orbital chapter (`/#universe`), team state (`/team?mode=tree`, `/team?mode=team&squad=...`), and lunar view (`/seniors?view=surface`, `/seniors?view=focus&senior=...`) syncs with `window.history.pushState` so Chrome Back/Forward buttons step cleanly without reloading WebGL.
- **Bidirectional Cross-Route Flights:** Navigating between `/` and `/team` or `/seniors` triggers continuous orbital camera glides back to Earth.
- **Accessibility:** Honors `prefers-reduced-motion` across all Three.js loops, spring transitions, and HUD animations.

---

## Tech Stack

- **Framework:** Next.js (App Router), React, TypeScript
- **3D & Shaders:** Three.js, custom GLSL vertex/fragment shaders
- **Styling & Icons:** Tailwind CSS, Lucide React
- **Typography:** Bricolage Grotesque, Plus Jakarta Sans, JetBrains Mono

---

## Project Structure

```text
├── app/
│   ├── page.tsx                 # Orbital Home (Chapters 00–05)
│   ├── layout.tsx               # Root layout, fonts, ThemeProvider
│   ├── globals.css              # Theme CSS tokens, HUD animations, typography
│   ├── team/page.tsx            # Council exoplanet, Hierarchy Tree & squad roster
│   ├── seniors/page.tsx         # Lunar descent & 12-astronaut placed seniors dossier
│   ├── projects/page.tsx        # Searchable project archive
│   └── career-planner/page.tsx  # Interactive track finder
├── components/
│   ├── OrbitalCanvas.tsx        # Home WebGL stage (Earth, 4 satellites, Moon)
│   ├── TeamOrbitalCanvas.tsx    # Team WebGL stage (Exoplanet, 5 moons, Tree, Chase Cam)
│   ├── SeniorsLunarCanvas.tsx   # Lunar WebGL stage (Moon morph + 12 Apollo astronauts)
│   ├── SiteHeader.tsx           # Persistent navigation & theme toggle
│   ├── SubpageShell.tsx         # Shared layout wrapper for subpages
│   ├── ThemeProvider.tsx        # Dark / Light mode context
│   ├── ChapterRail.tsx          # Right-edge chapter progress rail
│   ├── DatumMark.tsx            # Club mark component
│   └── BiotixUI.tsx             # Interactive button components
├── lib/
│   ├── motion.ts                # Spring physics, exponential damping, easing helpers
│   ├── teamData.ts              # Leadership council, co-heads & squad rosters
│   └── seniorsData.ts           # 12 placed alumni profiles, poses & stage coordinates
└── public/
    ├── datum.png                # Source emblem sampled into Chapter 05 particles
    └── seniors/                 # Optional senior portrait photos (referenced in seniorsData.ts)
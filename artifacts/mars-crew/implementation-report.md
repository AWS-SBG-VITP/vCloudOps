# Mars Crew Experience — Batch 1

## Implemented

Built independent Core, Cloud, and App Development chapters with separate editorial compositions and GSAP timelines. Preserved the approved carbon, cream, Mars red, gunmetal, and metallic grey palette. Added reusable, lightweight SVG artwork for Core orbital and compass motifs, Cloud infrastructure connections, and App Development wireframes and interface details.

Core gives President Aditya Katare the largest portrait and Vice President Aryan Khade the next largest, then reveals the four supporting members in pairs. Cloud places Mrugesh Kulkarni centrally with equal side portraits and reveals each member as its network connection arrives. App Development assembles the phone frames and reveals Sanskar Dhonde before Sara Tamboli and Arnav Agarwal. Desktop chapters pin for tuned scroll ranges of 160–175svh; mobile uses a natural vertical flow with vertically stacked phones. All timelines scrub reversibly and preserve a completed-composition interval.

The chapter uses 4:5 WebP frames generated from the provided original photos with per-person crop settings. No portraits were generated, beautified, or sent to an external service. Sanskar now uses his framed original photo so his hair remains fully visible inside the phone screen. The original rocket entrance and airlock handoff remain unchanged. The existing `TeamSection` roster was not modified.

## Roster reconciliation notes

The existing 11-domain roster check is retained as a regression check only. The chapter uses the explicitly confirmed assignments for this batch.

- Core chapter members: Aditya Katare, Aryan Khade, Sarthak Gapate, Ruturaj (surname not supplied), Mayank Anand, and Aryan Durgude. The existing roster lists only Aditya and Aryan Khade under Core and lists Aryan Durgude under Multimedia as Head; this chapter uses Creative Director.
- Cloud chapter members: Mrugesh Kulkarni, Prayag Lohakare, and Pruthvi Gangapure. The current roster instead lists Mrugesh, Anup Dubey, and Pranav Amdekar.
- App Development chapter members: Sanskar Dhonde, Sara Tamboli, and Arnav Agarwal. The current roster additionally lists Srushti Saner.

Reconcile these differences when the updated 15-domain roster is provided in a later phase.

## Validation

- `npm.cmd run build` — passed.
- Targeted Oxlint on the changed React, roster, asset preparation, and visual-check scripts — passed.
- `npm.cmd run roster:check` — passed: 33 members across the unchanged 11 domains.
- Headless Chromium visual validation — passed at 1918×904, 1440×900, 768×1024, and 390×844. The landing, airlock, camera approach, and handoff were checked on desktop and mobile. The check confirmed loaded terrain and portraits, no horizontal overflow, completed member reveals, staggered Core leadership reveal, reversible scrolling, reduced-motion visibility, and zero browser runtime errors.
- Rendered screenshots were reviewed for typography, portrait scale, title clearance, graphic balance, and mobile stacking. App title width and portrait framing were refined after review.

## Review artifacts

- Framed portrait contact sheets: `contact-framed-light.webp`, `contact-framed-dark.webp`.
- Reference viewport: `core-reference.webp`, `cloud-reference.webp`, `app-reference.webp`.
- Desktop: `core-desktop.webp`, `cloud-desktop.webp`, `app-desktop.webp`.
- Tablet: `core-tablet.webp`, `cloud-tablet.webp`, `app-tablet.webp`.
- Mobile completed scroll states: `core-mobile.webp`, `cloud-mobile.webp`, `app-mobile.webp`.
- Mobile chapter entrances: `core-mobile-entry.webp`, `cloud-mobile-entry.webp`, `app-mobile-entry.webp`.
- Rocket transition frames: `transition-reference-*.webp`, `transition-desktop-*.webp`, and `transition-mobile-*.webp`.
- Reduced motion: `core-mobile-reduced-motion.webp`.
- Machine-readable results: `visual-check-results.json`.
- Repeatable visual validation: `scripts/visual-check-mars-crew.mjs`.

## Scope

Only the first three Mars chapters are implemented. The other 12 domain chapters remain unbuilt.

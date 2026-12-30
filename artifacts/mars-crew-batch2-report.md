# Mars Crew Batch 2

## Implemented

- Added independent Operations, Publicity & Outreach, and AI/ML chapter compositions with separate palettes, artwork and member sequences.
- Added original reusable SVG illustrations for mission planning, campaign/broadcast motifs, and neural-network/pixel motifs.
- Added 13 framed WebP portraits generated from the supplied original files. Original PNG and HEIC sources are retained under `src/planets/mars/assets/crew/source/`; the displayed frames use responsive object positioning and per-photo scale values.
- Kept motion reversible and driven by GSAP ScrollTrigger progress. Operations uses a concave member rail, P&O uses a scroll-driven ribbon and album rail, and AI/ML uses a bent gallery sequence.
- Refined the rocket approach to dim the cabin progressively and hand off to the cabin interior without adding a corridor zoom.
- Left the existing TeamSection roster untouched. The new chapter roster is separate.

## New chapter roster

- **Operations:** Aditi Kadlag (Head); Varad Nangare, Vipul Bangar, Aryaan Antarkar (Co-Heads).
- **Publicity & Outreach:** Shubham Jadhav (Head); Tejas Moghe, Viral Dhengle, Ansh Gurudatta, Saurav (Co-Heads).
- **AI/ML:** Raghav Kumar (Head); Raghav Deo, Anand Nair, Aditya Bhujbal (Co-Heads).

The extra Raghu-operation portrait was not assigned to this roster and was not imported. Saurav and Ansh’s HEIC sources were decoded locally before WebP conversion; no portrait was regenerated or appearance-retouched.

## Validation

- Production build: passed.
- Repository lint: passed with existing warnings in unrelated files; focused Mars lint: passed with no warnings.
- Existing roster regression check: passed, 33 members across 11 domains. The new chapter data is intentionally not folded into that legacy roster check.
- Browser visual review: desktop chapter screenshots and rocket transition screenshots were captured. Mobile chapter screenshots were reviewed at 390 × 844. Responsive overflow checks passed at 320, 360, 390, 430, 768 and 1024 CSS pixels.

## Screenshots and contact sheet

- [Operations, desktop](mars-desktop-operations-final.webp)
- [Publicity & Outreach, desktop](mars-desktop-pno-final.webp)
- [AI/ML, desktop](mars-desktop-aiml-final.webp)
- [Operations, mobile](mars-mobile-operations-final.webp)
- [Publicity & Outreach, mobile](mars-mobile-pno-final.webp)
- [AI/ML, mobile](mars-mobile-aiml-final.webp)
- [Rocket approach, desktop](mars-gateway-approach-desktop.webp)
- [Rocket cabin handoff, desktop](mars-gateway-handoff-desktop.webp)
- [Rocket approach, mobile](mars-gateway-approach-mobile.webp)
- [Rocket cabin handoff, mobile](mars-gateway-handoff-mobile.webp)
- [13-photo contact sheet](mars-batch2-contact-sheet.webp)

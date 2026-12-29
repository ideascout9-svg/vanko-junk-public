# VANKO JUNK — website + quote system

Static site, no backend, no paid services, **no photos anywhere** (owner verdict 2026-12-29 — all stock/AI imagery deleted; the only images ever shown are the customer's own uploads on the quote page). Live: https://vanko-junk-site.vercel.app/

- `index.html` — simple home page: SVG logo, headline, flat-price ticket, how it works, one "Get my quote" button, city marquee, animated Menu dropdown (Home / Get a quote / Prices / Email us).
- `quote.html` — customer quote builder: fancy category **dropdown** (Furniture / Mattresses & beds / Appliances / Boxes & bags / Renovation & yard / Cleanout, each with a selected-count badge, keyboard + aria support), photo upload with clarity check, access fields, hazard screen. Clear photo + complete selection/access + no manual-review or hazardous items = firm price instantly on screen; otherwise estimate range / manual review. Booking opens a prefilled email to vankojunk@gmail.com (customer attaches photos).
- `tool.html` — owner-only quote tool (noindex): item weight-range database, disposal routing (United Boulevard / Regional Recycling / Burnaby Blacktop), costs, loss guard, on-site checklist with priced extras, receipt generator, copy-ready customer message. localStorage only.
- `logo.svg` — standalone vector logo lockup (dark square, RGB-gradient VJ mark, VANKO JUNK! wordmark). Site theme: dark premium base with animated flowing RGB gradient accents (logo glow, headline, CTA, price ticket, dropdowns, marquee); `prefers-reduced-motion` stops the animation. `favicon.svg` — the mark alone. Same inline SVG mark in every page header/footer.
- `.claude/skills/design-taste-frontend/` — vendored design skill from github.com/Leonxlnx/taste-skill (MIT; upstream Stop hook that executed a script was stripped on audit, no scripts vendored or run).

Prices: $99 single / $199 small (≤6) / $349 medium (≤12) / $499 full, mattress +$39, stairs $25/floor small, $50/floor medium/full, flat prices (no GST while small supplier under $30k), beat a lower written quote by 10%.
No home address anywhere — service-area business, Metro Vancouver.

# VANKO JUNK — website + quote system

Static site, no backend, no paid services. Live: https://vanko-junk-site.vercel.app/

- `index.html` — simple home page. No photos. Wordmark, headline, flat prices, how it works, one "Get my quote" button.
- `quote.html` — customer quote builder: category tabs (Furniture / Mattresses & beds / Appliances / Boxes & bags / Renovation & yard / Cleanout), photo upload with clarity check, access fields, hazard screen. Clear photo + complete selection/access + no manual-review or hazardous items = firm price instantly on screen; otherwise estimate range / manual review. Booking opens a prefilled email to vankojunk@gmail.com (customer attaches photos).
- `tool.html` — owner-only quote tool (noindex): item weight-range database, disposal routing (United Boulevard / Regional Recycling / Burnaby Blacktop), costs, loss guard, on-site checklist with priced extras, receipt generator, copy-ready customer message. localStorage only.
- `.claude/skills/design-taste-frontend/` — vendored design skill from github.com/Leonxlnx/taste-skill (MIT; upstream Stop hook that executed a script was stripped on audit, no scripts vendored or run).
- `assets/` — legacy brand/stock files, no longer referenced by the public pages.

Prices: $99 single / $199 small (≤6) / $349 medium (≤12) / $499 full, mattress +$39, stairs +$25/floor, plus GST, beat a lower written quote by 10%.
No home address anywhere — service-area business, Metro Vancouver.

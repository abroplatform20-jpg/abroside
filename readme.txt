ABRO WEBSITE — PILOT-FOCUSED UPDATE
===================================

Identity
-------
ABRO — Social Innovation and Digital Enterprise Platform
Tagline: Digital Solutions and Enterprise for Social Impact

Purpose of this update
----------------------
This update makes ABRO's first practical pilot the central story of the website.
The proposed 90-day pilot target is:
- 3 Mekelle institutions (manufacturing, producer/service, and retail)
- At least 30 staff trained
- At least 30 implemented digital improvements (one per participant)
- Each participant identifies one social-innovation or collaboration opportunity

These are stated as targets, not completed results. The page invites potential
pilot partners and describes the working process:
Understand → Train → Apply → Measure.

Files
-----
- index.html: refreshed hero, pilot section, animated text ribbon, and updated identity
- styles.css: bright, business-oriented visual refresh, responsive layout, CSS text motion
- founder.jpg: founder portrait in the Who We Are section
- icon.svg and manifest.webmanifest: browser/PWA identity assets
- app.js, config.js, service_requests_setup.sql: preserved from the supplied source files

Deployment
---------
1. Back up the currently deployed website.
2. Upload all files in this package to the same website root folder.
3. Keep founder.jpg, icon.svg, manifest.webmanifest, app.js, config.js, and
   service_requests_setup.sql in the root alongside index.html and styles.css.
4. Do not expose any Supabase service-role or secret key in client files.
   The supplied config.js contains the browser publishable key; database access
   must remain protected by Supabase Row Level Security and policies.
5. Check the homepage, pilot section, mobile navigation, idea submission,
   service enquiry, partnership form, and administrator login after deployment.

The moving ribbon is real HTML text animated with CSS. It is not an image,
video, or external animation asset.

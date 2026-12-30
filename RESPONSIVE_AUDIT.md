# Responsive verification • offline-development

## Clinician panel, 2026-12-29

The patient and clinician pages share the workspace margins, collapsible navigation, notification controls and filters. The clinician overview shows seven Tehran dates and the next scheduled appointment on an empty day. The mobile navigation keeps five primary destinations visible and exposes the other sections through «بیشتر».

The Chrome flow in `frontend/tests/browser.mjs` now checks day selection, opening a session, mobile navigation, the patient record tabs and the return to search. The 29-size matrix covers the overview and nine clinician sections. Additional synthetic Chrome checks exercised a three-appointment day, opening the selected online and in-person entries, bringing today into view on the mobile calendar, returning keyboard focus from a patient record and closing the mobile menu with Escape. These are resized desktop browser checks.

All 290 clinician samples rendered right to left without horizontal page overflow, controls outside the viewport or clipped dialogs. The weekly calendar retains its own horizontal scrolling area on smaller screens.

## Patient panel, 2026-12-29

The updated patient flow in `frontend/tests/browser.mjs` covers an empty payment history, booking from the overview, a simulated checkout, the upcoming session, the separate payment list and appointment filters. The 29-size Chrome matrix includes `patient-booked`, `patient-upcoming` and `patient-payments`. The patient filters now fit on narrow screens, superseding the earlier notes on scrolling patient filters below.

Ran `npm run verify` on isolated loopback MySQL, then repeated the frontend checks and browser matrix after adjusting spacing and filters. Separate synthetic previews covered the four payment statuses and dark mode. At seven desktop widths from 1001 to 1920 pixels, rapid reversals of the sidebar kept the navigation icons aligned. Reduced motion skips both the transition and its delay. These checks used desktop Chrome with resized viewports.

## Landing and catalogs, migration 13

Checked the home page, both catalogs, one workshop detail and one podcast detail against the running local development API in Chrome. At all 29 viewport sizes per route (145 samples), there was no horizontal document overflow. The workshop strip scrolls inside its own container. At 390 and 1440 pixels, tested both arrows, detail navigation, search, past and upcoming tabs, episode switching, pause, seek from transcript and speed changes. Also exercised a missing workshop and transcript retry. The two local preview files contain noise only.

## Method and scope

Real installed Chrome in headless mode via Playwright, built React application, Vite loopback preview, Express and new MySQL schemas. Only synthetic records. The administrator and professional browser contexts use mobile viewport and touch emulation, including taps. The patient and clinician run uses a desktop context with browser resizing. These are CSS dimensions, not physical phones. The entire 29-size series below applies to each matrix label. Each observation measures RTL direction and horizontal document overflow after font readiness and resize. It checks the bounding box of the first open dialog where present. It also records outlying controls and internal overflow for review. Actions run once per workflow, not once per size. Screenshots show viewport crops at 320, 390, 768 and 1440 widths.

- Mobile portrait 320×568, 360×800, 375×667, 390×844 and 414×896
- Tablet 600×960, 768×1024 and 1024×768
- Desktop and laptops 1280×720, 1366×768, 1440×900, 1536×864, 1920×1080 and 2560×1440
- Additional 568×320 landscape, 767×960, 769×960, 1023×720, 1025×720, 480×800, 481×800, 900×900, 479×800, 991×750, 992×750, 993×750, 901×900, 599×960 and 601×960

## Verification matrix

The sibling folder ravankook-responsive-evidence contains extraBefore and final for public and workspace runs, newBefore and adminFinal for applicant and management runs. Use the label and width in the matching NDJSON and PNG names. Some frames including code-entry and evidence views are omitted from the handoff. All entries below use Chrome and all 29 dimensions unless marked otherwise.

| Route or state | Role and evidence labels | Finding and correction | Result |
|---|---|---|---|
| / | Public landing | Medium. Hero action left the 320px content area and text crossed dark imagery. Constrained margins, adjusted type and background contrast on mobile. | Fixed and retested |
| / menu | Public menu-390 | Open and Escape at 390×880 only | Passed interaction |
| /login, /signup/details | Public login, details, otp | Medium. Nested percentage widths, prefix stacking and large padding compressed action and code boxes. Adjusted wrapper, inputs and button widths. | Fixed and retested |
| /signup | Public signup, question | Medium. Half-width introduction compressed heading and feature tiles. Fluid welcome area, wrapping navigation and scale labels. | Fixed and retested |
| /professional | Applicant professional, professional-code, professional-pending, professional-correction | High workflow defect. Old code form remained mounted across account change. Keyed by account and retested document correction. | Fixed and retested |
| /patient-dashboard | Patient patient, progress | Medium. Four-column minimum overflowed by 34px at 481. Two flexible columns through 640. | Fixed and retested |
| Patient tabs | patient-پروفایل, patient-تنظیمات, patient-تمارین, patient-جلسات آنلاین, patient-پیام‌ها, patient-نوبت‌های من | Local scrolling tabs on narrow screens. No document overflow. | Passed measured checks |
| Booking and cancellation | Patient booking, checkout, appointments, cancel | Constrained appointment details and actions. Checked modal bounds, Escape and simulated booking. | Passed measured checks |
| /doctor-dashboard | Clinician doctor, doctor-نوبت‌ها | High. Intrinsic filter width exceeded content by 64–158px on five mobile widths. First card fix alone failed. Wrapped filter group, made controls fluid and tightened small overview tiles. | Fixed and retested |
| Clinician exercises | doctor-تمارین | High. Two selects shared one inflexible row, 97px excess at 320. Grid pairs each linked label and select. | Fixed and retested |
| Clinician tabs | doctor-جلسات آنلاین, doctor-بیماران من, doctor-اعلان‌ها, doctor-تنظیمات, doctor-پروفایل, تقویم, مالی | Tested calendar and finance states, local filter scrolling and all other sections. | Passed measured checks |
| /admin | Administrator admin-login, admin-code, admin-menu, admin-empty, admin-overview | Responsive navigation, Escape after resize, OTP, empty and populated summaries. | Passed measured checks |
| Management lists | admin-doctors, admin-patients, admin-patient, admin-review, admin-confirm | Long Persian names, 14 synthetic patients, list pagination, requested scan and password dialog. | Passed measured checks |
| Management operations | admin-appointments, admin-transactions, admin-orders, admin-notices, admin-support, admin-audit, admin-content, admin-questionnaire | Large persisted amounts, empty orders, support and publication. Cards preserve labels at narrow widths. | Passed measured checks |

Final matrix totals are 812 + 638 = 1,450 observations. No measured page overflow, incorrect RTL or out-of-bounds detected dialog remained. This does not establish that every nested element is accessible. Intentional horizontal strips remain on patient filters, clinician notifications and finance. The landing decorative icons, podcast list and animated progress fill can report internal overflow. Validate those regions with touch and assistive technology. No real bank redirect or regulator page is part of the application matrix.

## Evidence and limitations

SHA-256 comparisons of 201 paired PNGs found 122 identical and 79 different. See final.csv and adminFinal.csv for the individual pairs. Dynamic timestamps, request IDs, timer values and animation frames vary between independent runs. On desktop 20 of 28 public and workspace 1440px pairs were pixel identical including landing, patient and clinician overviews, booking, calendar and finance. Changed 1440px pairs were localized in the pixel comparison. Reviewed selected small-screen images before and after, including the landing hero, questionnaire, login, appointments and exercises. This is not manual approval of every changed pixel.

Expected diagnostic traffic included unauthenticated 401 probes, deliberately failed landing fetch and resource cancellations around navigation. No uncaught page exception failed the final flows. The tests do not certify every cancelled request, all form variants or every scrolling region. Chart text, every nested modal, large live content, software keyboards, safe areas, reduced motion, screen readers, physical touch, sustained performance and real iOS or Android devices still need validation. Use the [WCAG 2.2 criteria](https://www.w3.org/TR/WCAG22/) for independent reflow, focus, target size and keyboard review. No accessibility certification is claimed.

Performance review found separate lazy chunks for admin and finance. The local finance chunk is approximately 441 kB before compression, loaded when needed. Large image transfer, mobile CPU and network performance need device measurements. No major redesign or new framework was used. Owner approval remains needed before a substantial visual change.

## Repeat

After installing both packages, set TEST_DATABASE_URL to an isolated loopback MySQL schema ending in _test. Use npm run verify in backend to build and run the standard gate. For the extended matrix set RK_MATRIX=1 and a different absolute RK_VISUAL_DIR outside Git per run, then run npm run test:browser and npm run test:admin-browser separately. Default ports are 5174 and 5173 respectively. RK_BROWSER_PORT can override them. Optional RK_ZOOM=1 uses fresh Chrome profiles with browser zoom and checks devicePixelRatio. RK_ENGINES=edge selects extra Edge samples. The Firefox and WebKit switches require their corresponding Playwright installations. Keep visual evidence synthetic and out of the repository.

Baseline capture 3404823, professional state fix 567439a, expanded tests 3c07e13, public and keyboard corrections db67ba6, dashboard corrections 761fcfc and filter fix 4b66708. The precise changed paths are in FILE_CHANGES.md. Browser sampling details and residual release gates appear in TEST_REPORT.md.

## Additional browser evidence

The separate browser.ndjson records login, professional registration, patient overview, clinician overview and admin overview. Chrome browser settings at 80%, 100%, 125%, 150% and 200% yielded the expected pixel ratios. Edge sampled each at 320×568, 768×900 and 1440×900. All 40 checks passed. Both use Chromium. Firefox and WebKit browser downloads did not complete within the test run. No Gecko, Safari or physical-device result is claimed.

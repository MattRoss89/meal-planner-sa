# Meal Planner SA

Weekly meal planner for South Africa: budget-aware meal plans, dietary filters, costed grocery lists for Checkers, Pick n Pay, Woolworths, Shoprite and Spar, fitness-based protein/calorie targets, and Google sign-in.

- `app/`: Expo (React Native) app for Android, iPhone and web. Start with [app/README.md](app/README.md).
- `shared/core.js`: recipes, prices, nutrition and the planner (copied into `app/src/core.js` with `npm run sync-core`).
- `web/`: single-page preview build (`node web/build.mjs`).
- `prices.json`: public price feed, refreshed monthly. Point `PRICE_FEED_URL` in `app/src/config.js` at
  `https://cdn.jsdelivr.net/gh/MattRoss89/meal-planner-sa@main/prices.json` (already set)

## Free plan and Tafel Plus
- Free for everyone signed in: the weekly plan, costed shopping list, swaps, favourites, leftovers, sharing, the Cook tab and the use-it-up suggestions.
- Tafel Plus (R20/month, first 30 days free): plans around this week's specials, the payday shop (one monthly bulk list plus weekly fresh top-ups), training targets and cycle-aware planning. The rules are in `shared/billing.js` (`entitlement().plus`).

## Price feed fields
`prices.json` (and the preview's `prices/current`) hold:
- `items`, `storeIndex`, `updatedAt`, `source`: refreshed monthly (1st, 05:17 SAST) by a scheduled task.
- `specials`: `{ id: [{ store, price, until, label? }] }`, prices for the feed's pack size. `specialsChecked`: `{ store: true|false }`, which stores the check could cover. Both refreshed weekly (Mondays, 05:41 SAST) by a separate scheduled task that gives every store the same effort.
- Specials only lower the household's own store total. The store comparison always uses regular prices, so a store whose specials are easier to look up never looks cheaper because of it.

## Sharing, reminders, analytics
- "Share this week" sends a WhatsApp message with a link like `https://meal-planner-sa.web.app/#w=<code>`; the web app offers to adopt that week, sized for the receiver's household and diet.
- The weekly reminder is a repeating Sunday 16:00 calendar event (Google Calendar link, or an .ics file on the web). No push-notification package is needed.
- Analytics: set `POSTHOG_KEY` in `app/src/config.js` to switch on anonymous events (`app_opened`, `plan_generated`, `list_copied`, `plan_shared`, `shared_plan_adopted`, `plus_viewed`, `subscribe_clicked`, ...). Add a line to the privacy policy first.
- Price reports: people who opt in send the prices they type, anonymously, to the Firestore `priceReports` collection (create-only rules in `app/firestore.rules`; deploy them with `npm run deploy:web` in `app/`).

## Installable web app (PWA)
The web app installs to the home screen on Android, iPhone and desktop, and opens offline (the plan and shopping list are saved on the device; prices are cached).
- `app/public/manifest.webmanifest`, `app/public/icons/` (drawn by `app/scripts/make-icons.mjs`) and `app/public/sw.js` are copied into `dist/` by `expo export`.
- `app/scripts/pwa.mjs dist` runs after the export (in CI and `npm run build:web`/`deploy:web`): it adds the manifest, icons, iOS tags and service-worker registration to `index.html`, and stamps `sw.js` with the build id so each deploy clears old caches.
- The service worker serves pages network-first (offline fallback), the price feed stale-while-revalidate, and hashed scripts, fonts and icons cache-first. Sign-in, Firestore and payments are never cached.
- Settings has an "Install Tafel" section (Install button on Android/desktop Chrome, Add to Home Screen steps on iPhone). Home-screen shortcuts open the list, the week or the Cook tab (`?tab=`).

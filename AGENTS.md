# Documentation

- Write all project documentation in English.

# Google Search and the public build

- Keep the title and description in ordinary visible HTML on the first visit, both before and after the game starts. Reuse that content on the cover. Canvas artwork, metadata and `noscript` alone are insufficient.
- [Googlebot](https://developers.google.com/search/docs/crawling-indexing/googlebot) reads at most 2 MB **per uncompressed file**, including each script and stylesheet. Keep every public HTML, JS and CSS file below 2,000,000 bytes. Keep artwork external on Pages and split scripts only at source boundaries, preserving execution order. Only `dist/Factory.html` embeds everything.
- After changing the build or the start screen, run `node tools/pack.mjs` and `python tests/icons.py`. Preserve the per-resource budget and the mobile render test as release gates. Verify every published bundle against its HTML fingerprint.

# Dialogs and buttons in Factory

- The button colour communicates intent. Use light blue for navigation and map focus, cream for ordinary actions, yellow for the recommended next step, green for agreement or purchase, light red for declining or cancelling and dark red for risky or destructive actions. Filters use rounded, visibly pressed switches. Use the existing symbols and text so colour is never the only cue.
- A heavy rim identifies the primary action. Keep its intent colour on navigation and confirmation buttons. Give equally valid alternatives equal emphasis. Classify actions by stable command IDs in `game/dialog-actions.js` before translating their labels.
- Window lifetime follows the task. Only an explicit close or back action, or a successful decision that completes a one-off prompt, may dismiss it. Never infer dismissal from colour or emphasis. A failed action leaves its context intact. A choice inside a persistent window updates the affected section while the window stays open.
- Showing a location only moves the camera. Keep the same window, position, scroll, expanded details, selections and unsubmitted input. Frame the target beside the window or above it on narrow displays. Opening a detail view preserves the source on the stack. A construction tool may temporarily make room for the map and must provide a way back.
- Exercise navigation in the packaged game with mouse and touch. Check that the original window and its state survive immediately after the click, that the target is unobstructed, and that the player can complete the next action without reopening the window.

# Factory notifications

- Keep a single chronological list, newest first. Show urgency with colour and an icon. Keep an unresolved critical alert in view when the list overflows. Refresh an existing event by stable key. A countdown update alone must keep its place.
- Use teal for information (10 seconds), green for completed work or success (15 seconds) and violet for a concrete opportunity. Only opportunities without a known deadline use 60 seconds. Use real reading time for these timers, independent of simulation speed. Pause a reading timer on hover or keyboard focus. Do not replay old toasts when loading a save.
- Keep time-limited opportunities, warnings and emergencies visible while active. Show remaining game time as a shrinking bar along the lower rim in the card's colour. Use the same clock as the business strip, including pause and speed changes. Hovering, opening a window and reloading must never extend a deadline. Clear a resolved, withdrawn or expired decision immediately. Do not invent a deadline when none exists.
- Show saved quotes until the market refreshes or the terms change. Use the acceptance window for the bar, independently of the later delivery date. Keep the full set of routine offers in the business strip.
- Information and successes are full-width text with no action or close button. This includes completed construction, deliveries, recoveries, records, tickets and staff remarks. Keep history accessible through Newspaper → Chronicle. Never add a Chronicle shortcut to a notification.
- Yellow warnings last while the issue is relevant. Red emergencies last until the cause is resolved. Recheck live conditions after loading and after each decision. Opening a window alone does not solve a problem.
- On the notification shelf, append a small bold **↗** in the button typeface to a control that opens a window, including a product preview, a report or help. Keep immediate actions such as paying for emergency assistance and dismissing a card arrow-free. Determine this from the actual destination, independent of wording, language and severity.
- Clicking the message or its icon centres its location when available. Keep the map shortcut, the window or direct action and the dismiss control separate. For employee visits, show the decision and actual amount above a varied, translated reaction.

# Graphics in Factory

- Never use blocky graphics, even as placeholders. Give every vehicle, machine and other game object a distinctive silhouette, recognizable materials and carefully drawn details in the illustrated retro style. In construction mode, draw the wireframe around the actual object.
- The three isometric axes are 120° apart. Use the projection in `game/draw.js` for positions, movement, contact points and shadows. On straight roads, the line between the wheel hubs and the direction of travel must run parallel to the edge of the road at ±30°.
- Test vehicle changes in the running game in both directions, around corners and at different zoom levels. Test freight vehicles both loaded and empty. The reference artwork is in `game/sprites/` and the browser test is in `tests/freight.py`.

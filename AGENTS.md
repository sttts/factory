# Documentation

- Write all project documentation in English.

# Git across sessions

- Give each parallel feature one owning session and a separate worktree based on current `main`. Coordinate overlapping edits before changing shared files.
- For substantial changes, give an independent reviewer the worktree path, commit and test evidence. The reviewer checks the change read-only. The owner fixes findings and requests another review until the reviewer explicitly approves.
- In every review, check whether the change reduces complexity in the area it touches. Trace the existing code paths and windows for the same task and verify that the change reuses or consolidates them. Flag new parallel implementations, redundant workflows and new windows that lack a justification or Stefan's explicit approval.
- The owner performs the requested local merge into `main`. If integration changes the reviewed behaviour, repeat the review. Test the merged result before removing the clean, fully merged worktree.
- For each user-authorized push, designate one session to push, handle CI failures and verify the deployed revision on Pages.

# Strengthen core mechanics and reduce special cases

- Before implementing any expansion of the game, explain the player need, what the existing mechanics cannot cover and how the proposal fits the game. Obtain Stefan's explicit approval for the proposed scope.
- Build features from a few basic actions players can combine and reuse throughout the game. If an action is missing a capability, extend it at the source so every use benefits.
- Avoid new special cases and actively remove existing ones in the area you change. Route equivalent actions through the same rules for availability, cost and outcome. Keep an exception only when a specific gameplay constraint requires it.
- Support every production line in each production change, including the founding line and all additional lines. Reuse shared rules and verify equivalent scenarios on the main line and on multiple additional lines. Any intentional difference requires a gameplay justification and Stefan's explicit approval.
- Start with the decision the player needs to make. Find the existing mechanic and the window where players already make that decision. Improve them in place. Do not introduce a new mechanic or an alternative dialog for the same task.
- Keep one place to make each decision. Goals and advice may explain the trade-off and open the standard window at the relevant item. Leave the choice and confirmation there. Players must be able to repeat the action after the goal is gone.
- Teach players how to do a task manually before introducing automation. Let them decide when to switch it on.
- When several views cover the same task, consolidate them. Share the calculation, terminology, widgets and actions. Put any missing detail in the standard window and remove redundant steps.

# Make goals work across industries

- Each goal should teach a decision that fits its stage of the game. It must be achievable for every industry and product available at that stage, using only tools and upgrades players can obtain by then.
- Derive goal progress from ordinary play. Avoid extra selection, tracking or confirmation steps just for a goal. For example, choose the second product when planning the line. A savings estimate needs no saved product choice.
- Celebrate milestones in the newspaper and at company parties. A milestone can also complete a goal when it demonstrates the skill being taught. Never manufacture a breakdown or require a problem to occur just to advance a goal.
- Apply the same rules to prerequisites, scoring, widgets and recommendations. Equivalent operating conditions must lead to equivalent advice. Derive differences from shared recipes, equipment capabilities, measured bottlenecks, layout and costs. Do not hard-code lists of eligible product or industry IDs in goal code.
- For example, recommend a shorter cart route when the measured backlog, a feasible floor plan and the operating reserve justify the move. Check the actual pickup, return and supply paths for the current workshop.
- Test each stage across its available industries and products. Verify that the widget offers a usable action and that following it can earn credit without later unlocks. Include equivalent situations across industries and a case where a real constraint changes the advice.

# Help players understand decisions

- Before a purchase, show the price, expected benefit and main risk beside the decision. If the current bottleneck prevents a gain, say so. Label forecasts clearly and show the measured outcome once available.
- Show relationships visually using real game data. Keep the few numbers needed to decide beside the graphic. Put supporting figures and calculations in expandable details.
- Hilde explains what happened, why it matters and what the player can do next. Check queued advice before showing it and close an open hint as soon as its cause no longer applies.

# Google Search and the public build

- Keep the title and description in ordinary visible HTML on the first visit, both before and after the game starts. Reuse that content on the cover. Canvas artwork, metadata and `noscript` alone are insufficient.
- [Googlebot](https://developers.google.com/search/docs/crawling-indexing/googlebot) reads at most 2 MB **per uncompressed file**, including each script and stylesheet. Keep every public HTML, JS and CSS file below 2,000,000 bytes. Keep artwork external on Pages and split scripts only at source boundaries, preserving execution order. Only `dist/Factory.html` embeds everything.
- After changing the build or the start screen, run `node tools/pack.mjs` and `python tests/icons.py`. Preserve the per-resource budget and the mobile render test as release gates. Verify every published bundle against its HTML fingerprint.

# Consent for ads and analytics

- Require a fresh consent decision when adding, replacing or removing a provider in the consent dialog, or when changing a purpose or the scope of data collection or use. Invalidate outdated consent records for the new configuration and present the updated dialog at the next normal consent entry point. Keep any new or changed processing off until the player explicitly allows it.
- One confirmation is enough for the consent options shown. “Accept all” must record consent for every purpose and provider presented in that dialog. Do not require a separate confirmation to enable a disclosed fallback provider. Whenever the consent configuration stays the same, reuse valid saved choices, including refusals. Text corrections that leave the purposes and scope unchanged do not require a fresh decision.
- Let players close a renewal dialog and continue with their previous choices for unchanged purposes. New or changed purposes stay off. Keep the explicit refusal action available. Show the effective choices when players reopen the privacy settings.
- When changing the consent configuration, test with a saved acceptance, a saved refusal and a fresh browser. Verify that the updated dialog appears, that acceptance enables each disclosed option, and that declined options stay off after reopening the settings and reloading the game.

# Dialogs and buttons in Factory

- Before changing a window, check the existing windows, entry points and actions for the same task. Adapt the existing window or consolidate overlapping windows into one of them.
- **A new window requires a justification and Stefan's explicit approval before implementation.** This includes modals, popups and alternate detail windows. Explain why adapting or consolidating existing windows cannot serve the task.
- For UI changes, capture the existing windows in the packaged game before editing them. Show each original screenshot beside a clickable prototype for the same situation and screen size. Include desktop and touch layouts.
- Make the smallest change that solves the problem. Preserve the Transport Tycoon feel of a live map with movable, overlapping windows.
- Give each general-purpose window a direct entry in its department menu in the top bar. Open windows for a single machine, product or employee from that specific item.
- The button colour communicates intent. Use light blue for navigation and map focus, cream for ordinary actions, yellow for the recommended next step, green for agreement or purchase, light red for declining or cancelling and dark red for risky or destructive actions. Filters use rounded, visibly pressed switches. Use the existing symbols and text so colour is never the only cue.
- A heavy rim identifies the primary action. Keep its intent colour on navigation and confirmation buttons. Give equally valid alternatives equal emphasis. Classify actions by stable command IDs in `game/dialog-actions.js` before translating their labels.
- Keep related windows non-modal. When opening a detail or purchase window, leave the source visible and interactive. Place the new window beside it when space permits. On narrow screens keep the underlying title bar reachable so either window can come to the front. Preserve each window’s position, scroll, selection and unfinished input.
- Use the title-bar × to close a window independently. Omit Back buttons between windows. Closing one window must leave the others open. A successful decision can dismiss a one-off prompt. A failed action leaves its context intact. A choice inside a persistent window updates the affected section while the window stays open. Never infer dismissal from colour or emphasis.
- Showing a location only moves the camera. Keep the same window, position, scroll, expanded details, selections and unsubmitted input. Frame the target beside the window or above it on narrow displays. A construction tool may temporarily make room for the map and must provide a way back.

# Verify changes in the packaged game

- Play through the affected scenario in `dist/Factory.html` on desktop with a mouse and on a small screen with touch. Reach the decision through ordinary play, take the action and follow the simulation until its effect is visible.
- When testing navigation, check that the original window and its state survive immediately after the click, that the target is unobstructed, and that the player can complete the next action without reopening the window.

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

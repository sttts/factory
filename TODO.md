# Factory – Pay, breaks and a union with a sense of humour

**Let the player run a factory and still remember who packed the first order.** A small workshop should invite personal gestures. A factory with 500 employees should take roughly the same number of decisions to run. Keep the interesting trade-offs in production, layout, investment and expansion. A personnel decision should be understandable in about ten seconds and still have consequences worth remembering a year later.

The illustrated Staff menu, individual starting wages, salary visits, the canteen and collective bargaining already exist. Build on them. At present, `game/windows.js` puts shift rules, a common wage multiplier and bargaining in one window. The union forms below 46% morale, a low-morale strike can start below 36% and agreements last six months. These are the starting conditions for comparison. Check off the work below only after testing the integrated game.

## A. Make the Staff menu tell the player what needs attention

| German menu label, in order | At a glance | Opens |
| --- | --- | --- |
| Mitarbeiter | Current headcount, e.g. 24 | Existing roster and personal files |
| Bewerbungen | Pending applications, e.g. 3 | Application letters and interviews |
| Schicht & Pausen | Current hours, e.g. 8 h | Shift length, breaks and smoking |
| Löhne & Gehälter | Actual common wage level, e.g. 105% | Pay policy and monthly payroll |
| Gewerkschaft | Negotiation, strike or time left on the agreement | The representative and the current terms |
| Arbeitsschutz | Unresolved safety findings | The relevant hazards and remedies |
| Werkskantine | Current meal benefit, if there is one | Gustav and the existing meal choices |
| Geschäftsführung | Decisions awaiting approval, if any | Existing management controls or the relevant exceptions |

- [ ] **WA01** Extend the illustrated menu in `game/desk-menu.js`. Keep the employee count visible even at zero. Count everyone still employed at the selected works exactly once, including people in training or off shift. Exclude applicants and other sites. Show the on-duty count and a reliable breakdown on hover, focus and touch help. Verify hiring, notice, departure and replacement while the menu is open.
- [ ] **WA02** Keep status labels compact. Neutral blue counts describe the business, amber marks a decision and red marks an urgent unresolved problem. Add text or a symbol so colour is never the only clue. Skip empty alert badges. Count distinct findings, never messages about the same finding. Only show figures the destination can explain. A one-off dinner does not imply a permanent canteen rating.
- [ ] **WA03** Reveal the union entry when the employees organise. Keep it available during industrial peace so the player can check the terms. Give pay, shifts and the union distinct illustrated icons in the existing retro style. Support a scrollable menu on short screens, visible keyboard focus and the existing 44 px menu targets. Keep the bottom row reachable without tapping through to the map.
- [ ] **WA04** Give each shortcut one destination. Update the staff window, Hilde, the guide, first-use hints, the strike alert, the diary, the canteen and old links to the combined window. A late trolley should lead to breaks. A wage complaint should lead to the relevant person or the pay policy. A strike should lead straight to negotiations. Keep the source window, scroll position and unfinished input on return.
- [ ] **WA05** Apply the same rules to the existing Market, Bank, Newspaper and Orders menus. Keep useful counts and direct access to the order book. Omit filler numbers and duplicate warnings. Keep shop-floor conversations live and overheard only. Do not restore a conversation archive.

## B. Shift rules and pay policy in two short windows

- [ ] **WB01** Keep shift length, joint or staggered breaks and smoking rules together under Schicht & Pausen. Show which break pattern is active, how to switch back and why staggering can reduce congestion at a cost to morale. Keep the original opening choice between a second door and staggered breaks playable. Preserve retirement replacement through the existing staffing controls.
- [ ] **WB02** Lead Löhne & Gehälter with the current wage level, payroll per month and four plain choices. Start playtesting with Economy at 85%, Market at 100%, Generous at 115% and Top payer at 130%. Balance these against hiring, retention, output and cash. Preserve exact rates between presets, including negotiated values and old 75%, 125% or 150% settings. Never change a wage merely by opening the window.
- [ ] **WB03** Show the current and proposed payroll, monthly difference, expected direction of morale and whether cash will cover the next payday. Distinguish a recurring commitment from money payable now. The preview is free. Apply the change once on explicit agreement and keep the window open. Explain any disabled choice and the date a binding floor ends.
- [ ] **WB04** Use the existing payslip calculation in `game/company.js` for the preview, booked payroll, estimates, delegation and financial reports. Keep each person's agreed base wage, the general multiplier and overtime distinct. Round individual payslips consistently. Show the effective monthly amount before hiring. Keep separate management and director costs identifiable in group totals.
- [ ] **WB05** Make each policy viable in a suitable situation. Cheap labour should help a cash-strapped business now and create a real retention or morale risk over time. Paying well should help keep skilled staff without cancelling the effects of heat, long hours or unsafe work. Compare equal factories over several paydays and record the results. Avoid guaranteed strikes for a single modest saving or a permanent best preset.

## C. Keep individual people worth caring about

- [ ] **WC01** Put a voluntary raise in the existing employee file. Show current pay, the usual rate for the person's skill and the resulting monthly wage. Reuse the personal visit offers of +0.50, +1.00 and +1.50 M per month from `game/briefing.js`. Keep the existing interview counteroffer and personal visits. No required salary spreadsheet or annual review for each worker.
- [ ] **WC02** Use the same calculation and confirmation for a raise offered freely and one requested upstairs. Recheck the employee's identity, rate, shift and employment on confirmation. A changed offer needs a fresh preview. Apply the increase to that person alone, preserve it through a shift change or transfer and avoid a second bill on payday.
- [ ] **WC03** Let a real pay gap, promotion, new hire or rival offer explain a complaint. Update trust and morale consistently with the individual response. Recheck a pending demand if the player has already resolved it. Keep a worker who goes to see Hilde recognisable on the stairs, in the office and on the way back. Do not make a whole shift queue for a raise.
- [ ] **WC04** Keep routine recruiting and replacement in the existing management system. Respect its limits and show exceptions together. Preserve manual intervention. Avoid a new HR budget, subscriptions to personnel reports, compulsory individual raises or monthly popups for each acquired works.

## D. Give the union one face and one meaningful decision

- [ ] **WD01** Retain formation through deteriorating conditions. Give a clear warning while preventive action is still possible. Explain the main local cause in everyday words. Use an actual employee as the representative, with a recognisable portrait, job, name and previous encounters. Preserve the choice across roster sorting and reloads. Handle resignation, retirement and an empty works without inventing a speaker.
- [ ] **WD02** Open with one short demand and the reason it is being made now. Show active terms, the next relevant date and whether production is affected. Let a player reach a decision from the menu or strike warning in one window. Use three or four complete offers with comparable consequences. No clause editor, membership management or separate labour-relations dashboard.
- [ ] **WD03** Start with the following negotiation. Calculate amounts from this workforce and the actual payroll. Tune the prices and risk in playtests. Give each viable agreement equal visual weight, show the full cost before acceptance and explain any unaffordable option.

| Negotiating choice | What the player sees before deciding | What changes |
| --- | --- | --- |
| Raise pay by 8% | Extra payroll per month and first affected payday | Higher common wage floor and two years of industrial peace |
| Raise pay by 4% and provide lunch | Monthly payroll increase, actual canteen cost and when it is paid | Lower wage increase, a visible meal benefit and two years of industrial peace |
| Pay a one-off staff bonus | Exact amount due now, remaining cash and next review | No permanent raise. Offer one year of peace as a shorter alternative |
| Refuse the demand | Credible strike risk, timing and likely production impact | A real chance of disruption and a route back to talks |

- [ ] **WD04** Treat 8% and 4% as relative increases. Show the resulting level even when it falls between presets. An agreement locks in a minimum for 24 game months. Expiry releases the floor without cutting existing pay or forcing a new increase. Let a contented workforce carry on without a compulsory new round. Avoid endlessly compounding demands from the calendar alone.
- [ ] **WD05** Give the one-off payment its own expense entry. Distinguish it from the customer's Christmas delivery premium and from Gustav's occasional staff dinner. A paid meal benefit should reach the canteen, the affected staff and the accounts for the promised term. Reopening, switching languages or resuming a save must never pay twice or renew a benefit.
- [ ] **WD06** Tie refusal consequences to working conditions and past behaviour. Use the same risk and timing in the preview and the simulation. Keep a pending decision stable across reloads. Show when the strike starts, which work has stopped and how to settle. Resume affected work after agreement, preserving unrelated faults. Stop repeated warnings and prevent an immediate cycle of identical strikes.
- [ ] **WD07** Preserve existing six-month agreements, exact wage floors, paid lunches, pending one-month deferrals and strikes in old saves. Honour their original dates. Apply new terms to new decisions. Revalidate stale offers after a month boundary, an intervening hire or a tab handover. Store durable facts and speaker identities independently of the display language.

## E. Keep the MadTV-style workplace comedy alive

- [ ] **WE01** Write original dry workplace satire in the voices of the people already in the game. The representative remembers who trained the apprentices. Hilde is brisk, polite and devastatingly precise. Gustav notices what comes back on the plates. Give each scene a real cause, a distinct point of view and enough room for a deadpan reply. Keep numbers, choices and deadlines in plain language.
- [ ] **WE02** Build short connected scenes around actual events. Cover at least a new hire earning more than a veteran, a well-timed voluntary raise, an expensive company car during wage restraint, a lunch settlement, a refusal followed by a walkout and loyalty during a downturn. Include a quiet positive outcome for each kind of grievance that the player can resolve.
- [ ] **WE03** Reuse the live speech bubbles, Hilde's expressions, office visits, canteen, gate and newspaper. Let a negotiation take seconds while its consequences play out over several shifts. Illustrate organising with a notice or leaflet, a lunchtime huddle and a familiar face at the office. During an actual strike, show the gathering and changing placards at the gate. Keep paths, depth order, worker selection and reduced-motion settings intact.
- [ ] **WE04** Let a remark come back later with a different meaning. Remember who received the raise, who signed and what was promised. Suppress stale jokes after a fix, a change of ownership or the speaker's departure. Rotate lines and leave quiet periods. Reserve a newspaper interruption for genuinely major events. Never interrupt production with a chain of joke dialogs.
- [ ] **WE05** Write and review the humour in German, English, French, Italian, Spanish, Japanese and Chinese. Adapt wordplay, timing and sign length to each language. Keep the same people, stakes and outcome. Check long names and amounts, short screens and speech bubbles. Follow the established editorial and memory checks in [E03–05, S06–07 and M07](https://github.com/sttts/factory/blob/8804b4a/TODO.md).

### Example scene directions

These are writing prompts. Use details that are actually present in the player's factory.

| Trigger | First beat | Later payoff |
| --- | --- | --- |
| A veteran trains a better-paid recruit | “I'm showing him how the press works.” | “Tomorrow he's showing me how the interview works.” |
| A luxury car arrives during a pay freeze | The representative admires the upholstery. “We're pleased to hear how well we're doing.” | Hilde puts the keys in a drawer before the next meeting. |
| Lunch is part of the agreement | Gustav reads the contract. “It says hot. That's a start.” | The next shift brings back empty bowls. Gustav quietly frames the clause. |
| A strike follows a rejected offer | A placard reads “THE PRESS IS SILENT. WE AREN'T.” | The newspaper reports a record low in machine wear. |
| A fair raise came before anyone asked | The worker folds a prepared complaint and pockets it. | During a later rush the same worker volunteers to show a newcomer the job. |

## F. Verify the balance in the packaged game

- [ ] **WF01** Exercise the normal founding flow at 1×. Find the headcount, stagger breaks, compare payroll, dismiss the preview, grant one raise and visit the canteen. Confirm that a newcomer can reach each task from Staff and return to production. Recheck the first delivery, the door-versus-breaks decision and the first premium. No personnel paperwork should block the opening order.
- [ ] **WF02** Compare the same workforce, cash and orders under all four negotiating choices. Record immediate cash, the next payroll, morale, output, lost shifts and the situation at months 12, 24 and 25. Check a profitable firm, a cash shortage, an already active strike and an old save awaiting talks. Include refusal with and without a strike. Confirm that saved outcomes, the ledger and the shop floor agree.
- [ ] **WF03** Compare a starter workshop, a business with 500 employees and a group after an acquisition over the same period. Count forced decisions, repeated alerts and clicks to resolve a real issue. Test delegation on and off, a return to the original workshop and a voluntary raise in a large roster. Check that menu counts do not rescan every employee on every rendered frame.
- [ ] **WF04** Extend the payroll, staff, briefing, bargaining, save, delegation and dialogue tests. Keep explicit regression coverage for legacy terms when updating six-month expectations. Exercise the packaged menus and actual changes with mouse, keyboard and touch in Chromium, WebKit and Firefox. Cover all seven languages, phone portrait and landscape, tablet and desktop. Verify focus, back, pause, help, old saves and handover between tabs.
- [ ] **WF05** Record the results here with before-and-after screenshots of the menu, pay preview, negotiation, visible walkout and return to work. Include one complete comic exchange with a later callback and one playthrough where a contented workforce needs no intervention. Note any remaining friction. Update the English player instructions and concept to match the verified controls and terms.

## Integrated acceptance still pending

- [ ] **UG05** Recheck the first 15 minutes alongside the motivation review. Capture representative before/after screenshots, timings and a brief explanation of remaining friction here. Exercise the busiest map views for performance and depth order. Run model and packaged browser regressions, fix failures and mark only verified outcomes complete.
- [ ] **GG06** Exercise a long career including growth, a downturn, lost and regained status, employee turnover, a change of brand, a takeover, automation, a market lead and industrial magnate. Verify that callbacks still make sense after decades. Run the existing regression suite and new model and packaged browser tests. Record results and representative screenshots here. Check off work only after integrated verification.

[Opening comparisons, screenshots and measurements](https://github.com/sttts/factory/blob/8804b4a/TODO.md)

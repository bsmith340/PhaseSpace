# BCS Academy

Free revision site for CCEA students. A vanilla-JS single-page app in `further-maths/`: hash routes, scripts load in `index.html` order, KaTeX for maths, no build step for the app.

Read before you start:
- `docs/build/BRIEF.md`: data formats, code style, file ownership. Read it before any content work.
- `docs/HANDOFF.md`: what is live, what is unfinished.

## Content rules
- Never invent CCEA questions, mark schemes, examiner quotes or spec points. Our own questions are labelled "BCS Academy original · not a CCEA paper".
- Verify every numeric answer by computing it (Node or Python), and say in the pull request how you checked.
- Teach the spec point: no more, no less.

## Code rules
- The app must still work offline and when `further-maths/index.html` is opened from disk. Online features fall back to a clear "not connected yet" state.
- External scripts come only from cdnjs or jsDelivr, pinned to an exact version.
- Escape user text with `esc()`. Call `renderMath(el)` after inserting TeX.
- No horizontal scrolling at 320 px or 390 px wide.

## Check before you say "done"
1. `npm test` opens every route at 320 px and 390 px and fails on page errors, failed requests or sideways overflow. If `package.json` is missing, your branch is older than the test suite: say so, and don't report the checks as passed.
2. Run it in one thread at a time. It uses port 8787 and reuses a server that is already there, so a second run would test the other thread's files.
3. `node tools/build-seo.mjs` after changing units, topics or the SEO files.
4. Open the page you changed in the browser and look at it on a phone width.

## Working in parallel
- One thread, one branch, one topic, one pull request into the default branch. Don't merge it: Ben does.
- `docs/build/BRIEF.md` tells agents never to commit. That is for subagents working under a lead. In your own thread you are the lead, so commit your branch.
- These shared files cause the merge conflicts: `further-maths/js/app.js`, `js/settings.js`, `css/app.css`, `index.html` and `sw.js`. If your task needs one, say so in your first reply and keep the edit small.
- `VERSION` in `sw.js` goes up once per deploy, not once per thread.

## Safety
- This repository is public. Never commit keys, student data, or private business or personal notes.
- Don't deploy, change the live Supabase project, or edit repository settings without Ben's yes.

Created by Ben Smith

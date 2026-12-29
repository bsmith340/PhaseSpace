# B2 past-paper videos (hidden)

These walkthroughs show CCEA's 2025 and 2026 exam pages, so they are off the site until CCEA gives permission.
Both hosts publish the whole `further-maths/` folder, so the files live here, outside it.
The app still has the page code (`viewB2Video` in `further-maths/js/app.js`), which does nothing without them.

## Put them back

1. From the repository root, move the files back:

   ```sh
   mkdir -p further-maths/assets/pp
   git mv parked/b2-videos/js/*.js further-maths/js/
   git mv parked/b2-videos/assets/pp/b2 further-maths/assets/pp/b2
   ```

2. In `further-maths/index.html`, add these after `js/bio-sims-6.js`:

   ```html
   <script defer src="js/b2-videos-data.js"></script>
   <script defer src="js/b2-pen.js"></script>
   <script defer src="js/b2-videos.js"></script>
   ```

3. Raise `VERSION` in `further-maths/sw.js`.
4. In `tools/b2_videos.py`, set `SITE` back to `further-maths`.
5. Delete `tests/b2-videos-hidden.spec.js`, and add `#/bd2/papers/video/2024`, `2025` and `2026` to `tests/gen-routes.mjs`.
6. Run `npm test`, `node tools/build-seo.mjs` and `python3 tools/build_netlify.py`.

Created by Ben Smith

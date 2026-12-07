# Two systems. One signal. Concept prototypes

Shared brief for everyone building or reviewing a concept in this folder.

## Why this exists

The homepage section `#how-it-works` ("We built the tool to read it.") ends with a figure under the
heading "Two systems. One signal." Today that figure is a line drawing of cells sending light to a
detector that outputs three lanes of bars. The Science page hero already shows cells and a detector,
and the founder finds the Science version better, so the homepage figure is being replaced.

Goal: a figure that is dynamic and beautiful to watch, and that shows (not tells) the two systems:

- **QSense** (hardware) counts the light: single photons, in darkness, one at a time.
- **LuminAI** (software) reads the pattern: color and timing of the signal, not only brightness,
  and tells healthy from cancer.

Each concept is one standalone HTML page that reproduces the whole section exactly as on the live
site, with the new figure in place of the old drawing. Nothing else about the section changes.

## What is fixed (do not change)

Copy, order and markup of the section come from `ref/section.html` (the live section on `main`).
Reproduce it verbatim: the h2, the lead paragraph, the h3 with its `.soft` span, the two system
columns, the research link button. Only the `<figure>` is yours.

Styles come from the live sheets in `ref/next.css` (tokens, type scale, `.shell`, `.split`,
`.night`, buttons, `.reveal`) and `ref/home.css` (lines 100 to 145 and 305 to 325 hold the
two-systems rules). Copy what you need into your page's own `<style>`; do not link the ref files.

Tokens you will use most:

```
--night: #082432       ground of the whole section (do not draw a box on it)
--on-night: rgba(255,255,255,.88)         text on night
--on-night-muted: rgba(255,255,255,.6)    secondary text on night
--cyan: #489EBE   --cyan-hover: #5CB1D1   accent; .soft and roles use it
--teal-night: #489EBE                     eyebrows and status labels on night
--rule-night: rgba(255,255,255,.14)       hairlines on night
--line-night: rgba(255,255,255,.4)        drawn lines and quiet controls on night
--display: "Plus Jakarta Sans"   --body: "DM Sans"
```

Fonts: `@font-face` from `fonts/PlusJakartaSans-Variable.ttf` (weight 200 800) and
`fonts/DMSans-Variable.ttf` (weight 100 1000), relative to your page. Always give fallback stacks.

Photon color classes used across the site's drawings (keep these three when a concept shows
color): pale blue `#8DB4DE`, cyan `#2FA6CC`, teal `#58B5B4`. White `#fff` is the photon core.

## Rules

1. **No em dashes and no en dashes anywhere in the file** (U+2014, U+2013): not in copy, not in
   comments, not in code strings. The capture report counts them in visible text; grep the file too.
2. **Copy is verbatim.** Do not rewrite, shorten or add sentences to the section copy. Inside the
   figure you may add at most a few short labels (system names, a unit, one readout word) and one
   caption line under the figure. Labels are uppercase 11px `--display` with `.14em` tracking, in
   `--teal-night`, as the site does for eyebrows.
3. **Mobile first.** It must be right at 390px wide: no horizontal overflow, nothing clipped,
   labels legible, the figure big enough to read. Then make 1440 beautiful.
4. **Night ground, no frames.** The figure sits directly on `--night`. Hairline rules
   (`--rule-night`) are fine; boxed panels, card borders and drop shadows are not the site's language.
5. **Thin-line vocabulary.** Lines 1 to 1.5px, soft glows, small dots. No gradients as backgrounds,
   no noise textures, no bouncing or easing-heavy motion. Calm, continuous, instrument-like.
6. **Canvas, done properly.** Draw on `<canvas>` with `requestAnimationFrame`. Cap device pixel
   ratio at 2. Pause when the tab is hidden (`visibilitychange`) and when the figure is off screen
   (`IntersectionObserver`). Keep CPU low: no per-frame allocations in hot loops, no shadows on
   hundreds of elements, no full-canvas blur filters.
7. **Reduced motion.** Under `prefers-reduced-motion: reduce`, draw one representative still of the
   payoff state and stop. The still must make the idea legible on its own.
8. **Pause control.** Include a `<button class="pause" type="button" aria-pressed="false">Pause
   animation</button>` after the canvas, visually hidden until keyboard focus (as the live page does),
   toggling the loop. Do not show it to pointer users.
9. **Enter with the page.** Elements may fade in with the site's `.reveal` pattern (opacity and a
   small translateY, 600 to 800ms) but the figure must look complete within two seconds of load and
   must never sit at opacity 0 waiting for a scroll.
10. **Loops.** If the concept has a beginning and an end, hold the payoff frame for about 4 seconds,
    fade, and restart. Someone landing mid-loop must still understand it within ten seconds.
11. **No libraries.** Plain HTML, CSS and JS in one file. No GSAP, no fetches, no external URLs
    except the research link, which must point to `https://helioflux.co/science.html#our-approach`
    with `target="_blank" rel="noopener"`.
12. **One file per concept:** `concepts/two-systems/<name>.html`. Helper scripts, if any, go in
    `concepts/two-systems/tools/`.

## Capture and check

```
H=/home/user/helioflux-website/concepts/two-systems
node $H/tools/capture.js --file $H/<name>.html --out $H/out/<name>-d  --width 1440 --seconds 8
node $H/tools/capture.js --file $H/<name>.html --out $H/out/<name>-m  --width 390  --seconds 8
node $H/tools/capture.js --file $H/<name>.html --out $H/out/<name>-rm --width 390  --seconds 3 --rm
```

Add `--seconds 20` runs (out prefix `<name>-long-d`) when the payoff arrives late. Each run prints a
JSON summary and writes `<prefix>-f1..f4.png` (frames at quarter points), `<prefix>-strip.png`
(the four frames side by side), `<prefix>-full.png` (full page), `<prefix>.webm` and
`<prefix>.json`. Read the frames with the Read tool and look at them honestly: is the idea legible
to a stranger in two seconds, at both widths?

A page is clean when the summary shows: `pageErrors: []`, `consoleErrors: []`,
`failedRequests: []`, `overflow: false`, `loadedFaces` containing both "Plus Jakarta Sans" and
"DM Sans", and `dashesInText: 0`. Fix and re-run until it is.

## Save your work (the container restarts without warning)

The working tree is wiped on a restart. Only pushed commits survive. When your file is clean, and
again after any later change, run this exactly (it serializes with the other builders):

```
flock /tmp/hf-git.lock -c 'cd /home/user/helioflux-website && git add concepts/two-systems && git commit -q -m "concepts: <name> (<stage>)

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01CXp2iPJCCTUNVgoDrCkBFc" || true; for i in 1 2 3 4 5; do git pull -q --rebase origin claude/eloquent-sagan-0ed793 && git push -q origin HEAD:claude/eloquent-sagan-0ed793 && echo pushed && break; sleep $((i*4)); done'
```

Replace `<name>` and `<stage>` (`build` or `review`). The `.gitignore` in this folder keeps
videos, per-frame PNGs and JSON reports out of git; strips and full-page stills are committed so a
later session can see your result without re-capturing. If `concepts/two-systems/<name>.html` already
exists when you start, an earlier interrupted run wrote it: continue from it, do not start over.

## Register

Write like the site: plain, confident, specific. Instrument language (counts, timing, a reading)
over marketing language. If you add a caption, one sentence, no em dashes, no "not X but Y".

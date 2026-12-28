# DGDSIM Demo

Throw a disc on Fjällvik, a fictional 150 m practice hole. [Open the simulator](https://sim.discgolf.social).

Choose a putter, midrange, fairway driver or distance driver. Set drive speed, hyzer or anhyzer, and headwind or tailwind. The right-handed backhand scales the release speed and footwork for each profile. Flight starts at the disc in the animated hand, with release height set by footwork. The demo fixes disc weight at 175 g and launch elevation at 8°.

Click the fairway or overhead plot to aim. The dashed line marks the initial heading. Adjust the aim slider for fine control or click its readout to center on the basket. Use **Preview flight** to compare changes, then **Simulate flight** for an animated throw. Carry and distance to the basket refer to first contact.

## Exploring Fjällvik

- Move the camera with **WASD** and rise or descend with **Space / Shift** or **E / Q**. The player stays on the tee.
- Drag to look. Press **F** for hands-free mouse look where supported and **Escape** to release. Scroll or pinch to travel in the viewing direction.
- **Tee** returns home. **Follow** tracks a throw. **Go to disc** looks from the landing spot towards the basket. **Views** includes the thrower, both sides, the overhead view and the cottage.
- Any movement takes over immediately from every preset, including Follow. Camera height stays above land and water within the course perimeter.

See [Flight model and field checks](docs/flight-model.md) for the assumptions, equations, tracked throws, limitations and a data collection guide.

## Scope

The demo models one flight at a time up to first ground or water contact on Fjällvik. Ratings are representative profiles. Distances are estimates. Trees, structures and the basket are visual references. Skips and rolls are excluded. The player animation illustrates the release and does not model individual biomechanics.

Settings stay in this browser under `dgdsim-demo:preferences:1`. Reset restores the defaults. The simulator still works when storage is disabled. It has no login, account backend, advertising, checkout or tracking scripts.

## Reusing the course

Keep the demo limits in the panels and `demoPreferences`. The scene consumes the flight result and heading without depending on a particular catalog. The terrain, path and cabin site share `src/scene/environment/terrainShape.ts`. Preserve the same heightfield for rendering and first contact. The standalone movement math in `src/scene/cameraMotion.ts` uses Three.js world coordinates. The controller adapts it to the app store. When transferring a scene change, include the course and navigation tests, then check the tee, cottage, overhead and landing views at desktop and phone sizes.

## Local development

Use Bun 1.4.0 and a modern browser. Browsers without WebGL 2 display the same simulation in overhead and side plots.

```sh
bun install --frozen-lockfile
bun run dev
```

To verify a change and produce the static site in `dist`, run the following commands.

```sh
bun run lint
bun run test
bun run build
```

Run `bun scripts/benchmark.ts` to compare classes and measured throws on a flat field. After building, `bun run test:browser` checks the mobile plot and desktop WebGL controls with installed Google Chrome and Node.js 20 or newer. It serves the local build inside the test without starting a server.

Set `COURSE_PREVIEWS` to an output directory for browser screenshots. The Vite build needs no environment variables. Only the contents of `dist` belong on the website.

## Deployment

Cloudflare Workers Builds is configured to watch `main` in this repository. It installs the locked dependencies, runs lint and tests, then builds the site and deploys the static files to `dgdsim-demo`. The custom domain `sim.discgolf.social` is managed in Cloudflare. The `workers.dev` hostname and preview URLs are disabled in `wrangler.jsonc`.

To check a release, compare the commit in Workers Builds with the tip of `main` and check that **Simulate flight** starts a throw on the live site.

## Credits and usage

The course and athlete are procedural Three.js geometry. The sign uses Helvetiker from Three.js, with its license in [font-license.txt](public/font-license.txt). The marker font is [Kenney Kenpixel](https://www.kenney.nl/assets/kenney-fonts), dedicated to the public domain under CC0.

The hosted demo is free to use. The project source is published for inspection. See [LICENSE](LICENSE).

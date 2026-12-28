# DGDSIM Demo

Throw a disc on Fjällvik, a fictional 150 m practice hole. [Open the simulator](https://sim.discgolf.social).

Pick a disc, then tap the fairway or overhead plot to aim. The dashed line marks the initial direction. Use the aim slider for 0.1° adjustments or center on the basket. Set launch angle separately. Press **Simulate flight** to throw. The trail appears as the disc flies. Switch on **Preview** for immediate feedback while editing settings. After landing, check the carry, distance to the basket and miss direction. **Follow** rides along and **Go to disc** looks toward the basket from the landing spot.

**Typical shot** treats speed as your distance drive and scales down the release for shorter shots. **Fixed speed** holds the same release across discs. Use **Advanced throw** to set measured rpm. Disc setup, wind and air density are adjustable.

See [Flight model and field checks](docs/flight-model.md) for the assumptions, equations, tracked throws, limitations and a data collection guide.

## Scope

The demo models one flight at a time up to first ground or water contact on Fjällvik. Ratings are representative profiles. Distances are estimates. Trees, structures and the basket are visual references. Skips and rolls are excluded. The player animation illustrates the release and does not model individual biomechanics.

Settings stay in this browser under `dgdsim-demo:preferences:1`. Reset restores the defaults. The simulator still works when storage is disabled. It has no login, account backend, advertising, checkout or tracking scripts.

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

The Vite build needs no environment variables. Only the contents of `dist` belong on the website.

## Deployment

Cloudflare Workers Builds is configured to watch `main` in this repository. It installs the locked dependencies, runs lint and tests, then builds the site and deploys the static files to `dgdsim-demo`. The custom domain `sim.discgolf.social` is managed in Cloudflare. The `workers.dev` hostname and preview URLs are disabled in `wrangler.jsonc`.

To check a release, compare the commit in Workers Builds with the tip of `main` and check that **Simulate flight** starts a throw on the live site.

## Credits and usage

The course and athlete are procedural Three.js geometry. The sign uses Helvetiker from Three.js, with its license in [font-license.txt](public/font-license.txt). The marker font is [Kenney Kenpixel](https://www.kenney.nl/assets/kenney-fonts), dedicated to the public domain under CC0.

The hosted demo is free to use. The project source is published for inspection. See [LICENSE](LICENSE).

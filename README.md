# DGDSIM Demo

Throw a disc on Fjällvik, a fictional 150 m practice hole. [Open the simulator](https://sim.discgolf.social).

Choose a putter, midrange, fairway driver or distance driver. Edit the four flight ratings to try another disc. Change your grip, release angle or wind and watch the predicted line update. Use **Simulate flight** to throw, **Follow** to move with the disc and **Orbit** to look around.

## Scope

The demo models one flight at a time until the disc reaches a level landing plane. Ratings are representative profiles. Distances are estimates. Trees, water and the basket are visual references. The player animation illustrates the release and does not model individual biomechanics.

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

The Vite build needs no environment variables. Only the contents of `dist` belong on the website.

## Deployment

Cloudflare Workers Builds is configured to watch `main` in this repository. It installs the locked dependencies, runs lint and tests, then builds the site and deploys the static files to `dgdsim-demo`. The custom domain `sim.discgolf.social` is managed in Cloudflare. The `workers.dev` hostname and preview URLs are disabled in `wrangler.jsonc`.

To check a release, compare the commit in Workers Builds with the tip of `main` and check that **Simulate flight** starts a throw on the live site.

## Credits and usage

The course and athlete are procedural Three.js geometry. The sign uses Helvetiker from Three.js, with its license in [font-license.txt](public/font-license.txt). The marker font is [Kenney Kenpixel](https://www.kenney.nl/assets/kenney-fonts), dedicated to the public domain under CC0.

The hosted demo is free to use. The project source is published for inspection. See [LICENSE](LICENSE).

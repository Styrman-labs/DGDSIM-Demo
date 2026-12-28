# DGDSIM Demo

Throw a disc on Fjällvik, a fictional 150 m practice hole. [Open the simulator](https://sim.discgolf.social).

Choose one of 62 named molds, a generic profile or your own ratings. Open **Data** to see the sources, available dimensions, aerodynamic evidence and assumptions for the current disc. Then tap the fairway or overhead plot to aim. The dashed line marks the initial direction. Use the aim slider for 0.1° adjustments or center on the basket. Set launch angle separately. Press **Simulate flight** to throw. The trail appears as the disc flies. Switch on **Preview** for immediate feedback while editing settings. After landing, check the carry, distance to the basket and miss direction. **Follow** rides along and **Go to disc** looks toward the basket from the landing spot.

**Typical shot** treats speed as your distance drive and scales down the release for shorter shots. **Fixed speed** holds the same release across discs. Use **Advanced throw** to set measured rpm. Disc setup, wind and air density are adjustable.

To compare two releases, enable **Preview**, choose **Flat**, then **Keep flight for comparison** in Results. Switch to **10° hyzer** to see the new path beside the blue reference. Change the mold to compare discs. The reference is kept in memory until cleared, reset or reloaded.

**Flight only** ends at first ground or water contact. **Ground physics** adds trunk hits, skips, sliding and rolling. Carry still marks the first ground or water contact. The final marker shows where the disc stops. **Roller** turns on ground physics and sets −78° hyzer with neutral launch and nose angles.

See [Flight model and field checks](docs/flight-model.md) for the assumptions, equations, tracked throws, limitations and comparisons. See [Calibration](docs/calibration.md) for mold-specific data, provenance, research fits and ground motion.

## Scope

The simulator estimates shot shape. Production runs, wear and release differences can change the result. The 1.77 m thrower and the solver share the release pose. Advanced throw lets you override hand height. Ground physics uses one approximate grass surface. Tree crowns, structures and the basket are visual references.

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

Jonas Pettersson conceived DGDSIM, directed the site and set the goals for flight realism. ChatGPT (6.3 Astra, Extra High effort) assisted with research, integration, implementation and testing.

The course and athlete are procedural Three.js geometry. The sign uses Helvetiker from Three.js, with its license in [font-license.txt](public/font-license.txt). The marker font is [Kenney Kenpixel](https://www.kenney.nl/assets/kenney-fonts), dedicated to the public domain under CC0.

The hosted demo is free to use. The project source is published for inspection. See [LICENSE](LICENSE).

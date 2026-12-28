# Disc flight model and field checks

Run `bun scripts/benchmark.ts` for repeatable flat-field comparisons and the tracked driver throws. The demo uses the same solver with Fjällvik's surface. All results stop at first ground or water contact. Carry is horizontal distance from the tee. Downrange X and the distance remaining to the basket are separate quantities.

## What was wrong

On demo revision `aadb7b8`, a calm 24 m/s right-hand backhand (RHBH) already separated the putter and distance driver by 25.6 m. At 18 m/s the two drivers were within 0.6 m in carry. The demo had four editable profiles. This audit cannot reproduce every disc or setting in another database.

The original normal spin was 80 revolutions per second, or 4,800 rpm, across speed and grip. That gave far too much angular momentum. The old model also integrated torque divided by angular momentum as if it were an acceleration and applied arbitrary damping. Its result has units of inverse seconds and already describes a rotation rate. The default premium plastic shift cancelled or reversed early turn for several ratings. Combining all these assumptions made many flights bend the same way.

The launch vector ignored heading. Projecting wind into the throw frame and immediately rotating it back cancelled the intended wind response to aiming. The old pressure law included molar mass even though it used the dry-air *specific* gas constant. It produced about 1,006 hPa at 2,000 m instead of about 795 hPa.

## Same throw versus same player

These are simulated metres on a level field with 175 g discs, RHBH, 8° launch, 5° hyzer, 0° nose, no wind, 100 m elevation, 20 °C and 50% humidity.

| Shot | Putter | Midrange | Fairway | Distance |
| --- | ---: | ---: | ---: | ---: |
| Previous demo, 24 m/s | 60.2 | 68.6 | 78.9 | 85.8 |
| Fixed speed, 24 m/s | 81.6 | 89.8 | 100.5 | 105.8 |
| Typical shot, 24 m/s drive | 50.3 | 72.8 | 89.1 | 105.8 |
| Typical release speed in m/s | 18.24 | 21.12 | 22.56 | 24.00 |

**Release height** comes from the same 1.77 m rig used in the animation. Measured from the fairway, the modeled disc center starts at 1.26 m for a standstill, 1.24 m for a step and 1.21 m for a drive or fixed-speed benchmark. These are pose assumptions, including the 0.12 m tee pad once. The historical comparison row used 1.10 m.

**Typical shot** applies editable-rating interpolation to a player's drive speed before release. At speeds 3, 5, 8 and 12 the factors are 0.76, 0.88, 0.94 and 1.00. These are design choices for a controlled approach, a one-step throw and drives. [UDisc's putter interviews](https://udisc.com/blog/post/discs-explained-how-when-to-throw-putters) support a compact standstill and fan grip for many approaches. They do not measure those factors. The grip cues describe the shot. The avatar changes stance and reach. Individual fingers and biomechanics do not drive the solver.

**Fixed speed** keeps the release identical across classes and permits a full putter drive. Launch, nose and hyzer are always the player's inputs. This mode is available in the benchmark script. The solver never adds a class bonus to distance or rescales a completed path. A slow throw can land short with a fast driver. A hard flat throw can turn over, especially with a headwind. Increasing hyzer or spin may recover distance.

## Equations and assumptions

- Coordinates in the integrator are forward, right, up. A positive heading aims right of the basket. Both the release and the bank use the grip's spin sign. The normal is banked around the release velocity before setting nose pitch. This preserves the requested nose angle even at large hyzer. In wind, the actual angle of attack changes immediately.
- Relative velocity is ground velocity minus wind velocity. Wind bearings specify where air comes from, measured clockwise from the direction of the basket. With unit air-relative velocity **u** and disc normal **n**, the angle of attack is `α = −asin(n · u)`. Lift acts along the normalized projection of **n** perpendicular to **u**. Drag opposes **u**. Force magnitudes use `q S C`, where `q = ρ v² / 2` and `S = π R²`.
- At small incidence `CL = CL0 + CLα α`, `CD = CD0 + k α (α + 0.10)` and `Cm = Cm0 + Cmα α`. Slopes use radians. Minimum drag is near −2.9°. From 15° to 35° absolute incidence a smooth blend approaches a separated plate with `CL = 1.2 sin α cos α`, `CD = 1.2 sin² α` and zero pitching moment. This extension keeps forces bounded. Steep stalls, rollers and inverted flight are poorly constrained.
- In the forward/right/up component convention with clockwise spin positive, `dn/dt = normalize(u × n) q S (2R) Cm / (Izz ω)`. Negative moment banks an RHBH throw right. As airspeed falls and incidence increases, the sign can change and return the disc left. This reduced model omits nutation. A 5 ms Runge–Kutta step integrates translation, normal and signed spin. The integrator normalizes the attitude and refines the last time step at surface contact.
- The default radius is 106 mm and axial inertia is approximated by `0.66 m R²`, allowing for a heavier rim. The API accepts measured radius, axial inertia, spin and aerodynamic coefficients. [TechDisc](https://techdisc.freshdesk.com/support/solutions/articles/153000074253-techdisc-metrics) suggests advance ratios `ωR/v` of 0.50 backhand and 0.30 forehand. These give about 1,081 and 649 rpm at 24 m/s. Low and high multiply those targets by 0.75 and 1.25. Set rpm bypasses the estimate.
- Spin decays at 0.008 per second. [Crowther and Potts (2007)](https://doi.org/10.1007/BF02844198) estimated roughly 3% loss in four seconds for a sports disc. Transfer to golf molds is uncertain. Wobble introduces a short-lived drag and spin-loss penalty. [Turner (2025)](https://hdl.handle.net/10012/21590) found little gain from explicitly modelling wobble in the tested data.
- The pressure model assumes a standard troposphere. Density then uses local temperature and water vapour pressure. The UI uses steady horizontal wind. A height-dependent profile, gust measurements and terrain turbulence would require local data.

## Evidence and limits

[Kamaruddin (2011), table 5.6 and figure 5.9](https://pure.manchester.ac.uk/ws/portalfiles/portal/54511821/FULL_TEXT.PDF#page=111) measured stationary golf discs from −5° to 15°. The Aviar, Roc and Wraith had zero-incidence drag coefficients of 0.083, 0.067 and 0.055. Lift slopes of about 0.04 per degree correspond to about 2.3 per radian. [Kamaruddin, Potts and Crowther](https://doi.org/10.1108/AEAT-09-2016-0143) also simulated equal releases. The regression uses their approximate 49/54/63 m ranges as an order-of-magnitude check at 20 m/s. These are simulated ranges, distinct from field measurements.

The table in [coefficients.ts](../src/physics/coefficients.ts) interpolates generic values between speed classes. Wind-tunnel results informed the scale and class differences. Free-flight checks led to lower baseline drag and smaller pitching moments than several tunnel results. The ratings mapping is non-unique. [Innova](https://www.innovadiscs.com/tips/understanding-flight-numbers/) cautions against comparing glide, turn and fade across speeds or brands. Dome adds a small lift and drag increment, wear increases turn and reduces fade, and the plastic adjustment is deliberately small. These are guesses where actual mold data is absent. Weight enters mass and inertia directly.

[Simon Lizotte's 2021 field test](https://www.youtube.com/watch?v=Fwj7B3jGwUU) and a [community transcription](https://www.dgcoursereview.com/threads/arm-speed-drills-exercises.148317/) give context across classes. At roughly 60 mph the putter and mid were both around 100 m and the distance driver around 126 m. The 60 mph flat-field run here gives 95, 104 and 132 m respectively. A single player's shots with different angles, wind and possible ground play cannot establish universal distance targets.

### Three tracked throws

[Giljarhus, Gooding and Njærheim (2022), table 1 and figure 6](https://doi.org/10.1007/s12283-022-00390-5) measured three RHBH throws with a 4.8 m/s tailwind. The [author's setup](https://github.com/kegiljarhus/shotshaper/blob/main/examples/disc_experimental_trajectory_comparison.py) supplies release height, nose angles and comparison lengths. The [overhead tracks](https://github.com/kegiljarhus/shotshaper/tree/main/data) supply the one-second positions. We reverse their lateral and yaw signs to use right-positive coordinates. The benchmark approximates constant wind, 1.225 kg/m³ air, 175 g mass, 211 mm diameter and 0.001306 kg m² axial inertia.

| Track | Reference X | Generic X | Fitted X | Generic path error | Fitted path error |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 89.7 | 85.6 | 88.2 | 1.38 | 0.97 |
| 6 | 87.0 | 84.4 | 86.4 | 1.75 | 0.88 |
| 15 | 106.6 | 100.8 | 106.6 | 3.59 | 1.52 |

All values are metres. X is the fixed field axis. The reference distances are approximate because the videos include ground movement. Path error is the root mean square horizontal separation at 1, 2, 3 and 4 seconds after release. The low-hyzer third throw is the hardest. Generic ratings underpredict the early rightward turn and bring the disc left too soon.

The generic column uses 11/5/−1/3. The fitted column uses one set of six effective coefficients for all three throws. A coordinate search varied the six values to reduce horizontal sample errors through 5/5/6 seconds, downrange endpoint error and approximate duration error weighted at 6 m per second. The rounded fit lives in [the test fixture](../tests/physics/field.ts). It is isolated from gameplay. Both comparisons informed tuning. Neither measures accuracy on unseen molds.

## Collecting better data

For each physical disc record the mold, run, weight, diameter, rim width, dome or profile scan, wear, plastic, and measured axial inertia if available. Save throw type, spin, speed, hyzer, nose, launch elevation, azimuth and release height. Record wind speed and direction at a stated height, pressure or altitude, temperature, humidity, slope and a timed 3D track up to first contact. Measure skips separately. Pair each throw's release data and track with a common clock and coordinate convention.

Repeat matched releases across more than one speed and angle, plus normal shot choices for the same player. Hold out entire discs, players and days before fitting. Report errors in forward and lateral position over time, apex, duration, landing and turn direction. A single endpoint cannot distinguish drag from a different nose angle or wind. Start with fixed-speed comparisons when diagnosing a problematic mold.

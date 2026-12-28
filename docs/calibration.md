# Disc data and calibration

Reviewed 28 December 2026. This demo contains 62 named molds from seven manufacturers, plus the four editable profiles. A prediction describes a possible shape for a particular release. A trustworthy probability of matching a user's throw would need independent observations and a defined error tolerance. The interface instead reports the data behind the active calculation.

## Two separate data sets

[Catalog](../src/data/catalog.ts) contains a stable key, manufacturer, mold, four flight numbers and a link to the particular listing. [Calibration](../src/data/calibration.ts) holds dimensions and any usable aerodynamic observations separately. The demo has no external data connection. The sample catalog is independent of third-party disc databases. There are no branding assets, listings for purchase, ads or tracking.

[The resolver](../src/lib/mold.ts) checks both the key and the reference ratings. A missing calibration row is valid. An old identifier or edited ratings cannot select a study by coincidence. If a separate catalog is used later, map provider IDs explicitly to these keys after checking variant, plastic and tooling. Avoid fuzzy name joins. Preserve the source and date for every addition.

- The manufacturer pages linked per disc are the source for all ratings. The reference Innova listings include DX Aviar and DX Roc, with Star listings for the other eight. Different plastic runs may have different numbers. Discmania dimensions and ratings describe the current collection listing, including the newer P1, P2, MD1, MD3, FD and DD3 tooling.
- Diameter and rim width are listed for all 62. Height and rim depth are available for 32. The source for each size is the product listing unless a separate link is supplied. Innova dimensions use the manufacturer's disc guide. For Discraft and Kastaplast the second link points to a specific Infinite Discs listing. Unknown fields stay unknown. A generic profile assumes a 212 mm diameter.
- Diameter drives area, torque arm, spin estimation, inertia and collision radius. Only the diameter is used for the rendered disc scale in the horizontal plane. The other dimensions are descriptive. A rim width alone cannot identify how mass is distributed. Users can supply diameter and weight in Disc setup. No maximum legal weight is used as the disc's actual mass. Weight persists for comparisons, so check the weight stamped on your disc.
- The displayed 2/4 or 4/4 counts size fields, independent of flight evidence. Two molds with identical ratings, diameter and no further calibration will fly identically here. Even an exact dimensional match cannot guarantee that the same tooling, plastic or wear was used.

## Where the aerodynamic data comes from

| Mold | Additional input in the default calculation | Limits |
| --- | --- | --- |
| Innova Aviar | Lift slope 0.044 per degree | Historic sample, exact variant unknown |
| Discraft Buzzz | Lift slope 0.041 per degree | Inferred match to “Buzz” by brand, name and dimensions |
| Discraft Flick | Lift slope 0.038 per degree | Stationary specimen |
| Innova Wraith | Lift slope 0.040 per degree and modeled inertia | Extra three-throw fit is opt-in |
| Innova Firebird, Roadrunner, TeeBird | Fits to three different computed airflow profiles and modeled inertia | Geometry of individual reference shapes, no validation on a particular production run |
| Other molds | Published diameter plus ratings model | No mold-specific aerodynamic fit applied |

The **Ratings** setting keeps the same diameter but uses generic coefficients and inertia. Study inputs replace the corresponding values before applying the same small estimates for dome, wear and plastic. The controls allow a comparison at the same release. The default mass, technique and spin are assumptions unless set by the user.

### Tunnel observations

[N. Kamaruddin, Dynamics and Performance of Flying Discs, University of Manchester, 2011](https://pure.manchester.ac.uk/ws/portalfiles/portal/54511821/FULL_TEXT.PDF#page=111), tables 4.1 and 5.6. Multiply the slope per degree by 180/π for the solver. These were stationary specimens. Applying a full stationary pitching-moment curve directly to spinning flight can produce implausibly strong turn, so only lift slope is taken for the four matching profiles. The thesis gives 212 mm diameter and 9 mm rim width for its Roc. [Innova's current Roc](https://www.innovadiscs.com/disc/roc/) is 217 and 12 mm. Its historical slope is deliberately excluded.

### Computed driver shapes

K. E. T. Giljarhus, M. T. Gooding and J. Njærheim, [Disc golf trajectory modelling combining computational fluid dynamics and rigid body dynamics](https://doi.org/10.1007/s12283-022-00390-5), Sports Engineering (2022), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The paper identifies the Star Firebird, Roadrunner and Wraith in §2.1. The accompanying [Shotshaper numerical profiles](https://github.com/kegiljarhus/shotshaper/tree/c99e7a511b48f1290e7d6e34676785d5830b8522/shotshaper/discs) also identify a model based on the TeeBird. The separate Shotshaper repository is GPL-3.0. No upstream simulator code, mesh or coefficient array is shipped here.

For Firebird, Roadrunner and TeeBird we computed independent unweighted least-squares summaries for this solver from nine samples at −4° through +12° in 2° steps. Fit lift and moment to an intercept and α, drag to an intercept and α(α + 0.1), with α in radians. To reproduce the summaries from a local copy of the numerical files, run the following command.

```sh
bun scripts/fit-airflow.ts /path/to/shotshaper/shotshaper/discs
```

The three files are cd1, cd5 and fd2, respectively. All use a 211 mm reference diameter. The specific axial inertias in m² are 0.007485, 0.007616 and 0.007577, with 0.007465 for the Wraith reference dd2. Multiply by selected mass in kg and by the square of the diameter ratio, assuming similar relative mass distribution. The TeeBird product diameter is 212 mm. Airflow fits describe the reference shape even when a user changes diameter. Curves outside the fitted incidence range are extrapolations.

### Star Wraith flight observations

The three right-handed backhand throws in §3.1.2 used different Star Wraith specimens in a 4.8 m/s tailwind. The [field comparison](flight-model.md#three-tracked-throws) describes how observations were converted to signed coordinates and used to fit a single set of effective coefficients. The experimental option exposes that fit only for the Wraith. It is particularly sensitive to changes in relative airspeed. In the 24 m/s calm flat-release comparison below, the experimental fit finishes 24.9 m right while the default model finishes 4.4 m right. The throws used for the fit cannot establish which model extrapolates better.

Run `bun scripts/compare-molds.ts` or append a mold name such as `Wraith`. The comparison holds speed at 24 m/s and height at 1.1 m and uses a level field, calm air, 175 g discs, RHBH, 8° launch and 0° nose. These are simulation results in metres. Right is positive.

| Default profile | Flat carry | Flat lateral | 10° hyzer carry | 10° hyzer lateral |
| --- | ---: | ---: | ---: | ---: |
| Firebird | 85.6 | −11.7 | 78.7 | −19.6 |
| Roadrunner | 77.6 | +21.6 | 98.7 | +7.2 |
| Wraith | 106.5 | +4.4 | 97.2 | −21.9 |

## Optional contact model

Flight only stops at the first ground or water contact and ignores obstacles. With ground physics enabled, the solver sweeps the disc radius against cylinders at the generated trunk positions, including during rolls and slides. A hit dissipates energy and deflects the velocity. Heights follow terrain. Branches, baskets, buildings and miscellaneous scenery have no collision model. Water absorbs the disc. Carry is horizontal distance to the first ground or water contact, even after a trunk hit. The final marker and drift use the resting position. The straight-line distance from tee to rest can be shorter than carry.

The [contact solver](../src/physics/contact.ts) uses one estimated grass surface. A shallow impact can start another aerodynamic arc. A sufficiently vertical, aligned disc can enter rolling motion. Its initial rolling speed follows conservation of angular momentum about the contact point, using the current signed spin and axial inertia. Rolling follows a banked-wheel approximation with slope and drag. At low speed it transitions to sliding with kinetic friction. Grass length, wetness, softness, bark restitution and late-stage wobble are not measured. The point-contact convention matches the flight-only endpoint and approximates the disc center at ground level at the instant of impact.

[UC Berkeley's rolling disk](https://rotations.berkeley.edu/the-rolling-disk/) describes the ideal constraint. [Innova's roller guide](https://www.innovadiscs.com/tips/get-rolling-the-fundamentals-of-throwing-rollers/) and [Vortica's skip discussion](https://www.vorticadiscgolf.co.nz/single-post/how-golf-discs-behave-when-they-skip) give qualitative context. The surface constants are design estimates.

For better evidence, prioritize independently published test throws, manufacturer cross-sections, measured inertia, or force and moment curves with angle, units, reference area and reference length. Record the variant and rights to reuse each source. This demo neither solicits nor uploads user throws.

> **WITHDRAWN — earlier throwing study.** The release-direction error invalidated the original comparisons. The current project is a frame-only measurement viewer; this document is retained as historical working material and must not be used as a current design recommendation.

# Pumpkin trebuchet — preliminary build study

**15 September 2026 · Revision 0.2 · For review with your teacher**

## Recommendation

Start the build discussion with a **stationary, hinged-counterweight timber trebuchet**, a **7-foot pivot**, a **removable one-piece arm**, and capacity to investigate **360–450 lb of plates**.

**450 lb (five 45s per side)** remains the review candidate, at about **186 modelled feet** with the nominal 12 lb pumpkin. It is now a **borderline** choice rather than a comfortable one: with the lightest 8 lb pumpkin its gross-section bending stress reaches about **625 psi**, above this study's own **600 psi screening filter**. **360 lb (four 45s per side)** stays inside every study filter at about **137 ft** and is the safer starting point unless the arm section is increased or a reviewer accepts the higher stress.

### What changed in Revision 0.2

Revision 0.1 selected the release moment with the **forward direction reversed**. The search therefore graded an early, low, backward-travelling release as the best throw and never considered the normal overhead release. Every range, release and load figure in Revision 0.1 came from that wrong release point and should be discarded.

With the correct overhead release the same machine throws roughly **twice as far** — the 450 lb candidate moves from a reported 97 ft to **186 ft** — and the release is now at about **41°** from **21.9 ft** up, instead of 62° from 5.6 ft. Loads moved less but not negligibly: the peak sling resultant more than doubled and gross bending stress rose from 470 to **625 psi**, which is what pushes the 450 lb candidate past the study's stress filter.

Two findings are flagged for your teacher rather than acted on here. First, the 450 lb candidate now exceeds the 600 psi filter at the light end of the pumpkin range. Second, a geometry already present in this study's own screened results — a shorter short arm with a longer hanger and shorter sling — produced **more range at lower load** than the retained candidate. Reworking the recommendation around it was deliberately left out of this revision.

This is a **candidate for engineering review, not a proven global optimum or construction-ready plan**. No budget or outdoor height cap was supplied. Enlarging the allowed structure changes the answer. The finite study compared practical geometry envelopes, several counterweights, and nominal gross-section loads; it did not certify the timber, connections, foundation, release hardware, or fabrication.

The local 3D viewer is at **http://127.0.0.1:8765**. Its controls run an actual coupled-motion calculation. It is a 3D visualization of **planar rigid-body dynamics**, not a three-dimensional structural finite-element analysis.

## 1. Requirements and assumptions

| Item | Basis |
|---|---|
| Projectile | User estimate: 8–16 lb pumpkins; 12 lb nominal |
| Counterweight | Variable; original proposal eight 45 lb plates, 360 lb |
| Transport | Must pass through an 8 ft garage door |
| Operation | Taller operation outdoors permitted |
| Mechanism | Stationary launch base; no walking trebuchet |
| Materials | Primarily timber; steel at heavily loaded mechanisms |
| Life | About ten intended launches, plus necessary commissioning |
| Fabrication | Welding may be available; teacher consultation pending |
| Budget/location | Unspecified; costs below are US-dollar planning allowances |
| Plate geometry | Assumed iron plates: 17.5 in diameter, about 1.3 in thick each |
| Pumpkin diameter | Assumed 9, 10, 11 in for the 8, 12, 16 lb cases; measure these |

The plate dimensions must be checked against the actual plates. For example, Rogue lists 45 lb iron plates at 17.5 in diameter and 1.3 in thick. Five occupy about **6.5 in per side**, before spacers, retainers, and hanger structure. Bumper plates can be substantially thicker. [Rogue iron plate dimensions](https://www.roguefitness.com/rogue-olympic-plates), [Rogue competition plate dimensions](https://www.roguefitness.com/rogue-competition-plates).

## 2. Does more counterweight help?

The following is a fairer weight comparison than changing every dimension between rows: **all rows use the same candidate geometry and two-ply 2×10 arm**. Each pumpkin gets its own numerically selected release time. Ranges are measured horizontally from the pivot to first ground contact; they are not calibrated field predictions.

| Plates | Per side | Model range: 8 lb | 12 lb | 16 lb | Largest pivot resultant across these pumpkins |
|---|---:|---:|---:|---:|---:|
| 270 lb | 3 × 45 | 132 ft | 85 ft | 57 ft | 833 lbf |
| 360 lb | 4 × 45 | 196 ft | 137 ft | 96 ft | 1,492 lbf |
| **450 lb** | **5 × 45** | **248 ft** | **186 ft** | **136 ft** | **2,391 lbf** |
| 540 lb | 6 × 45 | 291 ft | 230 ft | 174 ft | 3,540 lbf |
| 720 lb | 8 × 45 | 357 ft | 303 ft | 245 ft | 6,554 lbf |

With the release corrected, the projectile mass matters far more than Revision 0.1 suggested: at 450 lb the modelled spread across the 8–16 lb pumpkins is 248 to 136 ft, not 103 to 91 ft. The worst pivot load in each row now also occurs with the **lightest** pumpkin, because a light projectile absorbs less of the counterweight's energy and leaves more of it to be arrested by the structure.

At the nominal pumpkin mass, moving from 450 to 540 lb buys about **44 modelled feet**, while the worst sampled pivot load rises about **48%**. Moving from 450 to 720 lb buys about 117 feet and multiplies that worst pivot load by about 2.7. This is why the recommendation does not simply choose the greatest counterweight.

**450 lb is a borderline compromise, not a mathematical optimum.** Only the 270 and 360 lb rows keep every sampled load inside the study's own numerical filters; 450 lb passes on pivot and hanger force but reaches about 625 psi with an 8 lb pumpkin against a 600 psi filter, and 540 lb and above exceed all three. More refined optimization, a deeper arm section, or a different frame could change this. The 360 lb option is the one this revision can defend without qualification, at a cost of roughly 49 nominal feet in this geometry.

The broader distance-only searches included 7 ft and 9 ft pivots, respectively limiting total arm length to 14 ft and 16 ft. At 12 lb and 360 lb plates, the rounded distance-seeking candidates produced about 208 ft and 249 ft, but roughly 3,521 and 2,761 lbf peak pivot loads, at about 1,376 and 1,609 psi — more than double the stress filter used here. Those are **not the lower-load candidates recommended here**. They demonstrate that adding height and chasing range can increase structural demands considerably. These searches were finite and did not establish global convergence.

## 3. Candidate geometry to review

All lengths below are distances between mechanical centers, not finished cut lengths.

| Parameter | Review candidate |
|---|---:|
| Pivot above operating ground | 7 ft |
| Pivot to sling attachment, long side | 8 ft 11 in |
| Pivot to counterweight hinge, short side | 2 ft 10 in |
| Hinge to plate-stack center | 2 ft 0 in |
| Sling attachment to pumpkin center when taut | 8 ft 3 in |
| Total mechanical arm span | 11 ft 9 in |
| Arm section used in calculation | Two side-by-side 2×10s; actual combined 3 × 9.25 in |
| Assumed arm mass | About 71 lb, before unmodelled arm fittings |
| Plates / uniform hanger model | 450 lb / 15 lb |
| Preliminary ground footprint allowance | About 12 ft long × 5 ft wide; final stability design required |

The arm section is a **mass/stress study section**, not permission to select arbitrary lumber or merely screw two boards together. The model assumes both plies share the load. The axle saddle, hinge fitting, inter-ply connections, grain, moisture, and defects must be checked.

### Getting through the garage door

Keep the fixed support assembly below a measured clearance target such as **7 ft 8 in**, allowing room for bearing housings and handling. **Remove the entire arm/hanger assembly and unload the plates for transport.** The one-piece arm can be carried horizontally through the doorway, subject to actual door width and turning space.

The cocked counterweight and arm can extend above 8 ft even with a 7 ft pivot. The arm tip's geometric upper envelope is approximately **16 ft**, and the sling/projectile require additional clearance. The doorway limit is not an operating-envelope limit. Measure the opening, floor transitions, turning space, and storage arrangement before finalizing the frame.

Prefer removable arm, trough, and outriggers over an arm splice. If a taller version is chosen later, its tower extension and full-height bracing must be designed together; adding a short extension atop an existing post is not an adequate connection design.

## 4. Loads, stress, and strain

For the **450 lb candidate**, across the modelled 8–16 lb pumpkins:

| Quantity | Largest sampled value |
|---|---:|
| Main pivot resultant, both supports together | About 2,391 lbf |
| Counterweight hinge resultant | About 2,458 lbf |
| Sling resultant at the pumpkin | About 368 lbf |
| Arm bending moment | About 2,227 lb-ft |
| Gross-section bending stress | About 625 psi |

That 625 psi is the study's first check to fail: it exceeds the 600 psi numerical filter used in the screening search, and it occurs with the **lightest** 8 lb pumpkin. At the nominal 12 lb pumpkin the same candidate sits at about 595 psi, right on the line. A deeper arm section, a lower counterweight, or a reviewer's accepted allowable stress are the three ways out; this study does not choose between them.

The maximum in each row can occur at a different time or with a different pumpkin. A symmetric ideal arrangement would approximately divide the pivot resultant between two supports; misalignment and lateral loads can upset that division. The sling number is the **combined resultant**, not a rated capacity for each cord.

The calculation includes the launch and **three seconds of post-release arm/counterweight motion**. It excludes impacts, jammed bearings, a snagged sling, dry firing, accidental release, frame motion, lateral whipping, and sling forces after release. These are additional design cases, not zero-load cases. Counterweight deceleration can dominate the loads, which is also emphasized by published trebuchet force analysis. [Horsdal, internal forces](https://arxiv.org/html/2510.18789v1).

### Timber screening

For a rectangular section, `S = width × depth² / 6` and nominal bending stress is `σ = M / S`. The assumed two-ply section has `S ≈ 42.78 in³`. With an **illustrative** elastic modulus of 1.3 million psi, 625 psi corresponds to about **0.00048 strain**, or **481 microstrain**. This is an elastic material estimate, not a predicted crack threshold, a deflection result, or a safety factor.

Allowable stress must come from the actual species, grade, dimensions, moisture condition, and relevant adjustments. Holes, bearing/crushing, splitting, bolt groups, shear, lateral stability, and load-sharing still need analysis. Clear-wood breaking strengths cannot substitute for graded-lumber design values. [American Wood Council: design values](https://awc.org/faq/where-can-i-find-design-values-for-lumber-and-glued-laminated-timber-3/), [USDA Wood Handbook](https://research.fs.usda.gov/fpl/wood-handbook).

### Steel pivot screening

The main shaft's unsupported span matters as much as its diameter. As a transparent **example only**, take a 2,400 lbf central transverse load on a simply supported 28 in span:

| Solid shaft diameter | Nominal bending stress, before stress concentrations |
|---|---:|
| 1.5 in | About 50,700 psi |
| 1.75 in | About 31,900 psi |
| 2 in | About 21,400 psi |

This uses `M = load × span / 4` and `σ = 32M / (πd³)`. It excludes shock allowance, grooves, holes, combined loads, fit, shaft deflection, and bearing misalignment. **A 2 in solid shaft is a size to investigate, not a finalized specification.** Material condition matters: one supplier lists different yield values for cold-finished and TGP 1045. Require actual material properties and a reviewed detail. [1045 material guide](https://www.onlinemetals.com/en/product-guide/alloy/1045).

Use a fabricated steel saddle/load-spreading assembly at the arm and steel bearing seats attached into the braced frame. Keep supports close to the arm while clearing the entire plate/hanger sweep. Independently check bearing internals, housing, attachment bolts, and load direction; a bearing catalog rating does not rate the timber mounting. [SKF housing load guidance](https://cdn.skfmediahub.skf.com/api/public/0901d196805374db/pdf_preview_medium/0901d196805374db_pdf_preview_medium.pdf).

The **weight shaft is a separate design**. Check its overhung bending and the hanger cheeks, not just shear. Use positively retained plates and spacers. Do not assume a nominal 2 in solid bar fits Olympic plates: 2 in is 50.8 mm, while one manufacturer's opening is 50.4 mm. The actual bore and shaft/sleeve fit must be measured.

### Frame and ground support

The frame needs bracing in the throw direction and sideways. A wide base does not automatically make it stable. Resolve the time-varying horizontal and vertical pivot reactions into the feet, include total machine weight and center of gravity, then check sliding, overturning, foot uplift, soil pressure, and attachment loads. The present fixed-pivot solver cannot prove these checks. Operating wheels would change the model; removable transport wheels should be unloaded from the firing load path.

## 5. Materials and cost planning

**No local quotes were available.** The following are allowances for a robust school/shop build, not a priced, approved bill of materials. Final quantities depend on the reviewed frame and joints. Do not buy the steel from the screening diameters alone.

| Group | Planning material allowance | Estimated cost, excluding paid fabrication |
|---|---|---:|
| Timber and plywood | Two 12 ft arm blanks; base rails; doubled A-frame members; transverse bracing; rated plywood gussets/trough. Roughly 20–25 assorted framing boards and one sheet, subject to layout | $250–450 |
| Steel mechanisms | Main axle, weight shaft/sleeves, hinge pin, saddle, hanger cheeks, mounting plates, spacers and positive retainers | $180–350 |
| Bearings and housings | Two main units plus suitable hinge support/bushings | $140–280 |
| Structural connections | Reviewed through-bolt groups, load-spreading plates/washers, nuts and approved timber fasteners | $100–200 |
| Cocking equipment | Load-holding winch, rated line/strap and reviewed attachment hardware | $150–260 |
| Sling/pouch | Low-stretch cord, abrasion protection, pouch material and spare sling | $40–80 |
| Trigger and loading lock | Independently retained latch and a positive mechanical loading support | $80–160 |
| Feet and handling | Ground pads, blocking, detachable handling hardware | $50–100 |
| **Subtotal** | Before contingency, plates, tax, shipping, labor and engineering | **$990–1,880** |
| **With 15% contingency** | Rounded planning range | **$1,150–2,200** |

Source anchors: a current national Home Depot listing shows 2×8×12 SYP at $15.38 and a 2×6×12 SPF listing at $12.92; these are price examples, not selected structural grades. A Dutton-Lainson DLB1200A brake winch is listed at $158.75. [2×8 listing](https://www.homedepot.com/b/Lumber-Composites/2x8/12-ft/2-in-x-8-in/N-5yc1vZbqpgZ1z0n4w4Z1z0ywxxZ1z1rkyw), [2×6 listing](https://www.homedepot.com/b/Lumber-Composites-Dimensional-Lumber/2x6/12-ft/6-in/N-5yc1vZc3tcZ1z0ywy6Z1z1rkokZ1z1rkyw), [winch listing](https://www.dutton-lainson.com/proddetail.php?cat=15&prod=14932).

That winch also has a **50 lb minimum operating load**. It is only a price/reference example: verify the entire cocking geometry and minimum/maximum line loads before choosing it. The lifting device is not a substitute for the independent mechanical loading lock.

At the cited Rogue price of **$185 per pair of 45 lb iron plates**, new plates add approximately:

- 360 lb: $740.
- 450 lb: $925.
- 540 lb: $1,110.

Thus a fully new 450 lb build could be roughly **$2,075–3,125**, before tax/shipping, hired fabrication, and engineering. Already-owned or borrowed plates change this substantially. School-shop materials can reduce cash expenditure; hired steel fabrication may add several hundred dollars and needs a local quote. A securely enclosed scrap-steel counterweight may cost less than new gym plates, but changing its mass distribution requires updating the model.

Allow for a machine weighing **several hundred pounds before counterweights**, potentially approaching **800–1,100 lb assembled** depending on the final frame and steel. This is a rough stock-based handling allowance, not a weighed bill of materials. Split it into manageable unloaded modules; do not plan on carrying the loaded machine through the doorway.

## 6. Changes most likely to help

1. **Keep the arm one piece.** Detach it for transport instead of adding a high-load arm splice.
2. **Use a freely hinged, compact counterweight assembly.** Avoid unnecessarily long shaft overhangs. Thin iron plates help keep the supports closer together.
3. **Spend effort on release repeatability.** Sling length, pouch fit, friction, and pin geometry affect real range. A 45° pin bend is not the same as a 45° projectile launch angle. The model's nominal best release is about 41° above horizontal, at roughly 21.9 ft above the ground and 0.98 s after the counterweight is let go.
4. **Control arm mass without guessing at timber strength.** In this model, increasing timber density from 500 to 650 kg/m³ reduces the nominal candidate from about 186 ft to 167 ft. A lighter engineered arm might improve performance, but unreviewed tapering, drilling, or laminating is not justified by this rigid-body calculation.
5. **Use consistent pumpkins.** Weigh and measure each one. For distance-only scoring with no minimum weight, smaller pumpkins are worth testing; this study does not establish the best pumpkin outside the supplied 8–16 lb range.
6. **Add height only with a reason.** A 9 ft pivot increased range in the distance-focused search but required a different arm and significantly greater calculated loads. It adds module joints and longer bracing. It is not the first upgrade I would choose for ten launches.

## 7. Ten-launch use and commissioning

Ten throws reduce lifetime wear requirements; they do **not** reduce the single-throw strength requirement. Budget time and materials for commissioning separately from the ten desired launches.

Have the teacher arrange a competent mechanical/structural review of the load path and launch setup. Before full-load operation, the review needs to cover the arm and its attachments, both shafts, bearings, hanger/plate retention, frame stability, loading lock, winch geometry, trigger, and full moving-part clearances.

Use a controlled progression from reduced counterweight with a representative projectile. Do not use dry firing as a benign test: removing the projectile changes the motion and residual energy. Keep the loaded system mechanically supported during setup, and use remote release from the site's agreed protected position. Establish the exclusion area for misrelease, backward throws and component failure as well as the intended landing area; this range model is not a safe-distance boundary.

After each trial inspect for timber splitting/crushing, joint movement, permanent axle bend, fastener movement, plate-retainer movement, and sling damage. Stop to investigate changes. Record projectile mass/diameter, counterweight, sling setting, actual landing distance, wind, and slow-motion side video. Those measurements are what make a subsequent optimization useful for the real build.

## 8. What the simulation actually does

Three generalized coordinates describe the arm angle, hanger angle and sling angle. A mass matrix includes a distributed uniform arm, a uniform hanger, and the plate stack's disc rotational inertia. The solver first enforces the pumpkin's contact with a horizontal trough, detects lift-off, then integrates the taut sling until a release chosen within its **first forward sweep**. Negative-tension states and the modeled ground violations are rejected. After release, the pumpkin follows gravity plus quadratic aerodynamic drag. The arm and counterweight continue for three seconds for load recovery.

The code recovers forces from acceleration and distributed beam bending from force balance. It is consistent with the multi-body approach described in the research literature, but its implementation and results have **not been validated against this physical machine**. [Trebuchet motion and force treatment](https://arxiv.org/html/2510.18789v1), [experimental study](https://arxiv.org/html/2502.19442v1).

The flight drag equation uses air density 1.225 kg/m³ and assumed `Cd = 0.6`, referenced to the pumpkin's frontal area. A pumpkin is not a calibrated sphere. Changing Cd from 0.4 to 0.9 gives about 195 to 174 ft for the nominal candidate; this is **one sensitivity check, not a confidence interval**. Pre-release aerodynamic loss, pouch/rope mass, and joint/trough friction are omitted from the default calculation. [NASA drag equation](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/drag-equation/).

Other limitations: perfect planarity and fixed frame; no arm flexure feedback, joint backlash, release-pin contact simulation, full 3D collision detection, wind, pumpkin deformation, or structural failure. The 3D timber/steel frame is schematic and is not a fabrication drawing.

Validation checks completed: positive-definite mass matrix, force/torque balance, ideal mechanical energy conservation, trough constraint, integration step convergence, analytical zero-drag projectile comparison, and a release that is confined to the first sling sweep **and** required to be the forward, overhead throw. These are software/physics consistency checks, not a physical proof test.

### Files and reproducibility

- `analysis/model.py`: coupled mechanics, ballistic flight, load recovery.
- `analysis/weight_study.py`: bounded, distance-seeking geometry searches by weight.
- `analysis/screened_study.py`: finite search for lower-load examples; its 2,500 lbf / 600 psi numerical filters are **study filters, not allowable capacities**.
- `analysis/final_cases.py`: fixed-candidate counterweight/pumpkin comparison and sensitivity cases.
- `analysis/test_model.py`: numerical checks.
- `analysis/final-cases.json`, `analysis/sensitivity.json`, `analysis/recommended.json`: reproducible results.

**Next information needed for construction release:** measured plate/pumpkin geometry, actual door/transport dimensions, selected lumber grade and condition, final steel layout and material, available fabrication, budget/local quotes, and teacher/qualified-reviewer acceptance of the detailed structural design.

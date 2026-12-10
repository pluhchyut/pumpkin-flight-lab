# Pumpkin Flight Lab

An interactive trebuchet simulator and frame measurement viewer. The stationary timber frame is **96 inches tall × 96 inches long**, outside to outside; width defaults to 48 inches.

## Run and build

```sh
npm install
npm start
# http://127.0.0.1:8765
npm test
npm run build
```

The build creates `dist/`, including local Three.js dependencies. Python serves this exact static output locally. Vercel serves the same files; the deployed simulator requires no Python runtime, server process, or API. Only the optional Google Fonts stylesheet uses an external asset service.

- `/`: pumpkin simulator
- `/web/frame.html`: original clickable frame measurement viewer

## Controls

All wood is nominal 2×6 (actual 1½ × 5½ inches), including the arm and three flat trough boards. Hover over a board in either view to see its length and section; tap on touchscreens. Brace tooltips distinguish centerline length from the full board extent. Frame uprights are 90½ inches long; cross rails are outside width minus 3 inches.

Adjust pumpkin and counterweight mass, sling length, arm dimensions, pivot height, frame width, pumpkin diameter, release timing, drag, and wind. Launch, pause, scrub the replay, select a camera, or change playback speed. The launch log retains the last 10 initiated throws for this visit. Counterweight comparison holds other geometry constant and searches release timing for each of eight weights; it is not a structural or cost optimization.

## Physics

`web/physics.js` implements a planar rigid-body model displayed in a 3D scene. The beam, hinged counterweight assembly, and attached sling are three coupled angular coordinates. A pivoted linear solve gives angular acceleration from the Lagrangian mass matrix, gravity, and velocity terms. A constrained frictionless trough phase ends when normal force becomes zero. RK4 integration uses 1.5 ms steps with event refinement at lift-off. The massless sling must remain taut. Only upward, forward releases that land downrange are accepted.

Automatic release samples the first valid forward sweep and refines the best region with ballistic drag included. The timing slider adds an offset to that sampled best time; it does not represent a physical release-pin angle. After release, arm/counterweight dynamics continue without the pumpkin load. The sling is hidden; the mechanism stops at its first modeled floor contact. The pumpkin is integrated separately to first ground contact using gravity and optional quadratic wind-relative drag. The X direction exposed to the viewer and reported distance are both downrange-positive.

Assumptions: rigid uniform arm with actual 1.5 × 5.5 inch section and density 500 kg/m³; 15 lb uniform hanger; 17.5-inch solid-disc plates fixed to the hanger; 7-inch-high frictionless trough (2×6 rails on edge plus flat 2×6 boards); 1.225 kg/m³ air; assumed drag coefficient 0.6. The model omits frame flex, bearing friction, pin contact, pumpkin deformation, and full 3D collisions with the frame. Dimensions shown are illustrative, not a load-bearing design. The arm sweeps above the 8-foot frame; actual garage clearance must be measured.

Background: [Horsdal, The swinging counterweight trebuchet: On scaling and optimization](https://arxiv.org/html/2303.01306v1). The browser solver is an independent implementation of coupled rigid-body mechanics, not a calibrated replica of that study.

## Verification

Tests cover frame bounds, a closed-form vacuum ballistic solution, drag and wind signs, forward launch direction for 8/12/16 lb pumpkins, constraint lengths, energy drift, timestep convergence, timing changes, invalid releases, and the counterweight sweep. Browser checks cover launch/replay, settings, invalid input recovery, comparison, frame navigation, and mobile rendering.

Earlier files in `analysis/` are withdrawn historical work following the initial release-direction bug. They are excluded from deployment and are not the current simulator's results.

## Deploy

`vercel.json` selects a static `dist` build. `.vercelignore` excludes historical studies and local tooling. From the linked project directory:

```sh
npx vercel deploy --prod
```

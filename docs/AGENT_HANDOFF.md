# Aditi’s Creative Space — development handoff

**Snapshot taken 27 December 2026, updated 30 December 2026.** Continue the existing immersive portfolio for Aditi Kale. The local experience is implemented as a complete loop: desk, wormhole, a small walkable city with nine buildings, Aditi’s home, a return portal and the desk again. The new walk, the clickable front door and the sculpted nose are committed on `feature/gait-door-nose`, one commit per phase, and are neither merged nor pushed; see section 13 of the development log. The main outstanding work is real portfolio content, physical-device testing, live Sanity configuration and publication. The WebGL fallback is implemented and has regression tests.

## Start here

- The Git and npm root is `C:\Users\acer\OneDrive\Desktop\portfolio\aditi-portfolio`. The parent folder contains personal photos and a separate lockfile. Work inside the repository.
- At inspection, `main` and `design-improvements` both pointed to `9ab678a`, “Completing the UI changes”. The earlier checkpoint is `b97f307`. The working tree was clean before this document was added. The two later milestones have not been committed. Recheck `git status -sb`, `git log -5 --oneline`, local changes and `AGENTS.md` before editing. The instruction file was empty at this snapshot.
- Preserve existing changes. Keep personal photos local and outside the web root. The owner chose local character production and deferred account sign-in. No publication or external photo upload was performed during the recorded development work.
- Keep the experience a continuous, original 3D journey. Prioritize the work itself, readable content and straightforward controls. Preserve the gallery shortcut, keyboard and touch support, reduced motion and all ten stops without WebGL.

## The visitor experience

1. **Workspace.** Aditi sits at a wooden desk, smiles, blinks and waves. The room includes a glowing monitor, keyboard, mouse, books, plants, mug, stationery, art, shelves, window light and string lights. The introduction includes two entry points. The monitor in the 3D scene and **Want to know more?** start the tour. **View my work** opens the gallery directly.
2. **Transition.** A GSAP timeline turns Aditi toward the screen, increases its glow, pushes the camera forward and flies through a real tube that winds, turns round its axis and carries orbiting particles. Speed builds and then eases off. Visitors can return home during the sequence. Reduced motion skips the flight.
3. **Paris.** A small neighbourhood surrounds a plaza, with streets, gardens, the Seine, bridges and the Eiffel Tower. Scrolling and swiping walk Aditi along the streets, and the camera follows. Buildings carry signs and floating names, react to the pointer and open their door while their panel is being read. Closing a panel leaves the visitor where they are. The navigation bar, left/right arrows, Page Up/Down and Home/End provide shortcuts. **Studio** returns to the workspace. The river, clouds, boat, balloon and birds move. The moon button switches to evening. Visitors can select a building to visit it, the balloon to lift it, or Aditi for a wave.
4. **Home.** At the last stop, **Step inside** or a click on the front door itself opens it. The door glows and opens a little under the pointer. Aditi walks in, a portal wakes on the wall, the camera flies through a shorter tunnel and the desk returns. The loop can be repeated. Reduced motion and still-image mode go straight to the desk.

Every stop has a link: `#` followed by its slug below. The earlier `#work` and `#experience` links still work. Browser Back and Forward follow the journey.

| Stop | Building | Slug | Content |
| --- | --- | --- | --- |
| 0 · Paris | City overview | `paris` | Arrival and invitation to explore |
| 1 · About | Le Studio | `about` | Biography, optional philosophy |
| 2 · Journey | Hôtel Étoile | `journey` | Roles, optional education, highlights |
| 3 · Skills | La Fabrique | `skills` | Skills, optional tools |
| 4 · Content | Ciné Histoires | `content` | Optional videos, stories and writing. Empty until added |
| 5 · Design work | Atelier Lumière | `design` | Projects in the design category |
| 6 · Projects | Grande Halle | `projects` | All other projects |
| 7 · Contact | Café des Fleurs | `contact` | Invitation and email |
| 8 · Connect | Le Club | `connect` | Social links |
| 9 · Home | Chez Aditi | `home` | Front door and return portal |

The visual direction is warm, dreamy, stylized 3D with editorial typography. The palette combines cream, sand, terracotta, muted blue, olive and charcoal. Local fonts are Fraunces for display type, DM Sans for body copy and Caveat for the signature. Audio is opt-in. Web Audio synthesizes music, ambience, keyboard and portal sounds. Volume and fullscreen controls are available where supported.

## Technology and source map

The public app uses React 19, TypeScript 7, Vite 8, Three.js 0.187, React Three Fiber 9, Drei 10 and GSAP 3. Sanity Studio is a separate app with its own package and lockfile. The scripts use Playwright Core and installed Chrome. Node 22.20.0 was present during inspection. Studio declares its own Node 24 development dependency.

| Area | Files and responsibilities |
| --- | --- |
| App shell | `index.html`, `src/main.tsx`, `src/App.tsx` mount React, detect WebGL 2, coordinate app state, focus and entry actions. |
| Navigation | `src/hooks/useJourney.ts` owns studio → launch → flight → paris → entering → homeward → landing, and holds each flash until the next scene is drawn. `src/hooks/useRoute.ts` turns scrolling, swipes, keys and direct choices into walks between stops 0–9. |
| Rendering | `src/components/Scene.tsx` handles loading, recovery and stills. `Viewport.tsx` in the same folder loads the canvas, models and Paris module. `Sharpness.tsx` adapts resolution to frame rate. |
| Desk and tunnel | `src/scenes/landing/Workspace.tsx` handles camera, lighting and monitor interaction. `studio.ts` and `props.ts` build the room. `src/scenes/Travel.tsx` contains the tunnel geometry, shader and particles. |
| Paris | `src/scenes/paris/Paris.tsx` renders the city and actor. `plan.ts` is the map: places, streets, lamps, trees and routes. `views.ts` holds the camera position for each stop. `city.ts`, `architecture.ts` and `buildings.ts` generate the setting. `path.ts` moves the camera and Aditi, and knows how high the ground is under her feet (`ground`). `Labels.tsx` draws the floating names. `Atmosphere.tsx` holds everything that moves, plus the sky, river and light shaders. `mood.ts` holds materials that glow in the evening. |
| Character | `src/components/Aditi.tsx` selects poses, greetings and head tracking. `src/lib/cast.ts` blends the GLB clips. `src/lib/gait.ts` adds the walk on top of them: steps, planted feet, hips, shoulders and arms. `Placeholder.tsx` is an earlier scale dummy. The live experience uses the custom GLB. |
| Content and controls | `src/components/Portfolio.tsx`, `RouteBar.tsx`, `Controls.tsx`, `src/styles.css` and `src/lib/score.ts`. |
| Shared assets | `src/lib/model.ts` and `surface.ts` provide geometry, material, texture, shadow and batching helpers. `detail.ts` holds finer parts such as tiles, shutters, railings and chairs, and `dressing.ts` says where loose props and lawns are. `pbr.ts`, `displace.ts`, `garden.ts`, `silhouette.ts`, `march.ts` and `tier.ts` are described under Rendering below. `public/` contains GLBs, scene stills, SVG artwork, favicon and font licenses. |
| CMS | `src/data/profile.ts` defines sample content and the profile shape. `src/cms/usePortfolio.ts` fetches and validates published data. `studio/sanity.config.ts` defines the editor and singleton. |
| Delivery | `vite.config.ts`, `vercel.json` and `.vercelignore`. The public build output is `dist/`. Browser captures are stored in `checks/`. |

## Content and publication status

**Treat every career, project and achievement claim as sample material until Aditi verifies it.** Flora Flower House and Orbit use original SVG examples. Plum Post, Paper Kite and the Little Sky showcase are fictional. The email uses the reserved `.example` domain. Current social links lead to platform homepages. The sample project links open local illustrations.

The public app starts with local examples. It reads the published Sanity document whose ID and type are both `portfolio`. Missing configuration, network errors, timeouts or incomplete records leave the sample profile visible. The editor covers name, welcome, introduction, biography, working philosophy, skills, tools, projects with a design or project category, content links, education, images, roles, achievements, contact copy, email and socials. The schema and reader require at least one project. Experience is optional and has its own empty state.

When the owner is ready, configure the app and Studio from their respective `.env.example` files. Use matching project and dataset values in `VITE_SANITY_PROJECT_ID`, `VITE_SANITY_DATASET`, `SANITY_STUDIO_PROJECT_ID` and `SANITY_STUDIO_DATASET`. The default dataset is `production`. Keep secrets out of browser variables. Set up allowed origins, Studio authentication and editor roles. Publish verified content, check the public view and turn off the sample label only when appropriate.

Vercel settings target the public Vite app. Studio is hosted separately. Live login, permissions, publishing, deployment and the public URL remain unverified. See [SETUP_GUIDE.md](SETUP_GUIDE.md) for the detailed account steps.

## Running and testing

Run these commands in PowerShell from the repository root. Use `npm.cmd ci` for a fresh checkout or when dependencies need restoring.

```powershell
npm.cmd run dev
```

With the dev server running on port 5173, use a second terminal for browser tests.

```powershell
npm.cmd test -- cta sound
npm.cmd test -- sizes mobile fast route
npm.cmd run test:experience
npm.cmd run test:living
npm.cmd run test:pose
npm.cmd run test:gait
npm.cmd run test:plan
```

To save time, `test:experience` accepts `fallback`, `loss`, `webgl` or `failed-model`, and `test:living` accepts `tunnel`, `city`, `home`, `door`, `swipe`, `slow` or `links`. `test:gait` needs no browser: it walks every route at 30, 60 and 120 frames per second and fails if a planted foot slides, sinks or a joint jumps. Add `-- --all` for the figures of each walk. `node scripts/face.mjs` captures close-ups of her face for review. Run at most two browsers at once. More can exhaust memory or trip the 12-second scene timeout.

For production verification, run `npm.cmd run build` and then `npm.cmd run preview`. Set `$env:URL='http://127.0.0.1:4173'` in the test terminal if the preview uses that port. Check Vite’s actual address. The tests expect Chrome. Inspect the screenshots in `checks/` alongside test results.

For Studio, run `npm.cmd --prefix studio ci` on a fresh checkout, then `npm.cmd --prefix studio run dev` or `npm.cmd --prefix studio run build`. The optional `scripts/cms-check.mjs` uses intercepted responses and expects a preview built with `VITE_SANITY_PROJECT_ID=localdemo`. Keep this mock setting out of production.

### Rendering and asset maintenance

- **Shader uniforms:** React Three Fiber copies an object passed as a `uniforms` prop, so later changes never reach the shader. Create the `ShaderMaterial` in code and attach it with `<primitive>`, as `Travel.tsx` and `Atmosphere.tsx` do.
- **Bind pose:** the exported character's default pose is seated. Change poses through `Cast` so blend weights always add up to one.
- **Shadows and shading:** city shadows are drawn once, in three passes on arrival, because neither the sun nor the buildings move. The shadow camera in `Paris.tsx` is fitted to the streets; widen it if the town grows. Aditi is left out of that map (`casts={false}`). Her moving shadow comes from `src/lib/silhouette.ts`: a coarse outline, drawn from the sun into a 512 px target every second frame and laid on sunlit ground only. It fades in the evening, when the soft contact shadow grows instead. Never add a second light that casts shadows. Most scenery uses Lambert materials: per-pixel cost is the limit on integrated graphics. `fuse()` merges static parts and draws the ones added last first, so add details after the wall they sit on.
- **Hero materials:** `src/lib/pbr.ts` makes the few physically based materials. `userData.live` keeps `fuse()` from flattening them. Reflections go to these materials alone: setting `scene.environment` would change Aditi's skin. Roughness is packed into the blue channel of the normal map, so an ordinary normal map will not work there. `dye` and `coat` move paint colours into vertices, so that many colours share one material.
- **Repeated detail:** `scatter()` in `src/lib/garden.ts` draws copies as instances, one group per area. Add instances to `world` outside `fuse()`, which would collapse them to a single copy. Merged railings, chairs and tiles stay merged: a trial with instanced quay railings gained nothing.
- **Water:** `swell` in `src/lib/displace.ts` feeds both the river shader and the boat. Change waves only there. They fade out within 1.2 m of the quay walls.
- **Ray marching:** `src/lib/march.ts` holds the portal and the light at the desk window. The portal takes at most 36 steps. The window light is marched at a quarter of the size, because at full size it cost 5 frames per second. It lies behind Aditi and the monitor, so the depth test keeps it off both.
- **Two tiers:** `rich` in `Viewport.tsx` starts false on phones (`src/lib/tier.ts`) and turns false for good when `Sharpness` falls below 0.4. Without it there are no grass, flowers, leaves or window light, and the portal shows the flat swirl.
- **Resolution:** `Sharpness.tsx` replaces Drei’s `PerformanceMonitor` with `flipflops`, which counted good readings towards its fallback and permanently blurred healthy machines.
- **City layout:** edit `plan.ts` or `views.ts`, then run `test:plan`. It checks every route, camera, tree and lamp for collisions, and also the crates, café tables and lawns listed in `src/lib/dressing.ts`. Add new loose props there.
- **Shared models:** geometry created in code and attached with `<primitive>` is never freed automatically. Build it once at module level.
- **CSS:** avoid the `font` shorthand alongside `font-variation-settings`. The production minifier reorders them and resets the headline style.
- Aditi is an original doll-like model, built in code from the owner’s reference renders. No reference image is included in the app. The shared `public/models/aditi.glb` uses rigid joints, a skinned dress and seven clips named `SeatedIdle`, `LookAtVisitor`, `Wave`, `SmileBlink`, `Monitor`, `StandingIdle` and `Walk`. Preserve clip names, scale and orientation or update the animation controller accordingly.
- **Joints of the walk:** `Pelvis` carries both hips, `AnkleL` and `AnkleR` carry the feet, and `HemL` and `HemR` inside the knees carry the lower dress. The hem joints rest while Aditi sits or stands and are only turned by `gait.ts`. If you change a leg length in `scripts/aditi.mjs`, update `body` in `gait.ts`.
- **Walking speed:** all constants are in `pace` at the top of `src/hooks/useRoute.ts`: 2.3 metres per second, steps of 0.9 m, 0.7 s to reach full speed, and the longest walk shown in full (13 m). Longer ways are bridged by light after 2.5 m and resume 3.5 m before the stop. `hurry` is the boost for impatient scrolling. Angles and foot timing are in `angles` and `STANCE` in `gait.ts`.
- **The `Walk` clip** only holds the carriage of the body. `Walker` in `gait.ts` turns distance covered into steps, so her feet cannot skate if the speed changes. It undoes its pose before the mixer runs (`restore`) and applies it afterwards (`solve`).
- Regenerate the character with `node --experimental-strip-types scripts/aditi.mjs`. It needs local Chrome, because `scripts/paint.mjs` paints the face, denim and hair textures on a canvas. Motion and export helpers live in `scripts/motion.mjs` and `scripts/export.mjs`. Clone the model with `SkeletonUtils.clone`, or the dress stays behind. The eyes and lips are painted patches just above the sculpted face. If you change the `Smile.scale` track, keep its z value at 1 or more, or the lips sink into the face. The desk scales Aditi separately in `Workspace.tsx`. Regenerate `public/models/eiffel.glb` with `node --experimental-strip-types scripts/tower.mjs`.
- The fallback uses 22 local WebPs: the desk and ten city stops in two orientations, the latter under `public/images/city`. The ten earlier city stills remain in `public/images` but are no longer used. It keeps the same accessible content and navigation when WebGL is unavailable, a model fails or the context is lost. After 12 seconds of loading, the stills take over only until 3D is ready. A context lost in the background is rebuilt when the visitor returns, up to three times (`useRecovery` in `App.tsx`). Reduced motion retains 3D where possible and renders on demand.
- After changing cameras, models, lighting or scenery, build and start the production preview. In another terminal run `npm.cmd run stills`, review all 22 captures, then rebuild. This prevents the fallback from showing stale views.

## Suggested next build order

1. Run the current app and baseline checks. Review the whole trip in normal and reduced motion. Preserve the direct gallery route and confirm the character, panel, tower and navigation remain visible on small screens.
2. Collect approved artwork, project descriptions, actual links, biography, skills and contact details. Check longer real copy, missing optional fields and keyboard navigation. Consider whether a CMS outage on the live site should show the last verified content instead of samples.
3. Profile loading, memory and frame rate on real phones and laptops. The Three.js bundle is lazy-loaded but still triggers Vite’s large-chunk advisory. Inspect touch scrolling, orientation changes, audio and browser compatibility on physical devices.
4. Connect Sanity and verify the full publish-to-site workflow when authorized. Test a Vercel preview, confirm content rights and contact links, then arrange public launch with the owner.

Sections 11, 13 and 15 of the development log list the checks that were run on the current build, and what remains untested.

Further references include [PROJECT_SPEC.md](PROJECT_SPEC.md), [ASSET_MANIFEST.md](ASSET_MANIFEST.md) and [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md).

# Asset manifest

| Asset | Source and format | Rights and status |
| --- | --- | --- |
| Aditi | scripts/aditi.mjs, paint.mjs and motion.mjs → public/models/aditi.glb | Original geometry and painted textures, a skinned dress and seven animation clips. In use. Modelled by eye from the owner’s reference renders, which are not included. The earlier model remains in Git at 9ab678a. |
| Four photographs | User, original JPEGs in the parent directory | Private visual references only. Not distributed or uploaded. |
| Eiffel Tower | scripts/tower.mjs → public/models/eiffel.glb | Original lattice model. In use. No third-party model files. |
| Room, illustrations, props and city | src/scenes and src/lib, procedural Three.js and canvas textures | Original. In use. |
| Colour, normal and roughness maps, reflected sky | src/lib/pbr.ts, surface.ts and src/scenes/paris/city.ts, painted on canvas when the page loads | Original. In use. No downloaded textures or HDRIs. |
| Grass, wild flowers, fallen leaves | src/lib/garden.ts, procedural geometry | Original. In use, except on phones. |
| Sky, river, evening lights, boat, balloon, birds | src/scenes/paris/Atmosphere.tsx, GLSL and procedural Three.js | Original. In use. |
| Portal | src/scenes/Travel.tsx, tube geometry, GLSL and particles; the doorway at Home in src/lib/march.ts | Original. In use. |
| Flora, Orbit and favicon | public/images and public/flower.svg, SVG | Original samples. Replace project art and links in Studio. |
| Responsive stills | scripts/stills.mjs → studio WebPs under public/images and twenty under public/images/city | Local captures of the original scenes. Shown while loading and in fallback mode. |
| Earlier city stills | public/images: river, cafe, atelier, hotel and quay, two sizes each | Captures of the previous riverside. Kept, no longer used by the app. |
| Studio, portal and Paris audio | src/lib/score.ts, Web Audio synthesis | Original notes, filtered noise and sound effects. Opt-in with volume control. |
| DM Sans, Caveat, Fraunces | Fontsource packages, local WOFF2 | SIL Open Font License. See the bundled font licenses. |

The commissioned code and original artwork carry no separate third-party asset license. Third-party software retains the licenses distributed by its maintainers. Review rights to any new photos, project imagery, fonts or recordings before publishing.

## Character workflow

The approved workflow keeps portraits on this machine. Geometry and motion are reproducible here without cloud credits. [Meshy multi-image generation](https://docs.meshy.ai/en/api/v2/multi-image-to-3d) can output a GLB from several views, but would require sharing reference data with a service. That path and Tripo were left unused. Mixamo rigging was unnecessary because the local model has its own joint hierarchy. [Blender glTF export](https://docs.blender.org/manual/en/latest/addons/import_export/scene_gltf2.html) is an optional future art workflow. A replacement must match the scale, facing direction and clip names expected by Aditi.tsx.

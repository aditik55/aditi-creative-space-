# Run the portfolio

Open PowerShell in the aditi-portfolio folder. The public app uses Node 22.20 or later. The installed dependencies and generated models are already on this machine.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open the local address Vite prints. Select the glowing monitor or **Want to know more?** to enter Paris. **View my work** jumps directly to the gallery. Select an illustration for the full preview and close with Escape or the close button. Scroll or swipe to move. Left and right arrows step between stops. Home and End jump to the first and last stops. Select **Studio** to go back. The moon button turns on the evening lights. Select a building or its name to walk there, and close a panel to look around. **Step inside** at the last stop leads back to the desk. Add `#about`, `#journey`, `#skills`, `#content`, `#design`, `#projects`, `#contact`, `#connect` or `#home` to the address to open a stop directly. Your operating system’s reduced motion preference skips the tunnel.

For a production check, run `npm.cmd run build` followed by `npm.cmd run preview`. Chrome is required for the scripted checks. With the dev server on 5173, run `npm.cmd test -- cta` for the animated path or `npm.cmd test -- fast route mobile` for the small-screen tour and gallery. Tests capture screenshots under checks. Set `$env:URL='http://127.0.0.1:4173'` to target a production preview.

## Browser and fallback checks

With the site running, use `npm.cmd run test:experience`. It exercises destination navigation, the gallery dialog, volume keys, touch swipes, small screens, missing WebGL, lost contexts and failed downloads. The tests write local captures to checks. `npm.cmd run test:living` checks the moving tunnel, evening mode, building clicks, the way home and direct links. `npm.cmd run test:plan` checks the city map for collisions. `npm.cmd run test:pose` checks character blending and `npm.cmd run test:gait` checks the walk, both without a browser. The separate `npm.cmd test -- cta sound` covers normal motion and the sound and fullscreen controls.

If the renderer, models or cameras change, build the site and run the production preview at port 4173. In a second terminal, run `npm.cmd run stills` to capture the workspace and ten city stops for portrait and landscape. Add `-- phone` or `-- desktop` to capture one orientation. Build again to include the new WebPs. The default still capture uses local Chrome. Preview and test scripts accept the URL environment variable.

## Enable editing after sign-in

1. In [Sanity Manage](https://www.sanity.io/manage), create a project and a public dataset called **production**. Use this dataset only for information intended for publication. Copy the project ID.
2. Copy the two .env.example files to .env.local in their respective directories. Paste the ID into VITE_SANITY_PROJECT_ID in the app and SANITY_STUDIO_PROJECT_ID in studio. Keep the dataset names the same. Both configurations use public identifiers. Never add a token or password to a browser environment file. See [Sanity environment variables](https://www.sanity.io/docs/studio/environment-variables).
3. In the project’s API settings, allow the actual local portfolio and deployment origins to read data. Add the local Studio origin, typically http://localhost:3333, with credentials. Only grant credentialed access to trusted Studio origins. See [Sanity CORS](https://www.sanity.io/docs/content-lake/cors).
4. Start the editor in a second PowerShell window at the app root.

```powershell
npm.cmd --prefix studio ci
npm.cmd --prefix studio run dev
```

5. Sign in with the project owner account. Give editors only the access they need through the project's [member roles](https://www.sanity.io/docs/user-guides/roles). The separate Studio uses Sanity authentication and server-side permissions. Public visitors have no write credential. Studio's document menu limits editing to the portfolio singleton. Menu restrictions alone do not provide authorization.
6. Choose **Edit my portfolio**. Complete the Introduction, Work, Experience and Contact tabs. Include at least one project with a cover and an HTTPS link. Experience, education, tools, philosophy and content links are optional. Each project can be marked as design work or a project, which decides the building it appears in. Keep the sample label enabled until the information is real. Click Publish. Restart the public site after changing environment settings, then reload to see published changes.
7. If the dataset is empty or unavailable, the site uses clearly marked examples. Test the email, social profiles, image rights and project URLs before sharing the portfolio. To host the editor separately, run `npm.cmd --prefix studio run deploy` after sign-in, then confirm the Studio origin in Sanity.

## Public site on Vercel

The public build is ready for later deployment. Sign in when ready and import the repository in Vercel with the directory containing vercel.json as the project root. The build runs `npm run build` and serves dist. Set VITE_SANITY_PROJECT_ID and VITE_SANITY_DATASET before building with published content. Only the public site belongs here. The separate Studio has its own build and sign-in. Verify a preview on both a phone and laptop before making it public. See [Vercel’s Vite guide](https://vercel.com/docs/frameworks/frontend/vite).

## Model sources

Run `node --experimental-strip-types scripts/aditi.mjs` and `node --experimental-strip-types scripts/tower.mjs` from the app root to regenerate the bundled GLBs. The first opens local Chrome briefly to paint textures. No image upload, Blender installation or external model service is required. The two generators use Three.js geometry, indexed mesh export and local keyframes. The portrait references are outside the app. None is copied by the build.

# Run the portfolio

Open PowerShell in the aditi-portfolio folder. The public app uses Node 22.20 or later. The installed dependencies and generated models are already on this machine.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open the local address Vite prints. Use **Want to know more?** to enter Paris. Scroll or swipe to move. Left and right arrows step between stops. Home and End jump to the first and last stops. Select **Studio** to go back. Your operating system’s reduced motion preference skips the tunnel.

For a production check, run `npm.cmd run build` followed by `npm.cmd run preview`. Chrome is required for the scripted checks. With the dev server on 5173, run `npm.cmd test -- cta` for the animated path or `npm.cmd test -- fast route mobile` for the small-screen tour and gallery. Tests capture screenshots under checks. Set `$env:URL='http://127.0.0.1:4173'` to target a production preview.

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
6. Choose **Edit my portfolio**. Complete the Introduction, Work, Experience and Contact tabs. Include at least one project with a cover and an HTTPS link. Keep the sample label enabled until the information is real. Click Publish. Restart the public site after changing environment settings, then reload to see published changes.
7. If the dataset is empty or unavailable, the site uses clearly marked examples. Test the email, social profiles, image rights and project URLs before sharing the portfolio. To host the editor separately, run `npm.cmd --prefix studio run deploy` after sign-in, then confirm the Studio origin in Sanity.

## Model sources

Run `node --experimental-strip-types scripts/aditi.mjs` and `node --experimental-strip-types scripts/tower.mjs` from the app root to regenerate the bundled GLBs. No image upload, Blender installation or external model service is required. The two generators use Three.js geometry, indexed mesh export and local keyframes. The portrait references are outside the app. None is copied by the build.

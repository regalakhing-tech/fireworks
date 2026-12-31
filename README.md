# Goodbye 2026

An interactive New Year fireworks show built with React, TypeScript, Three.js, React Three Fiber, Drei, GSAP, GLSL, Tailwind and Web Audio. The application is static. It needs a WebGL 2 browser and a local or hosted HTTP server.

## Run locally

Use Node.js 22.13 or newer with npm.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. Tap or click one of the rockets, then choose **SINDIHAN NA!**. **Palitan** clears the selection. The numbered keys 1–3 and arrow keys select a rocket. Enter starts the chosen launch, Space pauses or resumes it, and Escape returns to the street.

Use **Sinturon ni Hudas** for a strip of virtual firecrackers or **Fountain** for a shower of sparks. Both are short street effects. The speaker controls sound. The orbit icon reduces motion, including the camera orbit and launch shake. The fullscreen button appears when supported by the browser. Sound starts on interaction. **SABAY-SABAY NA!** launches all three rockets together immediately. Finishing this sequence marks all three as launched. The tab's session storage holds only the completed rocket IDs.

## Build and test

```sh
npm run build
npm run preview
```

Use the Vite preset on Vercel with the project root as the working directory. The build command is `npm run build` and the output directory is `dist`. No API credentials or server-side functions are required.

The automated checks require Google Chrome. They start and close their own local servers. Screenshots are written to `artifacts/`.

- `npm test` selects each rocket and the combined finale. It seeks through the GSAP timeline to verify countdown values, rendering, pause and resume, replay, and session progress.
- `npm run test:production` builds the app and runs a complete, unaccelerated Dr Broom launch with a mobile touch viewport. It also captures square, landscape and desktop layouts.

## Project notes

- `src/animations/masterTimeline.ts` sets the timing. The clock runs from 0 to 37.4 seconds. The spark reaches the fuse at 6 seconds, launch begins at 9, flight enters slow motion at 11, and the main burst starts at 21.4.
- `src/components/Character.tsx` uses a procedural bone hierarchy with a two-segment leg solver. The boy and crawling pixel bot use locally constructed geometry.
- The neighborhood combines a generated distant environment texture, a projected wet road with custom lighting, and modeled foreground elements. The city lights and clouds on the globe are artistic effects.
- The BBM portrait in `public/textures/bbm.png` is the unaltered user-supplied image. The label and moving portrait use a cropped region at runtime. The green Dr Broom character was adapted from the supplied reference. The pixel mascot is an original drawing. The Claude Code $20/month card is a visual element only. No BBM speech or facial animation is generated.
- The Philippines MultiPolygon in `public/maps/philippines.json` is extracted from [Natural Earth, 1:10m countries](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_10m_admin_0_countries.geojson), public domain.
- Technology icons are bundled from [Devicon](https://github.com/devicons/devicon), with a custom Assembly badge and an Azure SQL Database icon for SQL. The license accompanies the icons. Update `src/config/programmingLanguages.ts` and run `node tests/icons.mjs` to refresh the SVG files. Run `node tests/textures.mjs` after changing icons, language names or map geometry. Chrome generates the two WebP textures in advance to avoid building them during playback. Both files are included in the deployment.
- The 3D typeface is bundled from Three.js examples with its license. UI fonts are locally bundled by Fontsource.


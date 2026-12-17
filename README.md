# Nemesis Automobiles

Who supplies the brake discs on this car? And would we approve that supplier?

That’s the idea behind Nemesis. You can pick a part on the 3D car, see who supplies it and check what’s holding up an approval. The demo has 49 groups of parts and 224 fictional suppliers.

![The Nemesis GT in the showroom](docs/landing.jpg)

## Run it locally

With **Node.js 24** installed, open a terminal in the project folder and run

```sh
node NemesisPulse.cjs
```

Open [http://127.0.0.1:4040](http://127.0.0.1:4040). The first time you start the app, the terminal prints two passwords. Save them somewhere private. Pick **Procurement manager** and use the manager password to try the review below. The **Administrator** account lets you invite managers and see the full audit log.

## Try the brake discs

In the 3D explorer, go to **Exterior → Brake discs → Aruna Brake Systems**. On a fresh run, the supplier scores **68**. A missing certificate accounts for 60 points, and the other 8 come from the quality rating.

Open **Edit & simulate**, mark the certificate as **Verified** and give it a future expiry date. The score drops to **8**. Hit **Cancel** and you’re back at 68. Save the change instead and you can enter a reason, approve the supplier and see both steps in the review history.

## How we built the car

We built the Nemesis GT in JavaScript. The wheels are a good example of how it works. We drew the [tyre profile](frontend/vehicle/geometry.mjs) with a few points and rotated that outline around the axle to give the tyre its shape. The rim, brake disc and caliper are separate pieces, so you can pull the wheel apart and select just the disc.

[WebGL](frontend/vehicle/webgl.mjs) draws the car on an HTML canvas. We used small programs called shaders to give the silver body its highlights and turn the selected part orange. The browser animates the parts with `requestAnimationFrame`. If WebGL is unavailable, a [software renderer](frontend/vehicle/projection.mjs) draws the same model.

The detail that ties it all together is the part ID. The disc on the car, the **Brake discs** entry in the catalogue and the supplier’s product list all use `brake`. That’s how a click on the car brings up the right suppliers.

## Why I used `.cjs`

The language is JavaScript. The `.cjs` extension tells Node.js to load the file as a CommonJS module. I used it on the server so I could keep the startup code simple. [NemesisPulse.cjs](NemesisPulse.cjs) loads the server with `require()` and starts it.

Node’s built-in HTTP and SQLite modules handle requests and store the reviews, so there’s no `npm install` step. The browser uses HTML, CSS and JavaScript modules (`.mjs`). Both sides use the [same scoring rules](shared/risk.mjs), so the preview and the saved review use the same calculation.

## A few useful commands

- Run `npm test` to check the app using a temporary database.
- Press Ctrl+C to stop the server. Your changes stay in `apex.sqlite` on your computer.
- If you lose the passwords, stop the server and run `node NemesisPulse.cjs --reset-passwords`. This resets both built-in accounts’ passwords and keeps your supplier records.

This is a local demo. Document checks are manual, and requests stay inside the app. Keep the database and CSV exports private. More details are in the [review and scoring notes](docs/DESIGN.md).

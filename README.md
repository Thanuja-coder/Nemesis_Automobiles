# Nemesis Automobiles

Nemesis connects an interactive 3D car to a supplier risk dashboard. Select a component to see who supplies it, inspect the reasons behind each score, and try a change before saving a decision.

![Nemesis GT in the interactive showroom](docs/landing.jpg)

## Run locally

Install **Node.js 24** and open a terminal in the project folder. The app uses built-in Node.js modules, including SQLite. It runs offline without an npm install.

```sh
node NemesisPulse.cjs
```

Open [http://127.0.0.1:4040](http://127.0.0.1:4040). On first startup, the terminal displays two randomly generated passwords. Save them privately.

| Sign-in option | What you can do |
| --- | --- |
| Procurement manager | Review suppliers, request evidence, approve or reject |
| Administrator | Maintain records, invite managers and inspect the audit log |

Both roles can explore the car, edit supplier records and export reports. **Sign up** requires a one-time administrator invitation.

## Try a supplier review

1. Sign in as **Procurement manager**. In **3D explorer**, open **Exterior → Brake discs → Aruna Brake Systems**.
2. The missing certificate contributes 60 points to a score of **68**. Approval is blocked. Enter a reason and select **Request documents**.
3. Choose **Edit & simulate**, set **Certificate status** to **Verified** and enter a future expiry date. The preview drops to **8**. The remaining points come from the quality rating.
4. Save the reassessment, add a reason and approve. Check **Review history** or sign in as **Administrator** to see the audit log.

## Project layout

| Folder | Contents |
| --- | --- |
| [frontend](frontend/) | Showroom, 3D models, supplier dashboard, forms, reports and styles |
| [backend](backend/) | Local HTTP server, browser assets and supplier API |
| [security](security/) | Password hashing, sessions, sign-in limits and invitations |
| [database](database/) | SQLite schema, sample suppliers and review history |
| [shared](shared/) | Component catalogue, input validation and scoring rules |
| [tests](tests/) | Risk, model, asset and API checks |

Run `npm test` to check the project with a temporary in-memory database. On Windows, `npm.cmd test` also works.

## Local data

The first run creates `apex.sqlite` with 224 fictional suppliers linked to 49 component groups. Stop with Ctrl+C. Restarting preserves changes. To reset the two built-in passwords, stop the server and run `node NemesisPulse.cjs --reset-passwords`.

Keep the database, passwords and exported CSVs private. This is a local demonstration. The [scoring rules](docs/DESIGN.md) illustrate a procurement policy. Staff check documents manually and document requests stay in the app.

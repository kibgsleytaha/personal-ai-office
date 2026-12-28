# Personal AI Office · Local edition

Mira coordinates six specialists for research, design, website development, walkthroughs, copywriting and outreach. Assign a task and follow the handoff on the office floor.

## Run on a Mac

1. Extract the entire ZIP. Install Node.js 20 or newer from https://nodejs.org.
2. Double-click Launch.command. Alternatively open Terminal in this directory and run `npm start`.
3. Open http://127.0.0.1:4173 if the browser does not open automatically. Keep Terminal open. Press Control+C to stop.
4. Try “Plan a homepage for a fictional dental clinic” in Simulation. The sample workflow uses no AI and creates no real deliverables.

No npm dependencies are required. Run `npm test` for isolated checks.

## Live work

Install and sign in to Codex CLI separately, restart the office and choose Codex Live. Live tasks can consume usage and write files. The CLI uses its configured model unless OFFICE_MODEL is set. This local edition does not include cloud hosting or a model subscription.

The continuous prospect queue is disabled by default. Setting OFFICE_AUTOPILOT=1 enables automatic work in Live mode. Leave it off for individual tasks. Gmail is optional and can send real messages and automatic replies once connected. Read GMAIL_SETUP.md before enabling. Keep phone access off on untrusted networks. Never expose the server to the public internet.

Task history and credentials stay in data/ and generated work goes in deliverables/. Never publish either directory. To customize delegation, add local instructions in OWNER_PLAYBOOK.md.

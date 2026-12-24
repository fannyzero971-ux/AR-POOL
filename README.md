# AR POOL
Run: install Node 18+, then `npm install && npm start`, and open http://localhost:3000

- Same Wi-Fi: other phones open `http://<computer-ip>:3000`.
- Over the internet: deploy this repo to a Node host with WebSocket support (e.g. Render: build `npm install`, start `npm start`). No API keys needed. Rooms live in memory, so run one instance.
- Practice without internet: open `client/index.html` directly (keep the `shared` folder beside `client`).

Controls: drag anywhere and pull back, release to shoot; return to the start point to cancel. With ball in hand, drag the cue ball first.

Rules are simplified: shots are not called, and an 8-ball potted on the break is re-spotted.

Not included yet: profiles, statistics, coins, shop, settings, music.

# Golden Mile

Explore Port Sol on foot or by car, take on driving challenges, and build a garage.

## Play offline

Open [Golden Mile.html](Golden%20Mile.html) in a desktop browser with WebGL enabled. The game is self-contained. Progress is saved in the browser.

Use WASD or the arrow keys to move, F to enter or exit a car, E to interact, and N to open the map. Press P for the controls.

## Development

Install Node.js and Python 3, then run these commands from the repository root.

```sh
npm install
npm test
npm run build
```

Edit `game.js` for gameplay and `shell.html` for the interface. Commit the rebuilt `Golden Mile.html` alongside source changes so the offline version stays current. The build includes the Three.js license from `THREE-LICENSE.txt`.

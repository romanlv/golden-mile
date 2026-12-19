# Golden Mile

Explore Port Sol on foot or by car, take on driving challenges, and build a garage.

## Play offline

Open [Golden Mile.html](Golden%20Mile.html) in a desktop browser with WebGL enabled. The game is self-contained. Progress is saved in the browser.

Use WASD or the arrow keys to move, F to enter or exit a car, E to interact, and N to open the map. Press P for the controls.

During free roam, press **Z** to visit South Gardens Stadium. You play for Port Sol against Vista’s number 9 in red. Your goalkeeper wears green. Aim toward either corner of the far goal to beat Vista’s orange goalkeeper. Both keepers can dive and knock shots back into play. Walk into the ball to dribble, aim with the mouse or arrow keys, and press **E** to shoot. Press **X** to slide toward a nearby ball and win it back. Tackles take 1.35 seconds to recharge. Press **Z** again to reset at midfield. Both goals keep score for the current session.

Press **Tab** to view your inventory and equip a tool. Buy supplies in **U → Supplies** and use them from **Tab**. Unused quantities are saved. **X** swings an equipped pickaxe on foot. On the pitch use **H** so **X** stays available for tackles. Face a target within two metres. Break windows, doors, streetlights, trees, cars and walls. Keep striking after the glass breaks to demolish the foundation. Reload the game to restore damaged scenery. Use **Y** for your house, **I** for your garage, and **O** for Vista Motors. Doors open automatically as you approach. Use **E** on foot at your house to enter or leave.

In Sol Supply, use **← →** to switch categories, **↑ ↓** to browse, and **Enter** to buy or equip. You can also click an item to preview it and use the purchase button. Upgrades are permanent. After buying nitro, hold **Shift** while accelerating. Release it to recharge. With Air Jump, press **Space** a second time in midair.

At dusk, nearby lights come on automatically. On foot, your flashlight follows your gaze. Press **T** to change the time of day.

Bank guards secure the cash after three mistakes or when the countdown expires. The countdown continues while choosing between vaults. After a robbery, guards chase you on foot near the bank and can recover the money.

## Development

Install Node.js and Python 3, then run these commands from the repository root.

```sh
npm install
npm test
npm run build
```

Edit `game.js` for gameplay and `shell.html` for the interface. Commit the rebuilt `Golden Mile.html` alongside source changes so the offline version stays current. The build includes the Three.js license from `THREE-LICENSE.txt`.

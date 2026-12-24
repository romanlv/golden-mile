# Golden Mile

Explore Port Sol and Palm Key City, build a garage, and fly between the mainland and the island.

[Play Golden Mile on GitHub Pages](https://romanlv.github.io/golden-mile/)

## Play offline

Open [index.html](index.html) in a desktop or tablet browser with WebGL enabled. The game is self-contained. Progress is saved in the browser.

Use WASD or the arrow keys to move, F to enter or exit a car, E to interact, and N to open the map. Press P for the controls.

### Tablet controls

Touch controls appear on tablets and whenever you touch the screen. Pressing a key switches back to the keyboard layout. Use the left stick to steer or walk, the pads on the right to drive and fly, and drag the scene to look around. Hints become buttons you can tap. Tap **☰** for shops, cars, jets and travel, or tap the map to enlarge it. Landscape gives the best view. On an iPad, use Share → Add to Home Screen to play full screen.

During free roam, press **Z** to visit South Gardens Stadium. You play for Port Sol against Vista’s number 9 in red. Your goalkeeper wears green. Aim toward either corner of the far goal to beat Vista’s orange goalkeeper. Both keepers can dive and knock shots back into play. Walk into the ball to dribble, aim with the mouse or arrow keys, and press **E** to shoot. Press **X** to slide toward a nearby ball and win it back. Tackles take 1.35 seconds to recharge. Press **Z** again to reset at midfield. Both goals keep score for the current session.

Press **Tab** to view your inventory and equip a tool. Buy supplies in **U → Supplies** and use them from **Tab**. Unused quantities are saved. **X** swings an equipped pickaxe on foot. On the pitch use **H** so **X** stays available for tackles. Face a target within two metres. Break windows, doors, streetlights, trees, cars and walls. Keep striking after the glass breaks to demolish the foundation. Reload the game to restore damaged scenery. Use **Y** for your house, **I** for your garage, and **O** for Vista Motors. Doors open automatically as you approach. Use **E** on foot at your house to enter or leave.

In Sol Supply, use **← →** to switch categories, **↑ ↓** to browse, and **Enter** to buy or equip. You can also click an item to preview it and use the purchase button. Upgrades are permanent. After buying nitro, hold **Shift** while accelerating. Release it to recharge. With Air Jump, press **Space** a second time in midair.

At dusk, your headlights and the lights on moving traffic and police cars switch on automatically. Crashes can break either headlight. Rally lights extend the range from 43 to 70 metres. On foot, your flashlight follows your gaze. Press **T** to change the time of day.

Bank guards secure the cash after three mistakes or when the countdown expires. The countdown continues while choosing between vaults. After a robbery, guards chase you on foot near the bank and can recover the money.

## Development

Install Node.js and Python 3, then run these commands from the repository root.

```sh
npm install
npm test
npm run build
```

Edit `game.js` for gameplay and `shell.html` for the interface. Commit the rebuilt `index.html` alongside source changes so the offline version stays current. The build includes the Three.js license from `THREE-LICENSE.txt`.

## Parker Solar Probe

Press **4** for a free arcade mission inspired by [NASA’s Parker Solar Probe](https://science.nasa.gov/mission/parker-solar-probe/). Steer with **WASD** or the arrow keys. Stay in each cyan ring until the scan completes. Four samples earn $150. Press **F** or **Esc** to return to your previous spot.

## Palm Key City

Press **8** to go downtown with your current car or on foot. The city is on the west coast of Palm Key. From the airport, head south past Departures and cross the runway through the Palm Key City sign. Follow the waterfront road to the promenade, or press **Q** to cycle through the five businesses. Stop by a marker and press **E** to interact.

- **Key Performance** installs permanent car upgrades. Press **9** in free roam to open the shop from anywhere. Use the arrows to browse and **Enter** to install. Quick steering improves steering response by 30% and sport suspension adds 15% grip. Upgrades also appear in Sol Supply and are paid for only once.
- **Palm Motors** delivers purchased cars on the island.
- **Island Supply** sells tools, supplies, and equipment.
- **Key Fuel** and **Reef Auto** refuel and repair your vehicle.

## Palm Key Airport

Press **5** from the title screen or free roam to visit Palm Key with your current vehicle or on foot. Press **5** again on the ground to travel back to East Airfield. Press **N** to see the island west of Port Sol. The two runway centre lines are 4,346 metres apart.

### Aircraft storage

Land at Palm Key with **5** and wait for a full stop. Unload any An-225 cargo with **E**, then press **R** to park your plane. Each aircraft has a dedicated hangar north of Departures. Doors open automatically as you approach and close when you leave.

Press **E** outside a bay to store its owned aircraft or retrieve it for takeoff. Stored aircraft are saved between sessions and marked in green on the map. Launching with an aircraft shortcut also clears its bay.

## Aircraft

Select **Jets** in Sol Supply (**U**) or Vista Motors (**O**). In free roam, press **1** for the F-16 Fighting Falcon ($200), **2** for the Sukhoi Su-57 ($250), **3** for the Antonov An-225 ($250), **6** for the B-2 Spirit ($250), or **7** for the Lockheed F-104 Starfighter ($225). Each shortcut opens the listing until you buy that jet, then takes you straight to the runway. Hold **W** for takeoff. Use **A/D** to bank and turn, **W/S** for speed, **Space** to climb and **Shift** to descend. In flight, press **5** to land at Palm Key or **L** for East Airfield. Once stopped, press **F** to exit. If you switch airports, you arrive on foot unless you transport your vehicle in the An-225. Your next flight departs from the local runway.

## Lockheed F-104 Starfighter

Press **7** to buy or fly the Starfighter. Hold **W** for takeoff and acceleration to its in-game top speed of 936 km/h. Use **Space** for a steep climb. Land at Palm Key with **5**, then press **R** once stopped to park in H05.

## B-2 Spirit

Each flight starts with six bombs. At 40 metres or higher, press **Q** to drop one. Hold **B** to follow the latest bomb and watch the explosion. Blasts knock down trees and street fixtures and break nearby glass. Land and relaunch to reload.

## McLaren 720S

Open Vista Motors with **O** and select the McLaren 720S ($250). Its active rear wing rises at speed and tilts farther under hard braking. Press **V** while stopped to test the 341 km/h top speed at East Airfield.

## ThrustSSC

Buy the twin-jet land-speed car at Vista Motors (**O**) for $250. Stop and press **V** to line up at East Airfield. Hold **W** for the 1,228 km/h run and switch to **S** at top speed to brake.

## Port Sol 10

Press **K**, **1**, then **Enter** to wear the original striped number 10 football kit with short curls. Existing saved looks are preserved until you choose a new one.

## An-225 cargo

Press **3** from a vehicle to bring it to the aircraft. The nose starts open with three pallets waiting on the runway. Press **Q** to switch between pallets and your vehicle before loading. Press **E** to load or hold **W** to load and take off. Press **H** to check the cargo hold.

Above 40 metres, **E** releases one pallet by parachute. Vehicles stay secured until landing. Press **5** or **L** to land, wait for a full stop, press **E** to unload, and then press **F** to drive your transported vehicle away. Unloaded pallets remain on the runway until the next An-225 flight or a reload.

## Motorcycle and Formula 1

Press **O** for the Honda CBR1000RR-R motorcycle ($70) and Ferrari SF-24 ($225). Use the normal driving controls. The bike leans into turns. Press **V** while stopped to try either vehicle at East Airfield.

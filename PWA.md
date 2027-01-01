# Roubaix v43 for GitHub Pages

Open the published game once while online. Wait for **Ready offline** at the bottom of the race menu. On desktop Chrome or Edge, choose **Install** when offered, or install from the browser menu. Browser support varies. Use a regular profile with hardware acceleration, WebGL 2 and site storage enabled.

## Start screen

Choose a **Race** (**Roubaix**, **Flanders**, or **Milano**) and then a **Mode** in **Race**, along with your team and rider. Set difficulty, weather, tyres, pressure, failures, sound and pedal assistance in **Setup**. Choose **Start race** from any tab or continue an existing save. The menu uses a small roster compiled from the game data. The service worker caches the race modules in the background. The game loads those modules and prepares the 3D scene when you start or continue.

## Graphics and storage

The initial game uses Portable textures. Screens up to 1280 CSS pixels wide start on **Steam Deck** (40 fps target, 800p Auto, 4× MSAA, motion blur, cached 3072 broad shadows). Larger screens start on **Desktop** (60 fps target, 1080p Auto, 4096 broad shadows). **Compatibility** targets Xbox/older GPUs (up to 720p direct renderer without shadows or post-processing). In **Graphics**, Auto follows the selected preset, or choose **720p**, **800p · Steam Deck**, **1080p**, or **1440p**. Text and controls stay at browser resolution. The app remembers resolution and graphics quality (older saved preset names migrate automatically). Select **Use HD** for all 27 original high-resolution maps (about 70 MB). The texture choice takes effect on the next race without reloading the menu. Choose **Use Portable** to reduce graphics memory use. Both packs stay available offline until site data is evicted or cleared. Browser saves remain local to the same device, profile and site. Clearing site data also deletes saves.

On Xbox, Edge should start in **Compatibility** even if you previously chose Desktop. If you see the race statistics over a blank scene, open the game with `?compat=1` appended to the address or select **Graphics → Compatibility**. Reload before starting the race to disable canvas antialiasing if you already played at a higher setting. This mode uses Portable textures, caps the 3D image at 1280 × 720, and skips shadows, road reflections and post-processing. If Edge cannot create a WebGL 2 context in this mode, the game automatically uses a simpler Canvas 2D view. The pause screen shows “Canvas 2D”. Open [the 2D game](https://nimad91-beep.github.io/roubaix-game/?canvas=1) to bypass WebGL entirely. This view keeps race rules, steering and team tactics, with simplified scenery, cameras and weather. It skips 3D texture decoding and uses a fixed resolution capped at 720p.

On Steam Deck, open Chrome in Desktop Mode, visit the site, and select **Steam Deck** (and set the Deck's screen refresh rate to **40 Hz** in Game Mode's performance menu for even frame pacing). Add Chrome as a non-Steam game and name the shortcut Roubaix. For Flatpak Chrome keep the existing Steam launch options and append the following after any existing @@ marker.

```
--app=https://nimad91-beep.github.io/roubaix-game/ --start-fullscreen
```

Use the same Chrome profile for setup and Gaming Mode. Choose a gamepad layout with trackpad mouse support. If Chrome cannot see the controller (empty on `hardwaretester.com/gamepad`), grant Flatpak read access to udev/devices (`flatpak --user override --filesystem=/run/udev:ro com.google.Chrome` or `--device=all`) or map the game's keyboard controls through Steam Input (`A`/`D` steer, `W` pedal, `S` brake, `Shift` sprint, `G` gel, `T` team order, `C` camera, `V` peloton, `P`/`Esc` pause). Verify offline launch before travelling.

To check steering, pause and move the left stick horizontally. The controller number should stay steady and X should move from negative on the left to positive on the right. Small movements inside the 18% dead zone show up in the percentages but do not steer. If buttons register and X stays at zero, check the shortcut’s Steam Input layout under Joysticks. Set Left Joystick Behavior to Joystick and its output to Left Joystick. The D-pad also steers.

If the stick moves but steering does not respond, pause with the stick centered, select **Calibrate steering**, push the left stick fully right, then release. The game saves the horizontal axis and direction for that controller in this browser. Check the Steering percentage by moving left and right. To reset, start calibration and press X. If the prompt never changes, check Steam Input or map stick left and right to A and D on the keyboard.

In a race, LB cycles team orders, RB uses a gel (start with 1, gain +1 every 20 km, carry up to 3), A sprints and X changes the view. Old sprint assignments on LB or RB are ignored. Photo mode still uses both bumpers to rotate.

## Build and publish

From the source root with Node 22 or newer, run

```sh
npm install --no-save --package-lock=false three@0.160.0 esbuild@0.28.2
node scripts/pwa.mjs
python -m http.server 8111 --bind 127.0.0.1 --directory builds
```

Visit http://127.0.0.1:8111/pages/ or run the following in a second terminal with Python Playwright and system Chromium installed.

```sh
python scripts/test-pwa.py http://127.0.0.1:8111/pages/
node scripts/compatibility.mjs
python scripts/xbox-canvas.py http://127.0.0.1:8111/pages/ builds/canvas.png
python scripts/xbox-ui.py http://127.0.0.1:8111/pages/ builds/xbox
```

For release, copy the contents of builds/pages/ (including .nojekyll and desktop/) to the root of the gh-pages branch. Keep index.html, sw.js and the assets together in one commit. Use the existing GitHub Pages branch deployment. The standalone HTML build commands in FINALE.md still work. The PWA replaces the older Pages packaging step. Opening index.html via file URLs cannot install the app.

Each build pins the HTML, JavaScript modules, manifest and icons by digest. An update waits for all game windows to close. When the menu announces an update, save your race, close all tabs and installed app windows, then reopen. A missing or changed HD pack falls back to Portable. Select Use HD to fetch missing maps. The worker only serves this app's named files within its directory.

## Graphics Lab

In Graphics, choose a resolution ceiling and a target of 30, 40 or 60 FPS. Fixed resolution is the default. Dynamic resolution scales the scene down to 60% per axis and recovers slowly when frame times settle. The dashboard shows recent FPS, frame time, P95, scene submissions, textures and approximate streamed geometry memory. These soft budgets exclude shared assets, textures and driver memory. Xbox keeps shadows and reflections off.

Run `node scripts/graphics.mjs` for controller and visibility checks and `node scripts/benchmark.mjs deck` for the six CPU scenery samples. Actual frame rates must be measured on the device.

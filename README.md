# Counter 2.1 • The Long Road

A single-player, offline, landscape 3D fighting game. Rin battles successive Kobalt units along a scrolling road. All 100 levels are open. Level N contains N successive opponents. Five palettes alternate as the campaign proceeds. Later encounters increase health and attack speed, and overhead attacks join slashes and thrusts from level 3.

## Playing

Open Settings on the title or pause screen. Drag any control, including the medkit, and adjust its size from 70% to 160%. Save persists the layout on this device. Cancel discards edits and Reset restores defaults in the editor. Overlapping controls slide to a free position. Tilt slightly to walk or farther to sprint. The character turns to face the direction of travel. A blue scan brings each opponent into play over 0.62 seconds. Movement remains available during the scan.


Tap Fight or choose a level. Drag the circular stick left or right to run. Hold towards a close opponent to pass through with a vault. They turn and pursue. Up triggers a jump kick and down guards. The right-hand controls are jump, punch, kick, guard and throw. Queue another punch during recovery for an uppercut. The burst icon lights up in throw range.

After a knockout, walk right to meet the next opponent. When close to a green kit, tap the plus to heal by up to 40 HP. At full health one kit can be stored. Leaving a kit behind is allowed. The campaign saves encounter checkpoints locally, not live mid-fight state. A loss restarts that level. Choosing a different level replaces the active checkpoint. The controls panel contains the soundtrack credit. Sound can be toggled on the title or pause menu.

Keyboard controls are A/D or arrow keys, S for guard, J for punch, K for kick, Space for jump, L for throw, H to heal, Escape to pause, Enter to resume.

## Development

Open assets/index.html in a WebGL browser. The Android package requires Android 8 or later with a WebGL-capable Android System WebView. It uses bundled assets and no network permission. Blender-origin geometry is indexed, and action curves, two-bone inverse kinematics and quaternion interpolation drive movement.

Run node test.cjs for simulated gameplay and campaign checks. These include 5,050 encounter transitions with forced knockouts, actual combat simulation, healing, retreat, pursuit, and retry. The tests do not benchmark phones. For a local Android test build install Java 17, zip, Android SDK platform 35 and Build Tools 35.0.0. Set ANDROID_HOME and run bash build.sh. The unsigned source tree contains no signing credentials. CI generates temporary test keys. Uninstall differently signed earlier releases before installing. This clears local saves.

GitHub Actions builds the signed test APK on push. Download Counter-Android from a successful run. A manual run or a commit containing [capture] also runs the packaged web game in headless Chrome and records a scripted fixed-step playthrough. The frame sequence is sampled at 30 fps and does not measure hardware frame rate.

## Music

Volatile Reaction by Kevin MacLeod (incompetech.com), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Original track](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400039). Adapted to a 60-second compressed loop with fades. See assets/CREDITS.txt. Effects are synthesized in the game.

# Counter

A single-player 3D fighting prototype. Rin faces Kobalt in a 60-second round. The standalone Android package uses the device WebView to draw the two fighters in WebGL. All geometry and animation are bundled. No network permission, analytics, account or server.

## Play

Start with **Fight** or choose **Watch Demo** to see the ten-second choreography in real time. Hold Guard as the robot raises the blade. Approach until Throw lights up, then tap it to perform a suplex. The throw has a four-second cooldown. Use pause to stop the timer or Rematch to reset.

| Touch | Keyboard |
| --- | --- |
| Left / right | A / D or arrow keys |
| Guard | Hold S |
| Punch | J |
| Kick | K |
| Jump kick | Space |
| Throw | L |
| Start / pause | Enter / Escape |

## Run and test

Open assets/index.html in a WebGL-enabled browser. The game is landscape. The Android build targets API 35 and requires Android 8 or later with a working WebGL-enabled Android System WebView.

Run `node test.cjs` with Node 20 or newer for the gameplay simulation. This uses stubbed DOM, audio and WebGL interfaces and exercises action transitions and draw submission. It does not replace a device test.

## Android build

Push the source tree including .github/workflows/android.yml to GitHub. Open Actions, Build Counter APK, then the most recent successful run. Download Counter-Android and extract Counter.apk. The workflow also supports manual dispatch. It compiles the Java launcher and packages the WebGL assets using Android SDK Build Tools.

Local build requirements are Bash, Java 17, zip, Android SDK platform 35 and Build Tools 35.0.0. Set ANDROID_HOME and run `bash build.sh`. The test build lives under out/. The CI runner creates an ephemeral test signing key. To replace a build signed with another key, uninstall the previous test app first. This project does not contain a release signing key.

## Artwork and implementation

assets/actors.js contains interleaved vertices, normals, colors and transform tracks for 35 animated parts at 24 fps, exported from an original Blender scene. assets/game.js contains the renderer, controls, match state, enemy behavior and procedural audio. The playable match uses sections of the authored motions. The cinematic video uses separate lighting, effects, camera work and stereo sound.

## Version 1.1

Live combat now uses continuous pose curves and two-bone inverse kinematics for arms and legs. A second punch queued during recovery chains into a rising strike. The robot varies between a slash and a thrust. The throw, recovery and demo sample the Blender animation with interpolated rotations. The renderer uses indexed meshes and cached floor artwork.

A manual workflow run, or a push whose commit message includes `[capture]`, also captures the packaged web assets in Chrome. The optional preview is a fixed-step simulation at 30 samples per second. It does not measure Android hardware performance.

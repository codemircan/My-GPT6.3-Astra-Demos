# Dust and Deception

**[Play Dust and Deception in your browser](https://dust-and-deception.vercel.app/)**

**Copper Ridge, 1887.** Three land deeds have gone missing. One is outside the saloon, one is at the western mine, and the last is at the eastern railway station. Recover all three in any order, then reach Red Ranch across the creek.

![Dust and Deception gameplay in Copper Ridge](./preview.jpg)

## Run the game

Download [index.html](./index.html) using GitHub’s **Download raw file** button, then open the saved file in a desktop browser with WebGL 2 enabled. The game loads Three.js from a CDN, so you need an internet connection. There is no build step.

The interface is in Turkish. The gold diamonds on the map mark your objectives. Approach a marker to collect its deed automatically. Once you have all three, follow the final marker to **Kızıl Çiftlik** (Red Ranch).

## Your crew

You control one character at a time. Each ability lasts six seconds and has a 16-second cooldown from activation.

| Key | Character | Ability |
| --- | --- | --- |
| 1 | Cole | **Depar** lets him sprint across exposed ground. |
| 2 | Rosa | **Gizlen** lets her pass through patrols undetected. |
| 3 | Hank | **Islık** distracts the guards and stops their patrols. |

Red cones show where guards are looking. If the detection bar fills, your active character returns to the starting area. The crew shares three chances. Collected deeds stay with the crew after a capture.

**First move:** Press **2** to select Rosa, press **F** to hide, then click the gold marker in front of the saloon.

## Controls

| Input | Action |
| --- | --- |
| WASD or left-click on the ground | Move directly or follow a calculated route |
| 1 / 2 / 3 or a portrait | Select a character |
| F | Use the selected character’s ability |
| C | Toggle crouching to reduce detection range |
| M | Expand or close the map |
| Left-click / right-click on the map | Look at a location / send the selected character there |
| Right-drag or arrow keys | Pan the camera |
| Mouse wheel / Q / E | Zoom / rotate left / rotate right |
| Space / R | Center on the selected character / reset the camera |
| P / H | Pause or resume / hide or show the interface |

## How it works

The game generates its terrain, buildings, characters, vegetation, and textures in JavaScript using Three.js, Canvas, and GLSL. A separate rendering layer animates the crew and patrols while the camera is stationary. A grid-based pathfinder routes characters around buildings and fences and across bridges.

The game code fits in `index.html`. The screenshot in this folder is only for the README.

If camera movement is slow, open the gear menu, set **Grafik** to **Düşük** (Low), and disable **Gölgeler** (Shadows).

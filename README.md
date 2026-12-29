# Liquid Wall

A wallpaper generator with a real 3D path tracer that runs in the browser. Make glass, satin and metal wallpapers at random, from a word, or from a picture, and save them as PNGs up to 8K.

![Glass capsules spelling MAC](screenshots/capsules-text.png)

| | |
|---|---|
| ![Glass lenses](screenshots/glass-lenses.png) | ![Liquid tubes](screenshots/liquid-tubes.png) |
| ![Folded silk](screenshots/folded-silk.png) | ![Fan blades](screenshots/fan-blades.png) |
| ![A star picture turned into 3D](screenshots/image-to-3d.png) | ![The app](screenshots/app.png) |

## Run it

Download `index.html` and open it in a browser with WebGL2. There is nothing to install. A dedicated graphics card makes it much faster.

## Modes

- **Random**: glass capsules, liquid tubes, folded silk, fan blades, glass lenses or ribbed glass.
- **Text**: spells a word in big capsules, liquid letters, or behind ribbed glass. Short words work best.
- **Image**: finds the shapes and colours in a picture, turns the shapes into 3D objects, renders up to 13 arrangements and stars the highest-scoring one.

Drag the preview to look around and double-click to reset. You can also change the colours, material, detail, light direction and brightness.

## How it works

- Light paths are traced through 3D geometry in a WebGL2 shader, with refraction, coloured absorption, dispersion, soft shadows and depth of field.
- Owen-scrambled Sobol sampling and light-panel sampling keep the grain down.
- Picture shapes are inflated by solving a membrane equation over their outline.
- Exports render in tiles, so large sizes don't need one huge GPU buffer.

## Change the code

Edit the files in `src/`, then rebuild `index.html` with Python 3:

```
python build.py
```

| File | What it does |
|---|---|
| `src/pt.glsl` | Path tracing shader |
| `src/engine.js` | WebGL set-up, sampling, glow and tiled export |
| `src/scenes.js` | Colours, lights, geometry and arrangements |
| `src/analyse.js` | Finds colours, direction and shapes in a picture |
| `src/ui.js` | Controls, preview and gallery |
| `src/letters.js`, `src/capsule-letters.js` | Letter shapes |
| `src/distance.js` | Distance transform |

The page layout and styles are in `build.py`.

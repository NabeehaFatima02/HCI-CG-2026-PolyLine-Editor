# Polyline Editor

A React + Vite polyline editor built for a graphics-style drawing assignment. The app lets users create and edit multiple polylines on a canvas, then enhance the scene with presets, moods, and helper tools.

## Controls

- `B` or `BEGIN`: start a new polyline
- `D` or `DELETE`: delete the nearest point
- `M` or `MOVE`: select the nearest point and move it to a new clicked location
- `P` or `MOVE PRESET`: select the nearest preset shape and move the whole preset
- `R` or `REFRESH`: clear tool state and redraw the canvas
- `Q` or `QUIT`: reset the canvas
- `Double-click` or press `B` again: finish the active polyline

## Features

- Draw and edit up to 100 polylines
- Move and delete vertices with mouse-based interaction
- Mood board that changes canvas styling and preset suggestions
- Build Ideas suggestion engine with mood-based preset shapes
- Drawing assistant with contextual guidance, quick actions, and hide/show support
- Build Ideas panel can be shown or hidden from the interface
- Preset shapes render with a distinct dotted style from hand-drawn polylines
- Presets spawn with a small offset and can be repositioned as whole shapes with `P`

## Run Locally

```powershell
cd D:\MidTermLab\polyline-editor
node_modules\.bin\vite.cmd
```

Then open [http://localhost:5173/](http://localhost:5173/).

## Notes

- In the browser version, `QUIT` resets the canvas rather than closing the app window.
- Preset shapes are fully editable after insertion.

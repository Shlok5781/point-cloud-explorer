# Point Cloud Explorer

A browser-based demo for exploring LiDAR-style point clouds and editing a 3D bounding box. It uses generated data for a small street scene.

## Features

- Interactive perspective, top, front and side views
- Shared cuboid position, size and rotation across views
- Four simulated sensor viewpoints
- Scan timeline with playback
- Export cuboid coordinates as JSON

## Run locally

Requires Python 3. From the project folder:

```sh
python3 -m http.server 8000
```

Open http://localhost:8000 in your browser.

Drag the perspective view to rotate it and scroll to zoom. Use Move or Resize in the side panel, then drag any orthographic view. Changes are saved separately for each scan while the page stays open.

## Tests

Requires Node.js 18 or newer.

```sh
npm test
```

Built with JavaScript, HTML, CSS and Canvas. The dataset and sensor views are synthetic; this is not a real LiDAR or camera recording. No proprietary code, data or assets are included. The current demo supports one editable cuboid and does not load external datasets.

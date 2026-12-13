# vr-sdk

A lightweight WebXR JavaScript SDK for building browser-based VR experiences.

## Install

```sh
npm install hehjme123/vr-sdk
```

## Quick start

```html
<canvas id="vr"></canvas>
<button id="enter-vr">Enter VR</button>

<script type="module">
  import { VRSDK } from "./node_modules/vr-sdk/src/index.js";

  const canvas = document.querySelector("#vr");
  const vr = new VRSDK({
    canvas,
    onFrame({ frame, session }) {
      // Draw to WebGL here.
    },
  });

  document.querySelector("#enter-vr").addEventListener("click", async () => {
    if (await vr.isSupported()) await vr.start();
  });
</script>
```

## API

- `VRSDK.isSupported()` checks for immersive VR support.
- `VRSDK.start(options)` starts an immersive VR session.
- `VRSDK.end()` ends the current session.
- `VRSDK.getController(handedness)` returns a left or right controller.
- `VRSDK.getControllers()` returns all connected controllers.
- `VRSDK.getViewerPose()` returns the latest viewer pose.
- `VRController.pulse(intensity, duration)` triggers controller haptics.

Start options include `requiredFeatures`, `optionalFeatures`, and `referenceSpace`.

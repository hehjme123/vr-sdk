import test from "node:test";
import assert from "node:assert/strict";
import { VRSDK } from "../src/index.js";

test("isSupported reports browser support", async () => {
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: {
    xr: { isSessionSupported: async (mode) => mode === "immersive-vr" },
    },
  });

  const sdk = new VRSDK();
  assert.equal(await sdk.isSupported(), true);
  delete globalThis.navigator;
});

test("isSupported returns false outside WebXR", async () => {
  delete globalThis.navigator;
  assert.equal(await new VRSDK().isSupported(), false);
});

test("start throws with a clear error outside WebXR", async () => {
  delete globalThis.navigator;
  await assert.rejects(
    () => new VRSDK().start(),
    /WebXR is not available/,
  );
});

test("controller exposes handedness and can vibrate", async () => {
  let pulsed = false;
  const source = {
    handedness: "right",
    gamepad: {
      hapticActuators: [{
        pulse: async () => { pulsed = true; },
      }],
    },
  };

  const sdk = new VRSDK();
  sdk.inputSources = [source];
  const controller = sdk.getController("right");
  assert.equal(controller.handedness, "right");
  assert.equal(await controller.pulse(0.8, 50), true);
  assert.equal(pulsed, true);
});

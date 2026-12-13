export class VRController {
  constructor(inputSource, xrFrame, referenceSpace) {
    this.inputSource = inputSource;
    this.xrFrame = xrFrame;
    this.referenceSpace = referenceSpace;
  }

  get handedness() {
    return this.inputSource.handedness;
  }

  get gamepad() {
    return this.inputSource.gamepad;
  }

  get grip() {
    return this.xrFrame?.getPose(
      this.inputSource.gripSpace,
      this.referenceSpace,
    )?.transform?.matrix;
  }

  get pose() {
    return this.xrFrame?.getPose(this.inputSource.targetRaySpace, this.referenceSpace);
  }

  async pulse(intensity = 0.5, duration = 100) {
    const actuator = this.inputSource.gamepad?.hapticActuators?.[0];
    if (!actuator) return false;

    if (typeof actuator.pulse === "function") {
      await actuator.pulse(intensity, duration);
      return true;
    }

    return false;
  }
}

export class VRSDK {
  constructor(options = {}) {
    this.canvas = options.canvas ?? null;
    this.onFrame = options.onFrame ?? null;
    this.onStateChange = options.onStateChange ?? null;
    this.onError = options.onError ?? null;
    this.session = null;
    this.referenceSpace = null;
    this.baseReferenceSpace = null;
    this.inputSources = [];
  }

  async isSupported() {
    return Boolean(globalThis.navigator?.xr) &&
      await globalThis.navigator.xr.isSessionSupported("immersive-vr");
  }

  async start(options = {}) {
    const xr = globalThis.navigator?.xr;
    if (!xr) throw new Error("WebXR is not available in this browser.");
    if (!await xr.isSessionSupported("immersive-vr")) {
      throw new Error("Immersive VR is not supported.");
    }

    const sessionInit = {
      requiredFeatures: options.requiredFeatures ?? [],
      optionalFeatures: options.optionalFeatures ?? ["local-floor", "bounded-floor", "hand-tracking"],
    };

    this.session = await xr.requestSession("immersive-vr", sessionInit);
    this.session.addEventListener("end", () => this._handleEnd());
    this.session.addEventListener("inputsourceschange", (event) => {
      this.inputSources = [...event.session.inputSources];
    });

    if (this.canvas) {
      const gl = this.canvas.getContext("webgl2", { xrCompatible: true }) ??
        this.canvas.getContext("webgl", { xrCompatible: true });
      if (!gl) throw new Error("A WebGL context is required to start VR.");
      await gl.makeXRCompatible();
      this.session.updateRenderState({
        baseLayer: new globalThis.XRWebGLLayer(this.session, gl),
      });
    }

    const referenceType = options.referenceSpace ?? "local-floor";
    try {
      this.referenceSpace = await this.session.requestReferenceSpace(referenceType);
    } catch {
      this.referenceSpace = await this.session.requestReferenceSpace("local");
    }
    this.baseReferenceSpace = this.referenceSpace;
    this.inputSources = [...this.session.inputSources];
    this._notify("started");
    this.session.requestAnimationFrame(this._onAnimationFrame);
    return this.session;
  }

  async end() {
    if (!this.session) return;
    await this.session.end();
  }

  getController(handedness) {
    const source = this.inputSources.find((item) =>
      handedness ? item.handedness === handedness : true
    );
    return source ? new VRController(source, this._lastFrame, this.referenceSpace) : null;
  }

  getControllers() {
    return this.inputSources.map((source) =>
      new VRController(source, this._lastFrame, this.referenceSpace)
    );
  }

  resetPose() {
    if (!this.session || !this.baseReferenceSpace) return false;
    this.referenceSpace = this.baseReferenceSpace;
    return true;
  }

  async getViewerPose() {
    if (!this._lastFrame) return null;
    return this._lastFrame.getViewerPose(this.referenceSpace);
  }

  async createLocalAnchor(position, orientation) {
    if (!this.session?.requestHitTestSource) return null;

    const hitTestSource = await this.session.requestHitTestSource({
      space: this.referenceSpace,
      offsetRay: new XRRay(position, orientation),
    });
    return hitTestSource;
  }

  _onAnimationFrame = (time, frame) => {
    this._lastFrame = frame;
    try {
      if (this.onFrame) this.onFrame({ time, frame, session: this.session });
    } catch (error) {
      this._notifyError(error);
    }
    if (this.session) this.session.requestAnimationFrame(this._onAnimationFrame);
  };

  _handleEnd() {
    this.session = null;
    this.referenceSpace = null;
    this.baseReferenceSpace = null;
    this.inputSources = [];
    this._notify("ended");
  }

  _notify(state) {
    if (this.onStateChange) this.onStateChange(state);
  }

  _notifyError(error) {
    if (this.onError) this.onError(error);
  }
}

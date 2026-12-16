// Vite aliases the SDK imports to this module only in the DOM test.
export const sessions = [];

export class PipecatClient {
  constructor({ callbacks }) {
    this.callbacks = callbacks;
    this.isMicEnabled = true;
    this.disconnects = 0;
    sessions.push(this);
  }
  async connect({ wsUrl }) {
    this.wsUrl = wsUrl;
    this.callbacks.onBotReady();
  }
  tracks() {
    return { local: { audio: { stop: () => { this.isMicEnabled = false; } } } };
  }
  async disconnect() {
    this.disconnects++;
    this.callbacks.onDisconnected();
  }
}

export class WebSocketTransport {}
export class WavMediaManager {
  _wavRecorder = { listenForDeviceChange() {} };
  tracks() { return { local: {} }; }
}
export const FEELING_NAMES = [];
export const Visi = () => null;
export function createVisi() {
  return { listen() {}, think() {}, idle() {}, feel() {}, accent() {}, speak() {}, voice() {} };
}

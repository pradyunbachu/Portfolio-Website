import { WavMediaManager } from '@pipecat-ai/websocket-transport';

// WavMediaManager queues PCM without emitting remote volume events.
export class GuideAudio extends WavMediaManager {
  constructor(onLevel, signal) {
    super(512, 16000);
    this.onLevel = onLevel;
    this.signal = signal;
    signal.addEventListener('abort', () => this.releaseMic(), { once: true });
  }

  releaseMic() {
    // Pipecat 1.9 disconnects the recorder but keeps its devicechange listener.
    // Each Visi connection owns a fresh manager and never reuses this listener.
    this._wavRecorder.listenForDeviceChange(null);
    this.tracks().local.audio?.stop();
  }

  async initialize() {
    if (this.signal.aborted) return;
    try {
      await super.initialize();
    } finally {
      if (this.signal.aborted) this.releaseMic();
    }
  }

  async updateMic(id) {
    // Device enumeration and permission requests can finish after hang-up.
    if (this.signal.aborted) return;
    try {
      await super.updateMic(id);
    } finally {
      if (this.signal.aborted) this.releaseMic();
    }
  }

  bufferBotAudio(data, id) {
    const samples = super.bufferBotAudio(data, id);
    if (!samples?.length) return samples;
    let energy = 0;
    for (const sample of samples) energy += sample * sample;
    const rms = Math.sqrt(energy / samples.length) / 32768;
    this.onLevel(Math.min(1, rms * 7));
    return samples;
  }

  interruptBotAudio() {
    this.onLevel(0);
    return super.interruptBotAudio();
  }
}

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GuideAudio } from '../src/components/GuideAudio.js';

function setup(t) {
  const controller = new AbortController();
  const audio = new GuideAudio(() => {}, controller.signal);
  const devices = new EventTarget();
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true, value: { mediaDevices: devices },
  });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'navigator', previous);
    else delete globalThis.navigator;
  });
  // Keep the SDK's actual device listener and selection logic. Stub hardware only.
  const recorder = audio._wavRecorder;
  recorder.deviceSelection = { deviceId: 'headset' };
  recorder.listDevices = async () => [recorder.deviceSelection];
  return { audio, devices, recorder, controller };
}

test('an unplugged headset cannot reopen the microphone after hang-up', async t => {
  const { audio, devices, recorder, controller } = setup(t);
  let requests = 0;
  recorder.begin = async () => { requests++; };
  audio._listenForDevices();
  await new Promise(setImmediate);
  controller.abort();
  await audio.disconnect();
  recorder.listDevices = async () => [];
  devices.dispatchEvent(new Event('devicechange'));
  await new Promise(setImmediate);
  assert.equal(requests, 0);
  await audio.updateMic('default');
  assert.equal(requests, 0, 'a queued device change requested the mic');
});

test('a replacement microphone arriving after hang-up is stopped', async t => {
  const { audio, recorder, controller } = setup(t);
  const track = { readyState: 'live', stop() { this.readyState = 'ended'; } };
  recorder.begin = async () => {
    await new Promise(setImmediate);
    recorder.stream = { getTracks: () => [track], getAudioTracks: () => [track] };
  };
  const pending = audio.updateMic('default');
  controller.abort();
  await audio.disconnect();
  await pending;
  assert.equal(track.readyState, 'ended');
});

import { FEELING_NAMES } from 'visi-react';

export const ink = ['Ink', 'Pebble', 'taper', ['#565451', '#141413', '#343331', '#9b9891']];

export function guideOptions([, head, body, palette]) {
  return {
    head: head.toLowerCase(), body, restingMood: 'warm', followPointer: true,
    colours: { feelings: Object.fromEntries(FEELING_NAMES.map(mood => [mood, palette])) },
  };
}

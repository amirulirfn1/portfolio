import sky from './sky.js'; import town from './town.js'; import gate from './gate.js'; import desk from './desk.js'; import street from './street.js'; import stage from './stage.js';
export const scenes = [sky, town, gate, desk, street, stage];
export const initial = () => ({ px: 0, py: 0, red: 0, green: 0, card: 0, clock: '6:00', step: 0, open: 0, light: 0, pick: 0, note: [], obj: -1 });

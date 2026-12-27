/* The five piece sets, each a function (type, colour) → THREE.Group. */
import { classic, royal, statueize } from './pieces-epic.js';
import { soldiers, landmarks, animals } from './pieces-figures.js';

export const SET_BUILDERS = { classic, royal, soldiers: statueize(soldiers), landmarks: statueize(landmarks), animals: statueize(animals) };
SET_BUILDERS.mascot = SET_BUILDERS.royal; // settings from v1
export const SET_SCALE = { classic: 1, royal: 1, mascot: 1, soldiers: 1.16, landmarks: 1.14, animals: 1.2 };

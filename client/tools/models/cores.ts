// 每个模型的外层、里层（core.ts）：外层并成两三四种颜色（认得出是什么就行），里层换成外面没有的颜色，搬开外层才露出来（docs/02 7.3）。
// 第 1、2 关是教学，不换。
import { CoreSpec } from './core';

export const CORES: Record<string, CoreSpec> = {
  strawberry: { layers: [['white', 'pink'], ['sky', 'orange']], blob: 3.5 },
  duck: { merge: { white: 'blue' }, layers: [['white', 'green'], ['pink']], blob: 4 },
  cactus: { merge: { pink: 'orange' }, layers: [['yellow', 'red'], ['sky', 'pink']], blob: 3.5 },
  umbrella: { merge: { green: 'white' }, layers: [['pink', 'orange', 'green']], blob: 3 },
  sailboat: { merge: { green: 'blue', yellow: 'white' }, layers: [['green', 'pink', 'orange'], ['yellow', 'sky']], blob: 3.5 },
  cupcake: { merge: { yellow: 'red' }, layers: [['yellow', 'sky'], ['orange', 'green']], blob: 3.5 },
  penguin: { merge: { pink: 'orange', green: 'orange' }, layers: [['pink', 'sky', 'yellow'], ['green', 'red']], blob: 3.5 },
  lighthouse: { merge: { yellow: 'white' }, layers: [['pink', 'orange'], ['yellow']], blob: 3.5 },
  pineapple: { merge: { pink: 'red' }, layers: [['white', 'pink'], ['sky', 'orange', 'purple']], blob: 3.5 },
  teapot: { merge: { white: 'yellow', red: 'purple' }, layers: [['white', 'green', 'orange'], ['red', 'pink']], blob: 3.5 },
  train: { merge: { pink: 'red', sky: 'blue', green: 'yellow' }, layers: [['pink', 'sky'], ['green', 'orange']], blob: 3.5 },
  rocket: { merge: { yellow: 'red', sky: 'blue', pink: 'white' }, layers: [['green', 'yellow', 'sky'], ['pink', 'orange']], blob: 3.5 },
  donut: { merge: { green: 'blue', white: 'blue' }, layers: [['white', 'yellow', 'sky'], ['green', 'red']], blob: 3 },
  castle: { merge: { white: 'pink', red: 'yellow' }, layers: [['white', 'orange'], ['red', 'sky']], blob: 3.5 },
  turtle: { merge: { pink: 'purple', white: 'yellow' }, layers: [['pink', 'red'], ['white', 'orange']], blob: 3.5 },
  windmill: { merge: { pink: 'red', blue: 'red' }, layers: [['pink', 'orange'], ['sky', 'blue']], blob: 3.5 },
  whale: { merge: { green: 'white', yellow: 'white', pink: 'white' }, layers: [['pink', 'yellow', 'green'], ['red', 'orange']], blob: 3.5 },
  treehouse: { merge: { pink: 'yellow', red: 'yellow', purple: 'green' }, layers: [['pink', 'purple'], ['orange', 'red']], blob: 3.5 },
};

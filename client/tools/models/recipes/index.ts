// 全部模型配方（docs/01 2.2）。加一个：写 recipes/<id>.ts，在这里登记，跑 ./run.sh model <id>。
import type { Canvas3 } from '../shape';
import { apple } from './apple';
import { cactus } from './cactus';
import { castle } from './castle';
import { cupcake } from './cupcake';
import { donut } from './donut';
import { duck } from './duck';
import { lighthouse } from './lighthouse';
import { mushroom } from './mushroom';
import { penguin } from './penguin';
import { pineapple } from './pineapple';
import { rocket } from './rocket';
import { sailboat } from './sailboat';
import { strawberry } from './strawberry';
import { teapot } from './teapot';
import { train } from './train';
import { treehouse } from './treehouse';
import { turtle } from './turtle';
import { umbrella } from './umbrella';
import { whale } from './whale';
import { windmill } from './windmill';

export const RECIPES: Record<string, () => Canvas3> = {
  apple, mushroom, strawberry, duck, cactus, umbrella, sailboat, cupcake, penguin, lighthouse,
  pineapple, teapot, train, rocket, donut, castle, turtle, windmill, whale, treehouse,
};

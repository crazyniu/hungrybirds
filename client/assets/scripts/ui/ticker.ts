// 每帧调一次（三维场地、小家伙群、跟手转动）：补间里的循环最快也隔一拍，转模型要一帧不落。
import { Component, Node, _decorator } from 'cc';

const { ccclass } = _decorator;

@ccclass('Ticker')
export class Ticker extends Component {
  run: ((dt: number) => void) | null = null;

  protected override update(dt: number): void {
    this.run?.(dt);
  }
}

/** 节点在场、亮着的时候每帧调 f */
export function everyFrame(n: Node, f: (dt: number) => void): void {
  n.addComponent(Ticker).run = f;
}

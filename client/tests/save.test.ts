// 存档（services/save.ts）：写失败后的重试和测试模式的临时存档（sandbox）互不吞掉；云存档挑哪份、什么时候换；
// 试玩模式的存档另放一个键；临时存档开着时充值到账写真存档。
// 平台存储、云端用替身（存储能设成写失败），计时器用 node:test 的假时钟。
import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import * as Iap from '../assets/scripts/core/meta/iap';
import * as Wallet from '../assets/scripts/core/meta/wallet';
import { HOLD_KEY, Save, type CloudStore, type SaveStore } from '../assets/scripts/services/save';
import { eco } from './helpers';
import type { SaveData } from '../assets/scripts/core/meta/save';

class FakeStore implements SaveStore {
  /** 存档那一份（真存档、试玩存档都放这里） */
  disk = '';
  /** 另存的用不了的云端原文（HOLD_KEY） */
  hold = '';
  broken = false;
  loadData(key: string): string {
    return key === HOLD_KEY ? this.hold : this.disk;
  }
  saveData(key: string, value: string): void {
    if (this.broken) throw new Error('存储写不进去');
    if (key === HOLD_KEY) this.hold = value;
    else this.disk = value;
  }
}

const ECO = eco();
const onDisk = (store: FakeStore) => JSON.parse(store.disk) as { level: number; coins: number };

function setup(): { store: FakeStore; save: Save } {
  const store = new FakeStore();
  const save = new Save(store);
  save.load(ECO, { boost: false, level: 0 });
  save.data.level = 12;
  save.data.coins = 100;
  assert.ok(save.write());
  return { store, save };
}

describe('存档写入：重试和临时存档', () => {
  it('真存档等着重试时进了临时存档：重试照样写真存档，临时存档的改动不进本机', () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
      const { store, save } = setup();
      save.data.coins = 140;
      store.broken = true;
      assert.equal(save.write(), false);
      save.sandbox();
      save.data.level = 100;
      save.data.coins = 99999;
      save.write();
      store.broken = false;
      mock.timers.tick(5000);
      assert.deepEqual([onDisk(store).level, onDisk(store).coins], [12, 140], '重试写的是真存档');
      save.leaveSandbox();
      assert.equal(save.data.coins, 140);
      // 重开游戏：读到的是真存档
      const again = new Save(store);
      again.load(ECO, { boost: false, level: 0 });
      assert.equal(again.data.level, 12);
      assert.equal(again.data.coins, 140);
    } finally {
      mock.timers.reset();
    }
  });

  it('重试的时候存储还坏着、到回主页才好：回主页时补写', () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
      const { store, save } = setup();
      save.data.coins = 140;
      store.broken = true;
      save.write();
      save.sandbox();
      save.data.coins = 99999;
      mock.timers.tick(5000);
      assert.equal(onDisk(store).coins, 100, '还坏着，没写成');
      store.broken = false;
      save.leaveSandbox();
      assert.equal(onDisk(store).coins, 140, '回主页补写了真存档');
    } finally {
      mock.timers.reset();
    }
  });

  it('真存档没欠着：临时存档里怎么写都不碰本机', () => {
    const { store, save } = setup();
    save.sandbox();
    save.data.level = 100;
    assert.ok(save.write());
    save.leaveSandbox();
    assert.deepEqual([onDisk(store).level, save.data.level], [12, 12]);
  });
});

/** 云端替身：pushed 记下推上去的每一份；send 模拟平台交来云端那份 */
class FakeCloud implements CloudStore {
  pushed: { level: number; coins: number }[] = [];
  /** 每次推上去带的 replace */
  replaced: (string | undefined)[] = [];
  /** 回执过的收件箱 id */
  acked: string[] = [];
  private onData: ((text: string, id?: string) => void) | null = null;
  cloudWatch(onData: (text: string, id?: string) => void): void {
    this.onData = onData;
  }
  cloudSave(text: string, progress: number, replace?: string): void {
    const d = JSON.parse(text) as { level: number; coins: number };
    assert.equal(progress, d.level, '进度就是关卡');
    this.pushed.push(d);
    this.replaced.push(replace);
  }
  cloudAck(id: string): void {
    this.acked.push(id);
  }
  /** id：原生收件箱里的那份（Android 解冲突扔掉的） */
  send(d: unknown, id?: string): void {
    this.onData?.(typeof d === 'string' ? d : JSON.stringify(d), id);
  }
}

/** 另一台设备上的一份存档 */
function otherDevice(level: number, coins: number, savedAt: number): unknown {
  const store = new FakeStore();
  const save = new Save(store);
  save.load(ECO, { boost: false, level: 0 });
  save.data.level = level;
  save.data.coins = coins;
  save.data.savedAt = savedAt;
  return save.data;
}

describe('云存档：挑哪份（docs/04 第 6 节）', () => {
  it('重装后本机是新档、云端进度大：换上云端的，设置留本机的，写进本机，不再推回去', () => {
    const store = new FakeStore();
    const save = new Save(store);
    save.load(ECO, { boost: false, level: 0 });
    save.data.settings.music = false;
    const cloud = new FakeCloud();
    let restored = 0;
    save.onRestore = () => restored++;
    save.attachCloud(cloud);
    cloud.send({ ...(otherDevice(50, 800, 1000) as object), settings: { sound: true, music: true, vibrate: true } });
    assert.equal(save.data.level, 50);
    assert.equal(save.data.coins, 800);
    assert.equal(save.data.settings.music, false, '设置是这台设备的');
    assert.equal(onDisk(store).level, 50);
    assert.equal(restored, 1);
    assert.equal(cloud.pushed.length, 0);
  });

  it('本机进度大：不换，把本机的推上去', () => {
    const { save } = setup();
    const cloud = new FakeCloud();
    save.attachCloud(cloud);
    cloud.send(otherDevice(5, 9999, Date.now() + 100000));
    assert.equal(save.data.level, 12);
    assert.deepEqual(cloud.pushed.map((d) => d.level), [12]);
  });

  it('关卡一样：挑后存的', () => {
    const { save } = setup();
    const cloud = new FakeCloud();
    save.attachCloud(cloud);
    cloud.send(otherDevice(12, 5, save.data.savedAt - 1));
    assert.equal(save.data.coins, 100, '云端的旧，留本机');
    assert.equal(cloud.pushed.length, 1);
    cloud.send(otherDevice(12, 5, save.data.savedAt + 1));
    assert.equal(save.data.coins, 5, '云端的新，换上');
  });

  it('手机时间往回调：新存的还是比云端那份新，不会被换回去', () => {
    const { save } = setup();
    const cloud = new FakeCloud();
    save.attachCloud(cloud);
    const future = Date.now() + 86400_000;
    save.data.savedAt = future;
    const onCloud = otherDevice(12, 100, future);
    save.data.coins = 160;
    save.write();
    assert.ok(save.data.savedAt > future);
    cloud.send(onCloud);
    assert.equal(save.data.coins, 160);
  });

  it('局内不换：等能换的时候再换；等的时候本机追上了就不换、推本机的', () => {
    const { save } = setup();
    const cloud = new FakeCloud();
    let inGame = true;
    save.canRestore = () => !inGame;
    save.attachCloud(cloud);
    cloud.send(otherDevice(13, 0, 1));
    assert.equal(save.data.level, 12, '局内不换');
    assert.equal(save.tryRestore(), false);
    inGame = false;
    assert.equal(save.tryRestore(), true);
    assert.equal(save.data.level, 13);

    inGame = true;
    cloud.send(otherDevice(14, 0, 1));
    save.data.level = 15;
    save.write();
    inGame = false;
    const before = cloud.pushed.length;
    assert.equal(save.tryRestore(), false);
    assert.equal(save.data.level, 15);
    assert.ok(cloud.pushed.length > before);
  });

  it('试玩的临时存档开着时不换，也不推临时存档', () => {
    const { save } = setup();
    const cloud = new FakeCloud();
    save.attachCloud(cloud);
    save.sandbox();
    save.data.level = 300;
    save.write();
    assert.equal(cloud.pushed.length, 0);
    cloud.send(otherDevice(20, 0, 1));
    assert.equal(save.data.level, 300, '临时存档还在');
    save.leaveSandbox();
    assert.equal(save.tryRestore(), true);
    assert.equal(save.data.level, 20);
  });

  it('云端那份坏了或者版本不对：不用', () => {
    const { save } = setup();
    const cloud = new FakeCloud();
    save.attachCloud(cloud);
    (cloud as unknown as { onData: (t: string) => void }).onData('{坏的');
    cloud.send({ ...(otherDevice(99, 0, 1) as object), version: 999 });
    assert.equal(save.data.level, 12);
  });

  it('看广告的时候不换：放行了再换，发的奖都在换上的那份上', () => {
    const { save } = setup();
    const cloud = new FakeCloud();
    save.attachCloud(cloud);
    const release = save.hold();
    const release2 = save.hold();
    save.data.savedAt -= 1000;
    cloud.send(otherDevice(12, 20, save.data.savedAt + 1));
    assert.equal(save.data.coins, 100, '广告还在放');
    release();
    release();
    assert.equal(save.tryRestore(), false, '一处放行两次只算一次');
    release2();
    save.data.coins += 60;
    save.write();
    assert.equal(save.tryRestore(), false, '看完发了奖、写了存档：本机的比云端的新，不换');
    assert.equal(save.data.coins, 160);
    cloud.send(otherDevice(13, 20, 1));
    assert.equal(save.data.coins, 20, '没有广告在放：照常换');
  });

  it('等着换的是新的那份，后到的旧档不把它换掉', () => {
    const { store, save } = setup();
    const cloud = new FakeCloud();
    let inGame = true;
    save.canRestore = () => !inGame;
    save.attachCloud(cloud);
    const t = save.data.savedAt;
    cloud.send(otherDevice(12, 800, t + 100));
    cloud.send(otherDevice(12, 300, t + 90));
    assert.equal(cloud.pushed.length, 0, '旧的那份不如等着的，本机的也不如，不推');
    inGame = false;
    assert.equal(save.tryRestore(), true);
    assert.equal(onDisk(store).coins, 800);
    inGame = true;
    cloud.send(otherDevice(12, 900, t + 200));
    cloud.send(otherDevice(13, 50, t + 10));
    inGame = false;
    save.tryRestore();
    assert.deepEqual([save.data.level, save.data.coins], [13, 50], '后到的更好就换成它');
  });

  it('云端那份有字段类型不对：整份不用', () => {
    for (const broken of [{ coins: '60' }, { coins: null }, { coins: -5 }, { level: '99' }, { savedAt: 'x' }, { tools: { shuffle: '3' } }, { lives: { count: null, stamp: 0, lastNow: 0, unlimitedUntil: 0 } }]) {
      const { save } = setup();
      const cloud = new FakeCloud();
      save.attachCloud(cloud);
      cloud.send({ ...(otherDevice(99, 20, Date.now() + 1000) as object), ...broken });
      assert.deepEqual([save.data.level, save.data.coins], [12, 100], JSON.stringify(broken));
    }
  });

  it('云端那份少几个字段（旧客户端存的）：照样用，缺的补默认值', () => {
    const { save } = setup();
    const cloud = new FakeCloud();
    save.attachCloud(cloud);
    const d = otherDevice(30, 20, 1) as Record<string, unknown>;
    delete d.tasks;
    delete (d.daily as Record<string, unknown>).lifeAd;
    cloud.send(d);
    assert.equal(save.data.level, 30);
    assert.equal(save.data.daily.lifeAd, 0);
    assert.deepEqual(save.data.tasks.ids, []);
  });

  it('写成了就推上去', () => {
    const { save } = setup();
    const cloud = new FakeCloud();
    save.attachCloud(cloud);
    save.data.coins = 7;
    save.write();
    const last = cloud.pushed[cloud.pushed.length - 1];
    assert.equal(last.level, 12);
    assert.equal(last.coins, 7);
  });
});

/** 按键分开存的替身（试玩模式的存档另放一个键） */
class KeyedStore implements SaveStore {
  disk = new Map<string, string>();
  loadData(key: string): string {
    return this.disk.get(key) ?? '';
  }
  saveData(key: string, value: string): void {
    this.disk.set(key, value);
  }
}

describe('试玩模式的存档、充值到账', () => {
  it('试玩模式另放一个键：第一次接着原来那份，加满的金币只进试玩那份；换回正式包读到的还是真存档', () => {
    const store = new KeyedStore();
    const real = new Save(store);
    real.load(ECO, { boost: false, level: 0 });
    real.data.level = 12;
    real.data.coins = 100;
    assert.ok(real.write());
    const play = new Save(store);
    play.load(ECO, { boost: true, level: 0 });
    assert.equal(play.data.level, 12, '接着原来的进度');
    assert.equal(play.data.coins, 99999);
    play.data.level = 30;
    assert.ok(play.write());
    const back = new Save(store);
    back.load(ECO, { boost: false, level: 0 });
    assert.deepEqual([back.data.level, back.data.coins], [12, 100], '真存档没被试玩改过');
    const again = new Save(store);
    again.load(ECO, { boost: true, level: 0 });
    assert.equal(again.data.level, 30, '再开试玩读的是试玩那份');
  });

  it('临时存档开着时到账：commit 马上写真存档，临时存档的改动不进本机，回主页后到账的还在', () => {
    const { store, save } = setup();
    save.sandbox();
    save.data.level = 100;
    save.data.coins = 99999;
    save.realData.coins += 500;
    assert.ok(save.commit());
    assert.deepEqual([onDisk(store).level, onDisk(store).coins], [12, 600]);
    save.leaveSandbox();
    assert.equal(save.data.coins, 600);
  });

  it('写不进去时 commit 返回 false（平台就不结束这一笔，下次再交）', () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
      const { store, save } = setup();
      store.broken = true;
      save.realData.coins += 500;
      assert.equal(save.commit(), false);
    } finally {
      mock.timers.reset();
    }
  });
});

/** 在一份存档上到账一笔（和 Boot 里一样：发货、写本机） */
function buy(save: Save, id: string, token: string): void {
  assert.ok(Iap.deliver(save.realData, ECO, id, token));
  assert.ok(save.commit());
}

/** 另一台设备上的存档（可以在上面接着买、花） */
function device(level: number, coins: number, savedAt: number): Save {
  const save = new Save(new FakeStore());
  save.load(ECO, { boost: false, level: 0 });
  save.data.level = level;
  save.data.coins = coins;
  save.data.savedAt = savedAt;
  return save;
}

const coinsOf = (id: string) => Iap.products(ECO).find((p) => p.id === id)!.coins!;

describe('云存档：充过的钱不能被另一份盖掉', () => {
  it('进度低的设备刚充了值，收到进度高的旧云档：换上它，钱和单号都在，推回云端，同一笔再交过来不重发', () => {
    const { store, save } = setup();
    buy(save, 'coins_s', 'T1');
    const cloud = new FakeCloud();
    let restored = 0;
    save.onRestore = () => restored++;
    save.attachCloud(cloud);
    cloud.send(otherDevice(20, 40, 1000));
    const want = 40 + coinsOf('coins_s');
    assert.deepEqual([save.data.level, save.data.coins, restored], [20, want, 1]);
    assert.deepEqual([onDisk(store).level, onDisk(store).coins], [20, want]);
    const pushed = cloud.pushed[cloud.pushed.length - 1];
    assert.deepEqual([pushed.level, pushed.coins], [20, want]);
    assert.ok(save.data.savedAt > 1000, '比云端那份新，原生那头才收');
    assert.equal(Iap.deliver(save.data, ECO, 'coins_s', 'T1'), null);
    const again = new Save(store);
    again.load(ECO, { boost: false, level: 0 });
    assert.deepEqual([again.data.coins, again.data.bought.T1], [want, 'coins_s']);
  });

  it('充的钱花掉了一部分：只带剩下的，花掉的不冒出来；花光了只带单号', () => {
    for (const [left, want] of [[300, 340], [0, 40]]) {
      const { save } = setup();
      buy(save, 'coins_s', 'T1');
      save.data.coins = left;
      save.write();
      const cloud = new FakeCloud();
      save.attachCloud(cloud);
      cloud.send(otherDevice(20, 40, 1000));
      assert.equal(save.data.coins, want);
      assert.ok(save.data.iap.includes('T1'));
    }
  });

  it('两边共有的旧余额不算充值剩下的：买了又花光（#36 复核的例子）不多带；花掉一部分只带这笔还剩的', () => {
    const m = coinsOf('coins_m');
    for (const [spent, want] of [[m, 2000], [m - 200, 2200]]) {
      // 两台设备本来都有 2000；进度低的这台买了一笔、又花掉 spent（花的时候先扣充值来的）
      const { save } = setup();
      save.data.coins = 2000;
      buy(save, 'coins_m', 'T9');
      Wallet.spendCoins(save.data, spent);
      save.write();
      const cloud = new FakeCloud();
      save.attachCloud(cloud);
      cloud.send(otherDevice(20, 2000, 1000));
      assert.deepEqual([save.data.level, save.data.coins], [20, want]);
      assert.ok(save.data.iap.includes('T9'));
    }
  });

  it('旧存档（没记还剩多少）的一笔：只带比另一份多出来的，买了又花光的不冒出来（#61）', () => {
    const m = coinsOf('coins_m');
    for (const [spent, want] of [[m, 2000], [m - 200, 2200], [0, 2000 + m]]) {
      const { save } = setup();
      save.data.coins = 2000;
      buy(save, 'coins_m', 'T9');
      Wallet.spendCoins(save.data, spent);
      // 2026-12-03 以前的存档没有逐笔还剩多少
      delete save.data.paid.T9;
      save.write();
      const cloud = new FakeCloud();
      save.attachCloud(cloud);
      cloud.send(otherDevice(20, 2000, 1000));
      assert.deepEqual([save.data.level, save.data.coins], [20, want], `花了 ${spent}`);
      assert.ok(save.data.iap.includes('T9'));
    }
  });

  it('旧格式一笔花光、新格式一笔没花：多出来的那些是新那笔剩的，旧那笔不再冒出来（#61 复核）', () => {
    const m = coinsOf('coins_m');
    const { save } = setup();
    save.data.coins = 2000;
    buy(save, 'coins_m', 'T8');
    Wallet.spendCoins(save.data, m);
    delete save.data.paid.T8;
    buy(save, 'coins_m', 'T9');
    save.write();
    const cloud = new FakeCloud();
    save.attachCloud(cloud);
    cloud.send(otherDevice(20, 2000, 1000));
    assert.deepEqual([save.data.level, save.data.coins], [20, 2000 + m]);
    assert.ok(save.data.iap.includes('T8') && save.data.iap.includes('T9'));
  });

  it('旧格式一笔道具用光、新格式一笔没用：旧那笔的道具不再冒出来（#61 复核）', () => {
    const pack = Iap.products(ECO).find((p) => p.skills && Object.keys(p.skills).length > 0)!;
    const [skill, n] = Object.entries(pack.skills!)[0];
    const { save } = setup();
    save.data.tools[skill] = 2;
    buy(save, pack.id, 'T8');
    Wallet.spendTool(save.data, skill, n);
    delete save.data.paid.T8;
    for (const k of Object.keys(save.data.paidTools)) if (k.startsWith('T8|')) delete save.data.paidTools[k];
    buy(save, pack.id, 'T9');
    save.write();
    const cloud = new FakeCloud();
    save.attachCloud(cloud);
    const other = otherDevice(20, save.data.coins, 1000) as { tools: Record<string, number> };
    other.tools = { ...other.tools, [skill]: 2 };
    cloud.send(other);
    assert.equal(save.data.tools[skill], 2 + n);
  });

  it('充的道具用掉了：只带没用的；两边共有的旧道具不算', () => {
    const { save } = setup();
    const pack = Iap.products(ECO).find((p) => p.skills && Object.keys(p.skills).length > 0)!;
    const [skill, n] = Object.entries(pack.skills!)[0];
    save.data.tools[skill] = 2;
    buy(save, pack.id, 'T7');
    Wallet.spendTool(save.data, skill, n);
    save.write();
    const other = otherDevice(20, 40, 1000) as { tools: Record<string, number> };
    other.tools = { ...other.tools, [skill]: 2 };
    const cloud = new FakeCloud();
    save.attachCloud(cloud);
    cloud.send(other);
    assert.equal(save.data.tools[skill], 2);
  });

  it('本机进度高、云端那份里有别的设备充的值：带到本机、推上去；同一份再来不重复带', () => {
    const { store, save } = setup();
    const cloud = new FakeCloud();
    let carried = 0;
    save.onCarry = () => carried++;
    save.attachCloud(cloud);
    const other = device(3, 0, 1000);
    buy(other, 'coins_m', 'T2');
    cloud.send(other.data);
    cloud.send(other.data);
    const want = 100 + coinsOf('coins_m');
    assert.deepEqual([save.data.level, save.data.coins, carried], [12, want, 1]);
    assert.equal(onDisk(store).coins, want);
    assert.equal(cloud.pushed[cloud.pushed.length - 1].coins, want);
  });

  it('云端那份已经记着这一笔：不再加', () => {
    const { save } = setup();
    buy(save, 'coins_s', 'T1');
    const newer = device(20, 55, 1000);
    newer.data.iap.push('T1');
    newer.data.bought.T1 = 'coins_s';
    const cloud = new FakeCloud();
    save.attachCloud(cloud);
    cloud.send(newer.data);
    assert.deepEqual([save.data.level, save.data.coins], [20, 55]);
  });

  it('局内等着换：后到的旧档、更新的档里的充值都不丢', () => {
    const { save } = setup();
    const cloud = new FakeCloud();
    let inGame = true;
    save.canRestore = () => !inGame;
    save.attachCloud(cloud);
    cloud.send(otherDevice(20, 40, 1000));
    const old = device(5, 0, 500);
    buy(old, 'coins_s', 'T1');
    cloud.send(old.data);
    const second = device(30, 7, 2000);
    cloud.send(second.data);
    inGame = false;
    assert.equal(save.tryRestore(), true);
    assert.deepEqual([save.data.level, save.data.coins], [30, 7 + coinsOf('coins_s')]);
    assert.equal(cloud.pushed[cloud.pushed.length - 1].coins, save.data.coins);
  });

  it('等着换的这会儿本机追上了：等着那份里的充值带到本机', () => {
    const { save } = setup();
    const cloud = new FakeCloud();
    let inGame = true;
    save.canRestore = () => !inGame;
    save.attachCloud(cloud);
    const other = device(13, 0, 1000);
    buy(other, 'coins_s', 'T1');
    cloud.send(other.data);
    save.data.level = 15;
    save.write();
    inGame = false;
    assert.equal(save.tryRestore(), false);
    assert.deepEqual([save.data.level, save.data.coins], [15, 100 + coinsOf('coins_s')]);
  });

  it('礼包：道具只带剩下的，只卖一次的记成买过，皮肤并过来', () => {
    const { save } = setup();
    buy(save, 'pack_starter', 'T1');
    save.data.tools.slot = 0;
    save.data.skins.push('h_extra');
    save.write();
    const have = save.data.tools.glove;
    const cloud = new FakeCloud();
    save.attachCloud(cloud);
    const newer = device(20, 0, 1000);
    newer.data.tools = { slot: 4, glove: 4, clear: 0 };
    cloud.send(newer.data);
    const pack = Iap.products(ECO).find((p) => p.id === 'pack_starter')!;
    assert.deepEqual([save.data.tools.slot, save.data.tools.glove], [4, 4 + Math.min(pack.skills!.glove, have)]);
    assert.ok(!Iap.forSale(save.data, ECO).some((p) => p.id === 'pack_starter'));
    assert.ok(save.data.skins.includes('h_extra'));
  });
});

describe('充值单号：明细只留最近 60 笔，发过的一直认得（#61 复核）', () => {
  it('明细删掉以后，旧快照里的同一笔不再当成新到账；真正新的一笔照常到账', () => {
    const { save } = setup();
    buy(save, 'coins_s', 'T1');
    const old = JSON.parse(JSON.stringify(save.data)) as { level: number; savedAt: number };
    for (let i = 0; i < 60; i++) buy(save, 'coins_s', `N${i}`);
    assert.ok(!save.data.iap.includes('T1'), 'T1 的明细已经删了');
    const before = save.data.coins;
    const cloud = new FakeCloud();
    save.attachCloud(cloud);
    old.level = 5;
    cloud.send(old);
    assert.equal(save.data.coins, before, '旧快照里的 T1 不再带一次');
    assert.ok(Iap.has(save.data, 'T1'));
    assert.equal(Iap.deliver(save.data, ECO, 'coins_s', 'T1'), null, '商店再交 T1 也不重发');
    buy(save, 'coins_s', 'NEW');
    assert.equal(save.data.coins, before + coinsOf('coins_s'));
  });

  it('重启以后还认得；指纹以前的旧存档（没有 iapAll）删明细时补上指纹', () => {
    const { store, save } = setup();
    // 旧存档：单号在 iap 里，没有指纹
    buy(save, 'coins_s', 'OLD');
    save.data.iapAll = [];
    save.write();
    const raw = JSON.parse(store.disk) as Record<string, unknown>;
    delete raw.iapAll;
    store.disk = JSON.stringify(raw);
    const again = new Save(store);
    again.load(ECO, { boost: false, level: 0 });
    assert.deepEqual(again.data.iapAll, []);
    for (let i = 0; i < 60; i++) buy(again, 'coins_s', `N${i}`);
    assert.ok(!again.data.iap.includes('OLD'));
    const third = new Save(store);
    third.load(ECO, { boost: false, level: 0 });
    assert.ok(Iap.has(third.data, 'OLD') && Iap.has(third.data, 'N0'));
    assert.equal(Iap.deliver(third.data, ECO, 'coins_s', 'OLD'), null);
  });

  it('云端来的 from 只剩指纹的那笔不并指纹：以后有明细的那份到了还能补回来（#61 复核）', () => {
    const keep = device(20, 0, 1000);
    const from = device(5, 0, 500);
    buy(from, 'coins_s', 'A');
    const early = JSON.parse(JSON.stringify(from.data)) as SaveData;
    for (let i = 0; i < 60; i++) buy(from, 'coins_s', `B${i}`);
    from.data.coins = coinsOf('coins_s');
    assert.ok(Iap.carry(keep.data, from.data, ECO));
    assert.equal(keep.data.coins, coinsOf('coins_s'), '最近那笔照样带过来（只剩一笔的钱）');
    assert.ok(!Iap.has(keep.data, 'A'), 'keep 没收到 A，不能当成收过');
    assert.equal(Iap.carry(keep.data, from.data, ECO), false, '再并一次什么都不变');
    // 早些时候的那份（A 还有明细）到了：A 补回来，只补一次
    assert.ok(Iap.carry(keep.data, early, ECO));
    assert.equal(keep.data.coins, 2 * coinsOf('coins_s'));
    assert.equal(Iap.carry(keep.data, early, ECO), false);
  });

  it('换上云端那份时，本机只剩指纹的旧单一起记下：之后带这笔明细的旧快照到了不再发，重启也认得（#61 复核）', () => {
    const { store, save } = setup();
    buy(save, 'coins_s', 'A');
    // 这台的旧快照（A 还有明细、钱没花），比如 Android 收件箱里留着的
    const early = JSON.parse(JSON.stringify(save.data)) as SaveData;
    early.level = 13;
    for (let i = 0; i < 60; i++) buy(save, 'coins_s', `B${i}`);
    assert.ok(!save.data.iap.includes('A'), 'A 只剩指纹');
    const cloud = new FakeCloud();
    save.attachCloud(cloud);
    cloud.send(otherDevice(20, 2000, 1000));
    assert.equal(save.data.level, 20, '换上了云端那份');
    const after = save.data.coins;
    assert.ok(Iap.has(save.data, 'A'), '本机收过 A，换档后还认得');
    cloud.send(early);
    assert.equal(save.data.coins, after, '旧快照里的 A 不再发一次');
    assert.equal(Iap.deliver(save.data, ECO, 'coins_s', 'A'), null, '商店再交 A 也不重发');
    const again = new Save(store);
    again.load(ECO, { boost: false, level: 0 });
    assert.ok(Iap.has(again.data, 'A'), '重启以后还认得');
    assert.equal(Iap.carry(again.data, early, ECO), false);
    assert.ok(cloud.pushed.some((d) => (d as unknown as SaveData).iapAll.includes(Iap.mark('A'))), '记下的指纹推回了云端');
  });

  it('留本机时，云端那份只剩指纹的单不记成本机收过：有明细的那份到了补一次，重启后不再补（#61 复核）', () => {
    const { store, save } = setup();
    save.data.level = 30;
    save.write();
    const other = device(5, 0, 500);
    buy(other, 'coins_s', 'A');
    const early = JSON.parse(JSON.stringify(other.data)) as SaveData;
    for (let i = 0; i < 60; i++) buy(other, 'coins_s', `B${i}`);
    other.data.coins = 0;
    const cloud = new FakeCloud();
    save.attachCloud(cloud);
    cloud.send(other.data);
    assert.equal(save.data.level, 30, '留本机');
    assert.ok(!Iap.has(save.data, 'A'), '没收到 A 的钱，不能当成收过');
    const before = save.data.coins;
    cloud.send(early);
    assert.equal(save.data.coins, before + coinsOf('coins_s'), 'A 补回来');
    const again = new Save(store);
    again.load(ECO, { boost: false, level: 0 });
    again.attachCloud(cloud);
    cloud.send(early);
    assert.equal(again.data.coins, before + coinsOf('coins_s'), '重启后同一份再来也只补一次');
  });

  it('1.0.1 升级上来、已经满 60 笔的存档：认不出的旧格式单不带（可能是删掉的发过的），新格式的照常带', () => {
    const { store, save } = setup();
    // 1.0.1 的存档：只留最近 60 笔明细，都是旧格式（没记还剩多少），更早的 T1 已经删了、没有指纹
    save.data.iap = Array.from({ length: 60 }, (_, i) => `N${i}`);
    save.data.bought = Object.fromEntries(save.data.iap.map((t) => [t, 'coins_s']));
    save.data.paid = {};
    save.data.coins = 73200;
    save.data.level = 30;
    save.write();
    const raw = JSON.parse(store.disk) as Record<string, unknown>;
    delete raw.iapAll;
    delete raw.iapLossy;
    store.disk = JSON.stringify(raw);
    const up = new Save(store);
    up.load(ECO, { boost: false, level: 0 });
    assert.equal(up.data.iapLossy, true);
    const cloud = new FakeCloud();
    up.attachCloud(cloud);
    // 更早的快照：T1 还在明细里（旧格式）、钱也多
    const old = otherDevice(10, 74400, 500) as SaveData;
    old.iap = ['T1'];
    old.bought = { T1: 'coins_s' };
    cloud.send(old, 'a');
    assert.equal(up.data.coins, 73200, 'T1 不再带一次');
    assert.deepEqual(cloud.acked, ['a']);
    // 另一台 1.0.2 上新买的一笔（新格式）照常带
    const other = device(8, 0, 600);
    buy(other, 'coins_m', 'NEW');
    cloud.send(other.data);
    assert.equal(up.data.coins, 73200 + coinsOf('coins_m'));
  });

  it('1.0.1 升级上来的老档换上云端那份：「旧账不全」跟过去并写盘，认不出的旧格式单换档前后、重启后都不带，新格式的照常带（#79 复查）', () => {
    const { store, save } = setup();
    save.data.iap = Array.from({ length: 60 }, (_, i) => `N${i}`);
    save.data.bought = Object.fromEntries(save.data.iap.map((t) => [t, 'coins_s']));
    save.data.paid = {};
    save.data.coins = 2000;
    save.write();
    const raw = JSON.parse(store.disk) as Record<string, unknown>;
    delete raw.iapAll;
    delete raw.iapLossy;
    store.disk = JSON.stringify(raw);
    const up = new Save(store);
    up.load(ECO, { boost: false, level: 0 });
    assert.equal(up.data.iapLossy, true);
    const cloud = new FakeCloud();
    up.attachCloud(cloud);
    // 更早的快照：1.0.1 已经裁掉的 T1 还在明细里（旧格式）
    const old = otherDevice(5, 3200, 500) as SaveData;
    old.iap = ['T1'];
    old.bought = { T1: 'coins_s' };
    cloud.send(old);
    assert.equal(up.data.coins, 2000, '换档前不带');
    // 进度更高的云端那份（不是 1.0.1 老档）：换上它
    cloud.send(otherDevice(20, 2000, 1000));
    assert.equal(up.data.level, 20);
    assert.equal(up.data.iapLossy, true, '「旧账不全」跟过来');
    assert.ok(cloud.pushed.some((d) => (d as unknown as SaveData).iapLossy), '标记推回了云端');
    cloud.send(old);
    assert.equal(up.data.coins, 2000, '换档后旧快照里的 T1 还是不带');
    const again = new Save(store);
    again.load(ECO, { boost: false, level: 0 });
    assert.deepEqual([again.data.level, again.data.iapLossy], [20, true], '写进了本机，重启还在');
    const cloud2 = new FakeCloud();
    again.attachCloud(cloud2);
    cloud2.send(old);
    assert.equal(again.data.coins, 2000, '重启后旧快照里的 T1 也不带');
    const other = device(8, 0, 600);
    buy(other, 'coins_m', 'NEW');
    cloud2.send(other.data);
    assert.equal(again.data.coins, 2000 + coinsOf('coins_m'), '新格式的单照常带');
  });

  it('1.0.1 的存档不满 60 笔：没删过单号，不算', () => {
    const { store, save } = setup();
    save.data.iap = Array.from({ length: 59 }, (_, i) => `N${i}`);
    save.write();
    const raw = JSON.parse(store.disk) as Record<string, unknown>;
    delete raw.iapAll;
    delete raw.iapLossy;
    store.disk = JSON.stringify(raw);
    const up = new Save(store);
    up.load(ECO, { boost: false, level: 0 });
    assert.equal(up.data.iapLossy, false);
  });
});

describe('云存档收件箱回执（Android 解冲突扔掉的那份，#61）', () => {
  it('并好、写进本机才回执；没什么可带的也回执', () => {
    const { save } = setup();
    const cloud = new FakeCloud();
    save.attachCloud(cloud);
    const other = device(3, 0, 1000);
    buy(other, 'coins_m', 'T2');
    cloud.send(other.data, 'a');
    cloud.send(otherDevice(2, 0, 900), 'b');
    assert.deepEqual(cloud.acked, ['a', 'b']);
  });

  it('本机写不进去：不回执；重试写成了再回执', () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
      const { store, save } = setup();
      const cloud = new FakeCloud();
      save.attachCloud(cloud);
      const other = device(3, 0, 1000);
      buy(other, 'coins_m', 'T2');
      store.broken = true;
      cloud.send(other.data, 'a');
      assert.deepEqual(cloud.acked, []);
      // 欠着写入时，没什么可带的那份也先不回执
      cloud.send(otherDevice(2, 0, 900), 'b');
      assert.deepEqual(cloud.acked, []);
      store.broken = false;
      mock.timers.tick(5000);
      assert.deepEqual(cloud.acked, ['a', 'b']);
    } finally {
      mock.timers.reset();
    }
  });

  it('局内等着换：换上、写好以后才回执', () => {
    const { save } = setup();
    const cloud = new FakeCloud();
    let inGame = true;
    save.canRestore = () => !inGame;
    save.attachCloud(cloud);
    const low = device(5, 0, 500);
    buy(low, 'coins_s', 'T1');
    cloud.send(otherDevice(20, 40, 1000), 'a');
    cloud.send(low.data, 'b');
    assert.deepEqual(cloud.acked, []);
    inGame = false;
    assert.ok(save.tryRestore());
    assert.deepEqual(cloud.acked, ['a', 'b']);
    assert.equal(save.data.coins, 40 + coinsOf('coins_s'));
  });

  it('坏 JSON 回执掉；充值相关的字段不对、新版本存的都留着', () => {
    const { save } = setup();
    const cloud = new FakeCloud();
    save.attachCloud(cloud);
    const [before, level] = [save.data.coins, save.data.level];
    cloud.send('{oops', 'bad');
    cloud.send({ ...(otherDevice(20, 40, 1000) as object), coins: 'x' }, 'field');
    cloud.send({ ...(otherDevice(20, 40, 1000) as object), version: 99 }, 'future');
    assert.deepEqual(cloud.acked, ['bad']);
    assert.equal(save.data.level, level, '没换上');
    assert.equal(save.data.coins, before);
  });

  it('只是声音设置的类型不对：照常用，里面的充值带过来、回执（#61 复核）', () => {
    const { save } = setup();
    const cloud = new FakeCloud();
    save.attachCloud(cloud);
    const low = device(3, 0, 500);
    buy(low, 'coins_m', 'T2');
    const d = JSON.parse(JSON.stringify(low.data)) as Record<string, unknown>;
    (d.settings as Record<string, unknown>).sound = 'off';
    const before = save.data.coins;
    save.data.settings.sound = false;
    cloud.send(d, 'a');
    assert.equal(save.data.coins, before + coinsOf('coins_m'));
    assert.equal(Iap.deliver(save.data, ECO, 'coins_m', 'T2'), null, '只到账一次');
    assert.deepEqual(cloud.acked, ['a']);
    // 进度大的、设置错了的照样换上，设置用本机的
    cloud.send({ ...(otherDevice(20, 40, 1000) as object), settings: { sound: 'x', music: true, vibrate: true, spin: false } }, 'b');
    assert.equal(save.data.level, 20);
    assert.equal(save.data.settings.sound, false);
    assert.deepEqual(cloud.acked, ['a', 'b']);
  });

  it('别的字段不对：不拿它换掉本机，只带里面的充值、回执', () => {
    const { save } = setup();
    const cloud = new FakeCloud();
    save.attachCloud(cloud);
    const high = device(20, 0, 1000);
    buy(high, 'coins_s', 'T3');
    const d = { ...(JSON.parse(JSON.stringify(high.data)) as object), week: 'x' };
    const [before, level] = [save.data.coins, save.data.level];
    cloud.send(d, 'a');
    assert.equal(save.data.level, level, '没换上');
    assert.equal(save.data.coins, before + coinsOf('coins_s'));
    assert.deepEqual(cloud.acked, ['a']);
  });

  it('进度大的云端那份充值字段不对（备份被挡住）：原文另存进本机，再推本机这份、请原生换掉那一份（#61 复核）', () => {
    const { store, save } = setup();
    const cloud = new FakeCloud();
    save.attachCloud(cloud);
    const bad = JSON.stringify({ ...(otherDevice(20, 40, 1000) as object), coins: 'x' });
    const [before, level] = [save.data.coins, save.data.level];
    cloud.send(bad);
    assert.deepEqual([save.data.level, save.data.coins], [level, before], '没换上');
    assert.deepEqual(JSON.parse(store.hold), [bad], '原文另存了');
    assert.equal(cloud.pushed[cloud.pushed.length - 1].level, level, '推的是本机这份');
    assert.equal(cloud.replaced[cloud.replaced.length - 1], bad, '请原生换掉的正是那一份');
    assert.equal(onDisk(store).level, level, '本机存档没被另存的盖掉');
    // 同一份再来：不另存第二份
    cloud.send(bad);
    assert.equal((JSON.parse(store.hold) as string[]).length, 1);
    // 不一样的另一份坏档：另存一份，原来那份不被盖掉
    const bad2 = JSON.stringify({ ...(otherDevice(25, 40, 2000) as object), iap: 5 });
    cloud.send(bad2);
    assert.deepEqual(JSON.parse(store.hold), [bad, bad2]);
    assert.equal(cloud.replaced[cloud.replaced.length - 1], bad2);
    // 云端那份能用了：以后推的不再带 replace
    cloud.send(otherDevice(3, 0, 500));
    save.data.coins += 1;
    save.write();
    assert.equal(cloud.replaced[cloud.replaced.length - 1], undefined);
  });

  it('别的字段不对、进度大的云端那份：充值带过来，原文另存，也请原生换掉', () => {
    const { store, save } = setup();
    const cloud = new FakeCloud();
    save.attachCloud(cloud);
    const high = device(20, 0, 1000);
    buy(high, 'coins_s', 'T3');
    const bad = JSON.stringify({ ...(JSON.parse(JSON.stringify(high.data)) as object), week: 'x' });
    const before = save.data.coins;
    cloud.send(bad);
    assert.equal(save.data.coins, before + coinsOf('coins_s'));
    assert.deepEqual(JSON.parse(store.hold), [bad]);
    const last = cloud.pushed[cloud.pushed.length - 1];
    assert.deepEqual([last.level, last.coins, cloud.replaced[cloud.replaced.length - 1]], [12, before + coinsOf('coins_s'), bad]);
  });

  it('另存不下来（写不进、另存的那份读不出、满了）就不请原生换掉，也不盖掉读不出的那份', () => {
    const mk = (n: number) => JSON.stringify({ ...(otherDevice(20 + n, 40, 1000) as object), coins: 'x' });
    // 写不进
    {
      const { store, save } = setup();
      const cloud = new FakeCloud();
      save.attachCloud(cloud);
      store.broken = true;
      cloud.send(mk(0));
      assert.ok(!cloud.replaced.some((r) => r !== undefined));
    }
    // 读不出：原样留着
    {
      const { store, save } = setup();
      const cloud = new FakeCloud();
      save.attachCloud(cloud);
      store.hold = '{oops';
      cloud.send(mk(0));
      assert.equal(store.hold, '{oops');
      assert.ok(!cloud.replaced.some((r) => r !== undefined));
    }
    // 满了：不挤掉旧的
    {
      const { store, save } = setup();
      const cloud = new FakeCloud();
      save.attachCloud(cloud);
      for (let i = 0; i < 8; i++) cloud.send(mk(i));
      assert.equal((JSON.parse(store.hold) as string[]).length, 8);
      const n = cloud.replaced.length;
      cloud.send(mk(8));
      assert.equal((JSON.parse(store.hold) as string[]).length, 8);
      assert.equal(cloud.replaced.length, n, '没再推');
    }
  });

  it('直接从云端读来、解析不了或版本更旧的那份：也另存再请原生换掉；以后版本的不碰（#81 复验）', () => {
    const { store, save } = setup();
    const cloud = new FakeCloud();
    save.attachCloud(cloud);
    const level = save.data.level;
    cloud.send('{"version":1,"level":40,');
    assert.deepEqual(JSON.parse(store.hold), ['{"version":1,"level":40,']);
    assert.equal(cloud.replaced[cloud.replaced.length - 1], '{"version":1,"level":40,');
    assert.equal(cloud.pushed[cloud.pushed.length - 1].level, level, '推的是本机这份');
    const old = JSON.stringify({ ...(otherDevice(30, 40, 1000) as object), version: 0 });
    cloud.send(old);
    assert.deepEqual(JSON.parse(store.hold), ['{"version":1,"level":40,', old]);
    assert.equal(cloud.replaced[cloud.replaced.length - 1], old);
    // 以后版本存的（哪怕关卡比本机小）：不另存、不请换，也不推
    const n = cloud.pushed.length;
    cloud.send({ ...(otherDevice(8, 40, 1000) as object), version: 99 });
    assert.equal((JSON.parse(store.hold) as string[]).length, 2);
    assert.equal(cloud.pushed.length, n);
    assert.deepEqual([save.data.level, cloud.acked], [level, []]);
    // 有效的、进度大的照常换上
    cloud.send(otherDevice(50, 40, 1000));
    assert.equal(save.data.level, 50);
  });

  it('收件箱里的（带 id 的）坏档不请原生换掉云端：它已经不在云端了', () => {
    const { store, save } = setup();
    const cloud = new FakeCloud();
    save.attachCloud(cloud);
    cloud.send({ ...(otherDevice(20, 40, 1000) as object), coins: 'x' }, 'a');
    assert.equal(store.hold, '');
    assert.deepEqual([cloud.acked, cloud.replaced.filter((r) => r !== undefined)], [[], []]);
  });

  it('不带 id 的（直接从云端读的）不回执', () => {
    const { save } = setup();
    const cloud = new FakeCloud();
    save.attachCloud(cloud);
    cloud.send(otherDevice(20, 40, 1000));
    assert.deepEqual(cloud.acked, []);
  });
});

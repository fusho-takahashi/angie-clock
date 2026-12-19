import { Service, computed, signal } from '@angular/core';

const pad = (n: number) => n.toString().padStart(2, '0');
const dateFormat = new Intl.DateTimeFormat('ja-JP', { weekday: 'short' });

/** 現在時刻を signal として配る。秒の境目に合わせて更新する */
@Service()
export class Clock {
  private readonly _now = signal(new Date());
  readonly now = this._now.asReadonly();

  readonly hours = computed(() => this.now().getHours());
  readonly minutes = computed(() => this.now().getMinutes());
  readonly seconds = computed(() => this.now().getSeconds());

  readonly hh = computed(() => pad(this.hours()));
  readonly mm = computed(() => pad(this.minutes()));

  /** 例: 12月11日(金) */
  readonly date = computed(() => {
    const d = this.now();
    const weekday = dateFormat.format(d);
    return `${d.getMonth() + 1}月${d.getDate()}日(${weekday})`;
  });

  constructor() {
    const tick = () => {
      this._now.set(new Date());
      // setInterval(1000) だと少しずつ遅れるので、毎回次の秒の頭までの残りを計算する
      setTimeout(tick, 1000 - (Date.now() % 1000));
    };
    tick();
  }
}

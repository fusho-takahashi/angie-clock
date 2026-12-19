import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { Clock } from './clock';

export type Mode = 'demo' | 'device';
export type Mood = 'awake' | 'happy' | 'sleepy';
/** face: 顔と小さな時刻 / clock: 顔の窓いっぱいの時刻 */
export type View = 'face' | 'clock';

/** 元の SVG（viewBox 0 0 1080 1080）での目の中心 */
const EYES = [
  { cx: 499.3, cy: 627.88, rotate: 'translate(-154.12 1093.24) rotate(-86.97)' },
  { cx: 654.77, cy: 636.12, rotate: 'translate(-15.11 1256.29) rotate(-86.97)' },
] as const;

/** 線で描く目の path。happy は上に凸の弧、sleepy は下に凸の弧 */
const LINE_EYES = {
  happy: EYES.map((eye) => `M${eye.cx - 20} ${eye.cy + 8} q 20 -30 40 0`),
  sleepy: EYES.map((eye) => `M${eye.cx - 20} ${eye.cy} q 20 14 40 0`),
};

/**
 * 顔の傾き（度）。両目を結ぶ線の角度から求めた値で、元の SVG の目の rotate(-86.97) = 90° - 3.03° と一致する。
 * atan2(636.12 - 627.88, 654.77 - 499.3) ≒ 3.03°
 */
const FACE_TILT = 3.03;

/** 顔の窓の輪郭。背景・クリップ・夜間の減光で使い回す */
const FACE_PATH =
  'M759.4,503.43l-178.48,55.15-171.65-73.71c-20.26-8.7-41.75,9.48-36.53,30.9l36.91,151.58c1.64,6.72,6.2,12.35,12.43,15.35l148.48,71.38,155.19-55.28c6.52-2.32,11.65-7.44,13.99-13.95l52.73-146.83c7.45-20.75-12-41.1-33.06-34.59Z';

/**
 * device モードで見せる範囲＝ Pixel 6 Pro の画面全体を、3D プリントの箱と同じ縮尺で SVG 座標に置いたもの。
 * 縮尺と中心は model/tools/svg2scad.py の S・CX・CY と揃える（ずれると顔窓と表示が合わない）。
 */
const PRINT_SCALE = 0.24; // mm / SVG 単位
const PHONE_CENTER = { x: 582, y: 619 };
const SCREEN_MM = { width: 154.7, height: 71.4 }; // 6.71 インチ・3120×1440
const FACE_VIEWBOX = (() => {
  const width = SCREEN_MM.width / PRINT_SCALE;
  const height = SCREEN_MM.height / PRINT_SCALE;
  return `${PHONE_CENTER.x - width / 2} ${PHONE_CENTER.y - height / 2} ${width} ${height}`;
})();
const FULL_VIEWBOX = '0 0 1080 1080';

const random = (min: number, max: number) => min + Math.random() * (max - min);

@Component({
  selector: 'app-angie',
  templateUrl: './angie.html',
  styleUrl: './angie.css',
  host: {
    '[class.device]': "mode() === 'device'",
  },
})
export class Angie {
  readonly mode = input<Mode>('demo');
  readonly view = input<View>('face');
  /** 表情を固定したいとき用（確認・撮影用） */
  readonly moodOverride = input<Mood | null>(null);

  protected readonly clock = inject(Clock);
  protected readonly eyes = EYES;
  protected readonly lineEyes = LINE_EYES;
  protected readonly facePath = FACE_PATH;
  /** device モードでは顔の色を窓の外へ少しはみ出させ、箱に入れたときの位置ずれ（±0.5mm 程度）で黒い隙間が見えないようにする */
  protected readonly faceBleed = computed(() => (this.mode() === 'device' ? 16 : 0));

  /** 文字を顔の傾きにそろえる。(x, y) を軸に回す */
  protected tilt(x: number, y: number): string {
    return `rotate(${FACE_TILT} ${x} ${y})`;
  }

  protected readonly viewBox = computed(() =>
    this.mode() === 'device' ? FACE_VIEWBOX : FULL_VIEWBOX,
  );

  /** 時間帯で表情を決める。毎正時の30秒だけ喜ぶ */
  protected readonly mood = computed<Mood>(() => {
    const override = this.moodOverride();
    if (override) return override;
    const h = this.clock.hours();
    if (h >= 22 || h < 6) return 'sleepy';
    if (this.clock.minutes() === 0 && this.clock.seconds() < 30) return 'happy';
    return 'awake';
  });

  /** 有機 EL の焼き付き対策。1分ごとに顔のパーツを数ピクセルずらす（15分で一巡） */
  protected readonly drift = computed(() => {
    const m = this.clock.minutes();
    const dx = ((m % 5) - 2) * 3;
    const dy = ((Math.floor(m / 5) % 3) - 1) * 3;
    return `translate(${dx}px, ${dy}px)`;
  });

  /** コロンを1秒ごとに点滅させる */
  protected readonly colonVisible = computed(() => this.clock.seconds() % 2 === 0);

  protected readonly blinking = signal(false);
  protected readonly gaze = signal('translate(0px, 0px)');

  constructor() {
    // 何日も動かし続けるので、発火済みのタイマーは集合から消してメモリに溜めない
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const schedule = (fn: () => void, ms: number) => {
      const id = setTimeout(() => {
        timers.delete(id);
        fn();
      }, ms);
      timers.add(id);
    };

    // まばたき: 3〜7秒おきに 120ms だけ目を閉じる
    const blink = () => {
      this.blinking.set(true);
      schedule(() => this.blinking.set(false), 120);
      schedule(blink, random(3000, 7000));
    };
    // 視線: 4〜9秒おきに少しだけ目線を動かす
    const look = () => {
      this.gaze.set(`translate(${random(-8, 8).toFixed(1)}px, ${random(-4, 4).toFixed(1)}px)`);
      schedule(look, random(4000, 9000));
    };
    schedule(blink, 2000);
    schedule(look, 3000);

    inject(DestroyRef).onDestroy(() => timers.forEach(clearTimeout));
  }
}

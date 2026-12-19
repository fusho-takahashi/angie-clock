import { Component, DOCUMENT, effect, inject, signal } from '@angular/core';
import { Angie, Mode, Mood, View } from './angie';
import { AppUpdate } from './app-update';
import { AutoRetry } from './auto-retry';
import { ScreenWakeLock } from './screen-wake-lock';

const MOODS: readonly Mood[] = ['awake', 'happy', 'sleepy'];
const VIEW_KEY = 'angie-clock:view';

@Component({
  selector: 'app-root',
  imports: [Angie, AutoRetry],
  styleUrl: './app.css',
  host: {
    '[class.device]': "mode === 'device'",
  },
  template: `
    <!-- 描画中のエラーで画面が止まったままにならないよう、時間をおいて描画をやり直す -->
    @boundary {
      <app-angie
        [mode]="mode"
        [view]="view()"
        [moodOverride]="mood"
        (click)="toggleView()"
        [attr.title]="'タップで' + (view() === 'face' ? '時計' : '顔') + 'モードに切り替え'"
      />
    } @error {
      <app-auto-retry (retry)="$reset()" />
    }
    @if (mode === 'demo') {
      <p class="credit">
        Unofficial fan-made clock. Angie artwork from the
        <a href="https://angular.dev/press-kit">Angular press kit</a>.
        <a href="?mode=device">Device mode</a>
      </p>
    }
  `,
})
export class App {
  private readonly document = inject(DOCUMENT);
  private readonly storage = this.document.defaultView?.localStorage;
  private readonly params = new URLSearchParams(this.document.location.search);

  /** ?mode=device でスマホに表示する顔の窓だけのモード。指定なしは全身のデモ */
  protected readonly mode: Mode = this.params.get('mode') === 'device' ? 'device' : 'demo';
  /** ?mood=sleepy などで表情を固定できる（確認・撮影用） */
  protected readonly mood: Mood | null =
    MOODS.find((m) => m === this.params.get('mood')) ?? null;

  /** 顔モードと時計モード。?view=clock か、前回の選択を引き継ぐ */
  protected readonly view = signal<View>(
    (this.params.get('view') ?? this.storage?.getItem(VIEW_KEY)) === 'clock' ? 'clock' : 'face',
  );

  constructor() {
    inject(AppUpdate).enable();
    if (this.mode === 'device') {
      inject(ScreenWakeLock).enable();
    }
    // 再起動しても同じモードで立ち上がるように保存する
    effect(() => this.storage?.setItem(VIEW_KEY, this.view()));
  }

  /** タップで顔と時計を切り替える。ブラウザで開いているときは、ついでに全画面にする */
  protected toggleView(): void {
    this.view.update((v) => (v === 'face' ? 'clock' : 'face'));
    if (this.mode === 'device' && !this.document.fullscreenElement) {
      this.document.documentElement.requestFullscreen().catch(() => {});
    }
  }
}

import { Component, DestroyRef, inject, output } from '@angular/core';

/** 描画をやり直すまでの待ち時間 */
const RETRY_DELAY_MS = 10_000;

/**
 * @boundary の @error に置き、しばらく待ってから retry を発火する。
 * 端末は誰も触らないので、ボタンではなく時間で描画をやり直す。
 */
@Component({
  selector: 'app-auto-retry',
  template: `<p>表示を立て直しています…</p>`,
  styles: `
    :host {
      display: grid;
      place-items: center;
    }

    p {
      margin: 0;
      font: 16px/1.5 system-ui, sans-serif;
      color: #8a6a80;
    }
  `,
})
export class AutoRetry {
  readonly retry = output<void>();

  constructor() {
    const id = setTimeout(() => this.retry.emit(), RETRY_DELAY_MS);
    inject(DestroyRef).onDestroy(() => clearTimeout(id));
  }
}

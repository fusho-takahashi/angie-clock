import { DOCUMENT, Injectable, inject, signal } from '@angular/core';

/**
 * Screen Wake Lock API で画面を点けたままにする。
 * タブが裏に回ると自動で解除されるので、表に戻ったときに取り直す。
 */
@Injectable({ providedIn: 'root' })
export class ScreenWakeLock {
  private readonly document = inject(DOCUMENT);
  private enabled = false;

  /** いまロックを保持しているか */
  readonly active = signal(false);

  constructor() {
    this.document.addEventListener('visibilitychange', () => {
      if (this.enabled && this.document.visibilityState === 'visible') {
        void this.acquire();
      }
    });
  }

  enable(): void {
    this.enabled = true;
    void this.acquire();
  }

  private async acquire(): Promise<void> {
    const nav = this.document.defaultView?.navigator;
    if (!nav || !('wakeLock' in nav)) return;
    try {
      const sentinel = await nav.wakeLock.request('screen');
      this.active.set(true);
      sentinel.addEventListener('release', () => this.active.set(false));
    } catch {
      // 省電力モードなどで拒否されることがある。次に表へ戻ったときに再挑戦する
      this.active.set(false);
    }
  }
}

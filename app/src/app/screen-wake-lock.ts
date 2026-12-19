import { DOCUMENT, Service, inject, signal } from '@angular/core';

/**
 * Screen Wake Lock API で画面を点けたままにする。
 * タブが裏に回ると自動で解除されるので、表に戻ったときに取り直す。
 */
@Service()
export class ScreenWakeLock {
  private readonly document = inject(DOCUMENT);
  private enabled = false;

  private readonly _active = signal(false);
  /** いまロックを保持しているか */
  readonly active = this._active.asReadonly();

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
      this._active.set(true);
      sentinel.addEventListener('release', () => this._active.set(false));
    } catch {
      // 省電力モードなどで拒否されることがある。次に表へ戻ったときに再挑戦する
      this._active.set(false);
    }
  }
}

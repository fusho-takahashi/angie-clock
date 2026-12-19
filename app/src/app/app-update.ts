import { DOCUMENT, Service, effect, inject, signal } from '@angular/core';
import { SwUpdate } from '@angular/service-worker';
import { Clock } from './clock';

/** 新しいバージョンを確認する間隔 */
const CHECK_INTERVAL_MS = 60 * 60 * 1000;
/** 新しいバージョンに切り替える時刻（時）。寝顔の時間帯の中でも、誰も見ていない深夜にする */
const RELOAD_HOUR = 3;

/**
 * 開きっぱなしの端末に新しいバージョンを届ける。
 * Service Worker はページを開いたときにしか更新を確認しないので、定期的に確認し、
 * 新しいバージョンの準備ができていたら深夜に再読み込みして切り替える。
 */
@Service()
export class AppUpdate {
  private readonly swUpdate = inject(SwUpdate);
  private readonly clock = inject(Clock);
  private readonly document = inject(DOCUMENT);
  private enabled = false;

  /** 新しいバージョンをダウンロード済みで、再読み込みすれば切り替わる状態か */
  private readonly ready = signal(false);

  constructor() {
    effect(() => {
      if (this.ready() && this.clock.hours() === RELOAD_HOUR) {
        this.reload();
      }
    });
  }

  enable(): void {
    // ng serve では Service Worker が無効なので何もしない
    if (this.enabled || !this.swUpdate.isEnabled) return;
    this.enabled = true;

    this.swUpdate.versionUpdates.subscribe((event) => {
      if (event.type === 'VERSION_READY') this.ready.set(true);
    });
    // キャッシュが壊れて今のバージョンを動かせないときは、深夜を待たずに読み込み直す
    this.swUpdate.unrecoverable.subscribe(() => this.reload());

    setInterval(() => {
      // 通信できないときは失敗するが、次の確認で取り直せばよい
      this.swUpdate.checkForUpdate().catch(() => {});
    }, CHECK_INTERVAL_MS);
  }

  private reload(): void {
    this.document.location.reload();
  }
}

# Angie Clock

Angular の公式マスコット Angie の顔が時計になる、非公式のファンメイド作品です。古い Android スマホ（Pixel 6 Pro）を横置きで 3D プリントの枠に収め、Angie の顔の窓から見える画面を置き時計として使います。

公開ページ: https://fusho-takahashi.github.io/angie-clock/（スマホでは `?mode=device` を付けて開く）

## 構成

| ディレクトリ | 中身 |
| --- | --- |
| `app/` | 時計アプリ（Angular 22 / Signals / Zoneless / PWA） |
| `model/` | 3D プリントの枠（OpenSCAD） |
| `assets/` | Angie の SVG（公式素材） |
| `docs/` | ポーズと配色の検討図 |

## 使い方

```bash
cd app
npm start
```

| URL | 表示 |
| --- | --- |
| `/` | 全身のデモ |
| `/?mode=device` | 顔の窓だけ（スマホに表示する用。画面を点けたままにする） |
| `/?view=clock` を追加 | 時計モードで開く（顔の窓いっぱいに時刻と日付） |
| `/?mood=happy` などを追加 | 表情を固定する（`awake` / `happy` / `sleepy`） |

画面をタップすると、顔モードと時計モードが切り替わります。選んだモードは次に開いたときも引き継がれます。

PWA としてインストールすると、`?mode=device` が全画面・横向きで起動し、オフラインでも動きます。

## 3D モデル

`model/angie_clock.scad` を OpenSCAD で開き、`part` を切り替えて STL を書き出します。全パーツをまとめて書き出す場合:

```bash
model/build.sh
```

輪郭は公式 SVG から `model/tools/svg2scad.py` で生成しています（`model/angie_shapes.scad`）。縮尺を変えるときは、アプリ側の `app/src/app/angie.ts` の `PRINT_SCALE` と `PHONE_CENTER` もそろえてください。

## デプロイ

`main` に push すると、GitHub Actions が GitHub Pages に公開します（`.github/workflows/deploy.yml`）。

## クレジット

Angie のイラストは [Angular press kit](https://angular.dev/press-kit) の素材を使っています。このプロジェクトは Google および Angular チームとは関係のない、非公式のファンメイド作品です。

# そっと帖 🌱

> ちょっとした善行・感謝・プレゼントを **自分のためだけに** そっと記録する、私的ジャーナル。

そっと帖は「贈り合い」アプリではありません。誰かに送る・見せる・競うための機能は
意図的に持たず、**自分が気づいた小さな良い瞬間を、長く積み上げて見返す** ことだけに
価値を置いています。

---

## 設計の核心思想（このプロダクトの背骨）

> "贈り合い" ではなく "自分のための記録"。

お中元的な相互義務・ピアプレッシャーを排除するため、以下は **実装しておらず、将来も
追加しない前提** で設計しています。

- 他ユーザーへの送信・共有・通知、フォロー等のソーシャルグラフ
- 他者とのランキング・比較
- 記録が途切れたことを責める／煽る表現
  （リマインダーは "そっと誘う" だけ。ストリークや連続日数の煽りはありません）

「相手・対象」を書ける欄がありますが、これは **完全に自分用のメモ** で、どこにも
送信されません。

---

## 主な機能（MVP / PoC）

| 機能 | 内容 |
| --- | --- |
| 記録の追加 | 種別（善行／感謝／プレゼント）・ひとこと・日付・任意の絵文字・相手・向き。最短2タップで開始（タイムラインの ＋ → 種別はデフォルト選択済み） |
| タイムライン | 新しい順・日付グルーピング・種別を色／アイコンで識別・無限スクロール |
| フィルタ | 種別・相手・向きで絞り込み |
| ふりかえり | 今月の件数／種別の内訳／相手別の集計を、比較ではなく "気づき" として穏やかに表示 |
| 編集・削除 | タイムラインの記録をタップして編集・削除 |
| やさしいリマインド | 任意（opt-in）。時刻指定の **端末ローカル通知のみ**。コピーは非・罪悪感 |
| データ入出力 | JSON でエクスポート／インポート（追加 or 置き換え）。バックアップ・機種変対応 |

認証は不要・データは端末ローカル完結なので、ダウンロードして即使えます。

---

## 技術スタック

- **Expo SDK 56** + **TypeScript**（React 19 / React Native 0.85 / 新アーキテクチャ）
- **Expo Router**（ファイルベースルーティング、`src/app` 配下）
- **NativeWind v4**（Tailwind for RN）でスタイリング
- **Zustand** で状態管理
- **expo-sqlite** で永続化（リポジトリ層を1ファイルに分離）
- **expo-notifications**（ローカル通知のみ）
- **expo-file-system / expo-sharing / expo-document-picker** で JSON 入出力
- **expo-crypto** で UUID 生成

### なぜ NativeWind か
ユーティリティクラスで **配色・余白・ダーク/ライトを一箇所（`tailwind.config.js` +
`src/global.css`）に集約** でき、片手で素早く作る UI の試行錯誤が速いためです。
セマンティックな色トークンを CSS 変数で定義し、ダーク用の値を
`@media (prefers-color-scheme: dark)` に置くことで端末のカラースキームに自動追従させて
います（クラス名を二重に書かずに済む。iOS/Android/Web すべて同じ仕組みで動く）。

---

## ディレクトリ構成

```
src/
  app/                      # Expo Router のルート（画面）
    _layout.tsx             #   ルート: DB初期化 / 計測初期化 / Stack
    (tabs)/
      _layout.tsx           #   タブ（記録 / ふりかえり / 設定）
      index.tsx             #   タイムライン
      reflect.tsx           #   ふりかえり
      settings.tsx          #   設定（リマインド・入出力・FB）
    entry/
      new.tsx               #   記録の追加（モーダル）
      [id].tsx              #   記録の編集・削除（モーダル）
    +not-found.tsx
  components/               # 表示用コンポーネント（EntryCard, FilterBar, EntryForm…）
  data/                     # ★ データ層（ここが将来の差し替えポイント）
    types.ts                #   ドメイン型（Entry など）
    repository.ts           #   EntryRepository インターフェース
    sqlite.ts               #   SQLite 実装（SQLを知る唯一の場所）
    memory.ts               #   メモリ実装（Web プレビュー用・localStorage に保存）
    index.ts                #   getRepository()（iOS/Android → SQLite）
    index.web.ts            #   getRepository()（Web → メモリ実装）
    __tests__/              #   両実装に同じ仕様テストを流す契約テスト
  store/
    useEntryStore.ts        # Zustand（リポジトリを包む）
  lib/
    analytics.ts            # 計測の抽象化（1ファイル / 未設定でも完全動作）
    notifications.ts        # ローカル通知
    backup.ts               # JSON エクスポート / インポート
    dialog.ts               # 削除確認ダイアログ（iOS/Android/Web 共通）
    date.ts                 # 日付ユーティリティ
  test/
    sqliteShim.ts           # テスト用: expo-sqlite を Node 内蔵 SQLite で代替
  theme/
    tokens.ts               # 種別ごとのラベル・色クラス・絵文字
  config.ts                 # 差し替え用定数（FB URL / 計測キー / 既定時刻）
  global.css                # Tailwind ディレクティブ + 色トークン（light/dark）
```

### データ層の差し替え（将来のクラウド同期）
画面・ストアは `EntryRepository`（`src/data/repository.ts`）にしか依存していません。
Supabase 同期などに移行する場合は、同じインターフェースを満たすクラス
（例: `SupabaseEntryRepository`）を実装し、`src/data/index.ts` の `getRepository()`
で差し替えるだけで UI 変更は不要です。

`src/data/__tests__/repository.contract.test.ts` は **すべての実装に同じ仕様テストを流す**
契約テストです。新しい実装（Supabase など）を足したら、ここに1行追加すれば
既存の挙動（並び順・絞り込み・集計・取り込み）と一致しているかを確認できます。

---

## セットアップ

```bash
npm install
npx expo start
```

> 依存の追加は `npx expo install <pkg>`（SDK 整合バージョンが入る）を推奨します。
> バージョンずれが疑われる場合は `npx expo install --fix`。

### Expo Go での実機確認
1. スマホに **Expo Go** をインストール
2. `npx expo start` で表示される QR を Expo Go（Android）/ カメラ（iOS）で読み取る
3. 同一 Wi-Fi にいない場合は `npx expo start --tunnel`

> 注意: `expo-sqlite` / `expo-notifications` はネイティブモジュールですが Expo Go に
> 同梱されているため、Expo Go で一通り動作確認できます。ローカル通知も Expo Go で
> 受け取れます（プッシュ通知は対象外＝本アプリは使いません）。

### ブラウザでのプレビュー
```bash
npm run web
```
スマホが手元にないときの確認用です。Expo の Web 版 SQLite はまだ試験提供のため、
Web では保存先を `localStorage`（`src/data/memory.ts`）に切り替えています。
リマインド通知とバックアップの書き出し／取り込みはスマホアプリでのみ使えます。

### 型チェック / テスト
```bash
npm run typecheck
npm test
```
テストは Node 22.13 以上が必要です（内蔵の `node:sqlite` で本物の SQL を検証するため）。
PR では GitHub Actions（`.github/workflows/ci.yml`）で両方が自動実行されます。

> 開発サーバー起動中に `src/global.css` を編集すると、NativeWind と Expo のファイル監視が
> ぶつかってサーバーが落ちることがあります。その場合は `npx expo start` で再起動してください。

---

## 配布手順（EAS Build → TestFlight / Play 内部テスト）

```bash
npm i -g eas-cli
eas login
eas build:configure          # eas.json を生成（初回のみ）
```

`app.json` の `ios.bundleIdentifier` / `android.package` を自分のものに変更してください
（現状はプレースホルダ `com.example.kindnote`）。

### iOS（TestFlight）
```bash
eas build --platform ios --profile preview      # または production
eas submit --platform ios --latest              # App Store Connect へ提出
```
App Store Connect の TestFlight タブから内部／外部テスターに配布します。
（Apple Developer Program 登録が必要）

### Android（Play 内部テスト）
```bash
eas build --platform android --profile production
eas submit --platform android --latest          # Play Console へ提出
```
Play Console の「内部テスト」トラックにアップロードし、テスターのメールを登録して
オプトイン URL を共有します。

---

## アイコン / スプラッシュ

アイコンは「そっと書き留めた小さな良いことが芽吹く」イメージの双葉です。
すべての画像は `scripts/make-icons.js` の SVG 1つから生成しています。

| 用途 | ファイル | 仕様 |
| --- | --- | --- |
| アプリアイコン（iOS ほか） | `assets/images/icon.png` | 1024×1024・透過なし（iOS 要件） |
| Android アダプティブ前景 | `assets/images/android-icon-foreground.png` | 1024×1024・透過・マークは中央 62% |
| Android アダプティブ背景 | `assets/images/android-icon-background.png` | 1024×1024・生成り色 `#F5EFE3` |
| Android テーマアイコン | `assets/images/android-icon-monochrome.png` | 白一色のシルエット |
| スプラッシュ | `assets/images/splash-icon.png` | 透過・ライト/ダーク両方の背景で使用 |
| Web favicon | `assets/images/favicon.png` | 48×48 |

デザインを変えるときは `scripts/make-icons.js` の `mark()` を編集して再生成します。

```bash
npm i -D playwright && npx playwright install chromium
node scripts/make-icons.js assets/images
```

背景色などは `app.json`（`expo-splash-screen` / `adaptiveIcon.backgroundColor`）と
`src/global.css` の色トークンで調整できます。

--- | --- | --- |
| アプリアイコン | `assets/images/icon.png` | 1024×1024 |
| スプラッシュ画像 | `assets/images/splash-icon.png` | 透過 PNG（中央配置） |
| Android アダプティブ前景 | `assets/images/android-icon-foreground.png` | 1024×1024 |
| Web favicon | `assets/images/favicon.png` | 48×48 |

差し替え後、色は `app.json` の `splash` / `adaptiveIcon.backgroundColor` と、
`src/global.css` の色トークンで調整できます。

---

## PoC 用の計測・フィードバック

- **匿名イベント計測**（`src/lib/analytics.ts`）: `entry_created` / `app_opened` /
  `reflection_viewed` など、**個人情報やメモ本文を一切含まない** 粗いイベント名のみ。
  既定では無効（コンソールに出すだけ）で、`src/config.ts` の `ANALYTICS_APP_KEY` を
  設定すると有効化されます（Aptabase などモバイル向けを想定。統合ポイントを
  `analytics.ts` 内にコメントで明示）。**未設定でもアプリは完全に動作します。**
- **フィードバック導線**: 設定画面の「フィードバックを送る」。リンク先は
  `src/config.ts` の `FEEDBACK_URL`（mailto: でもフォーム URL でも可）で差し替え。

### PoC で見たい指標（仮説）
- **再訪率**: `app_opened` の日次／週次ユニーク（記録は習慣化が肝なので継続率が核心）
- **記録継続**: ユーザーあたりの累計記録数の分布、初回記録までの離脱率、
  「2件目を書いた人」の割合（最初のハードルを越えられたか）
- **ふりかえりの効用**: `reflection_viewed` を経た人の再訪率（見返す体験が定着に効くか）
- **リマインドの受容**: `reminder_enabled` 率（押し付けずに受け入れられているか）

> いずれも **他者比較ではなく、プロダクトの仮説検証** のための指標です。

---

## 将来拡張（v1 では非対象）

- **クラウド同期 / 複数端末**: `EntryRepository` を Supabase 実装に差し替え。
  `Entry` は `id`(uuid) と `updatedAt` を持つので、last-write-wins などの同期に乗せやすい設計。
- **認証**: 同期を入れる段で匿名 → 任意ログインへ。ローカル完結の即時利用体験は維持。
- **Apple Watch からの音声クイック記録**: 「ありがとう」を一言、手元で即記録。
  リポジトリ層が分離済みなので、入力経路を増やすだけで成立。
- 検索 / タグ / 写真添付 / 期間を選んだふりかえり など。

---

## ライセンス
MIT（`LICENSE` を参照）

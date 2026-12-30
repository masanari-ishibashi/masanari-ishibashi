# そっと帖 配布チェックリスト（TestFlight / Google Play 内部テスト）

ビルドの設定（`eas.json`・`app.json`）は準備済みです。ここから先は、ご自身の
Apple / Expo アカウントでのログインが必要な作業です。上から順に進めてください。

---

## 0. 先に確認すること（個人名を出さないために）

### 0-1. Apple Developer の契約種別を確認する
1. https://developer.apple.com/account を開いてサインイン
2. 「メンバーシップの詳細」の **エンティティの種類** を見る
   - **個人**：App Store に公開すると、販売元として**本名（法的氏名）が表示されます**。
     TestFlight でも、テスターに開発者名が表示される場合があります。
   - **組織**：販売元は組織名になり、個人名は表示されません。
3. 個人で、本名を出したくない場合の選択肢
   - TestFlight の**内部テスト**（自分で招待した人だけ）に留める
   - 一般公開する前に**組織として登録し直す**（法人格と D-U-N-S 番号が必要）

### 0-2. 個人を特定しない連絡先メールを用意する
次の3か所に表示・使用されます。勤務先や本名入りのアドレスは避けてください。
- アプリ内「フィードバックを送る」→ `src/config.ts` の `FEEDBACK_URL` を書き換える
- TestFlight の「フィードバック用メールアドレス」（テスターに表示されます）
- App Store の「サポート URL」「プライバシーポリシー」の連絡先

### 0-3. Expo アカウントのユーザー名
`eas init` を実行すると、Expo のユーザー名が `app.json` の `owner` に書き込まれ、
アプリ本体の設定にも含まれます。**本名ではないユーザー名**のアカウントを使ってください。

---

## 1. EAS（Expo のビルドサービス）を準備する

```bash
npm i -g eas-cli
eas login
eas init          # app.json に projectId と owner が追加される → コミットする
```

## 2. iOS 版をビルドする

```bash
eas build --platform ios --profile production
```

- 途中で Apple ID でのログインを求められます。証明書やプロビジョニングプロファイルは
  EAS が自動で作成します（「自動で作成しますか？」には Yes で問題ありません）。
- バンドル ID `app.sottocho.journal` が既に他者に使われているとエラーになります。
  その場合は `app.json` の `ios.bundleIdentifier` と `android.package` を
  別の中立な ID（例：`app.sottocho.notes`）に変えて再実行してください。
- ビルド番号は EAS が自動で増やします（`autoIncrement`）。

## 3. App Store Connect に送る

```bash
eas submit --platform ios --latest
```

- App Store Connect にアプリがまだ無ければ、このとき作成されます。
- アプリ名「そっと帖」が App Store 上で既に使われている場合は、
  「そっと帖 - 小さな良いことの記録」のように副題を付けて登録します
  （ホーム画面の表示名は `app.json` の「そっと帖」のままです）。
- 暗号化の輸出規制の質問は、`app.json` で申告済み（`ITSAppUsesNonExemptEncryption: false`）
  なので表示されません。

## 4. TestFlight でテスターに配る

App Store Connect → 対象アプリ → **TestFlight** タブ

| 方法 | 対象 | 審査 | 手順 |
| --- | --- | --- | --- |
| 内部テスト | App Store Connect のユーザー（最大100人） | 不要 | 「内部グループ」を作り、ユーザーを追加 |
| 外部テスト | メールアドレスまたは公開リンクで誰でも（最大1万人） | ベータ版審査あり（通常1〜2日） | 「外部グループ」を作り、テスト情報（説明・フィードバック用メール）を入力 |

テスターは iPhone に **TestFlight** アプリを入れ、招待メールまたはリンクから
インストールします。

## 5. App Store 公開時に必要なもの（TestFlight だけなら不要）

- **App のプライバシー**（App Store Connect の質問票）
  - 計測（`ANALYTICS_APP_KEY`）を設定していない場合：**「データを収集しない」**
  - Aptabase などの匿名計測を有効にした場合：「使用状況データ → 製品の操作」
    「ユーザーに紐づけない」「トラッキングに使用しない」
- **プライバシーポリシーの URL**：下書きを `docs/privacy-policy.md` に用意しています。
  本名と結びつかない場所（専用アカウントで作ったページなど）に公開してください。
- **サポート URL**、スクリーンショット（必須サイズは App Store Connect の表示に従ってください）

---

## 6. Android 版（任意）：Google Play 内部テスト

1. Google Play Console のデベロッパー登録（初回 25 ドル）
   - 個人アカウントでは、Play ストア上に**デベロッパー名が公開**されます。
     本名を避けたい場合は登録時の表示名に注意してください。
   - 新しく作った個人アカウントは、製品版として公開する前に
     「クローズドテスト（12人以上・14日間）」が必要です（本書作成時点の規定。最新は Play Console の
     表示を確認してください）。**内部テストには不要**です。
2. ビルド
   ```bash
   eas build --platform android --profile production   # .aab が作られる
   ```
3. **初回だけ** Play Console に手動でアップロードします（Google の制約）
   - Play Console → アプリを作成 → テスト → 内部テスト → 新しいリリース → `.aab` をアップロード
4. 2回目以降は `eas submit --platform android --latest` で送れます
   （Google Cloud のサービスアカウントキーの設定が必要）。

APK を直接配って試してもらうだけなら、ストアを通さずに
`eas build --platform android --profile preview` で APK を作れます。

---

## 7. 2回目以降の配布

- 利用者に見えるバージョン（1.0.0 → 1.0.1 など）は `app.json` の `version` を上げる
- ビルド番号は自動で増えるので、手で変える必要はありません
- 手順は 2 → 3 →（TestFlight でテスターに配布）の繰り返しです

# まいにち健康記録 開発者向けマニュアル

2026-12-11 / v1.0.2 基準

## 01  概要と構成

基準：2026年12月11日、v1.0.2 / versionCode 3。利用者によるRelease版実機・更新・自動生成の検証完了。Androidの知人向けAPK配布とGitHub PagesのPWAを対象とする。iOS、Google Play、サーバー同期、CSV出力は対象外。

React / TypeScript / Vite / Tailwind CSS / Recharts / Dexie (IndexedDB) / Capacitor 8。HashRouterを使用。Web版はサービスワーカーでオフライン対応、ネイティブ版は同梱Web資産を使用しPWA機能を無効化。

主要依存関係（package.jsonの指定）：React ^19.3.1、Vite ^8.4.0、TypeScript ~7.0.2、Dexie ^4.4.7、Recharts ^3.11.3、Capacitor core/android ^8.6.3、local-notifications ^8.3.1、filesystem ^8.1.6、share ^8.0.3。正確な解決済みバージョンはpackage-lock.jsonを参照。

**公開Web版**

```text
https://k-mikawa.github.io/health-log/
```

**AndroidアプリID**

```text
jp.kmikawa.healthlog（更新時に変更しない）
```


## 02  Windows開発環境の復元

VS Code、Git / GitHub Desktop、Node.jsとnpm、Android Studio、Android SDK（API 36を導入済み）、Platform Tools、安定版Build Tools、JDK 21を準備。既存PCの検証時はNode v26.14.0、npm 11.21.3、Temurin 21.0.13.1。新PCでは互換性を確認して導入する。

**リポジトリ取得**

```text
git clone https://github.com/K-mikawa/health-log.git
```

**依存関係の復元（プロジェクト直下）**

```text
npm ci
```

**環境確認**

```text
node -v / npm -v / adb version
```

ANDROID_HOMEはSDKの実際のパスを設定。Pathにplatform-toolsを追加。Android StudioのGradle JDKは21を指定。release.local.jsonのjdkPathも実際のJDK21に合わせる。Windows全体のJava設定を変更する必要はない。

既存androidフォルダは再生成しない。署名鍵は安全なバックアップから復元。release.local.jsonはGit管理外なので再作成する。日本語パスでのGradleチェック回避は既存android/gradle.propertiesを確認。OneDriveでロックが頻発するなら同期外の短いパスへ移す。


## 03  ソース構造と編集箇所

**src/pages / src/components**

```text
5画面と各機能のUI。layoutは共通ヘッダー・ナビゲーション・通知、recordは入力、homeはグラフ、calendarは日別表示、analysisは統計、settingsは設定・ガイド。
```

**src/database / src/types / src/hooks**

```text
db.ts：Dexie定義。各Repository：検証・CRUD・設定・バックアップ。health.ts：型と選択肢。useHealthData.ts：データ取得。
```

**src/utils / src/services / src/styles**

```text
日付・統計・集計・通知・ネイティブバックアップ・CSS。index.cssは共通テーマ。
```

**public / vite.config.ts / capacitor.config.ts**

```text
PWAアイコン・ビルドモード・アプリIDとdist設定。Web baseは /health-log/、nativeは相対パス。
```

**android / scripts / releases**

```text
Androidネイティブプロジェクト、android-release.ps1、配布済みAPK。package.jsonでバージョンとコマンドを管理。
```


## 04  データモデルと統計

HealthLogDatabase（Dexie）。bloodPressureRecords：id、date、measuredAt、systolic、diastolic、pulse、timing、arm、memo、監査日時。bowelRecords：id、date、occurredAt、condition、amount（任意）、memo、監査日時。bowelDailyStatus：date、status、updatedAt。settings：id=1、表示・通知・基準値など。

論理日付の既定境界は午前3時。実測日時は変更せず、境界変更時に日付を再分類。排便なしと未記録は区別する。境界変更で排便ありと衝突した排便なし状態は失われ得る。

血圧分析：平均、中央値、最大最小、母標準偏差、CV、脈圧、朝夜比較、基準値超過、ヒストグラム、箱ひげ、時系列。測定単位・日平均単位を区別し欠測を除外。

お通じ分析：件数、状態・量の割合、日数、間隔、連続日数、時間帯・曜日、期間別推移。未記録を排便なしと扱わない。状態はカテゴリであり数値平均しない。

JSONバックアップは4テーブルを対象とし、復元は置換。測定腕の直近選択はlocalStorageでありJSON対象外。DB構造変更時はDexieのversionとupgrade処理、旧JSON互換性、実機更新を検証する。


## 05  開発・テスト・Web公開

**ローカル開発**

```text
npm run dev
```

**静的検証・自動テスト**

```text
npm run lint  /  npx vitest run
```

**Webビルド・確認**

```text
npm run build  /  npm run preview
```

**Android開発**

```text
npm run android:sync  /  npm run android:open
```

Android StudioでGradle Sync後、Runで実機またはエミュレーターを確認。Debug版とRelease版は署名が違うため同じIDで上書きできない。切替前にJSONを端末外へ保存する。

GitHub Desktopで変更を確認しCommit to main → Push origin。GitHub Actionsのdeploy.ymlがWeb版をビルドしPagesへ公開する。Actionsの成功と公開URLを確認。PWAの更新通知に従って再読み込みする。APK配布は別工程。


## 06  APKリリース手順

**次版の例（1.0.3 / code 4）**

```text
npm version 1.0.3 --no-git-tag-version
```

**Android内部バージョン**

```text
npm pkg set androidVersionCode=4 --json
```

**確認**

```text
npm pkg get version androidVersionCode
```

**署名済みAPKを生成**

```text
npm run android:release
```

パスワードを2回のプロンプトで入力（ストア・鍵）。スクリプトはlint、Vitest、native build、Capacitor sync、Gradle assembleRelease、apksigner、証明書照合、aaptによるID・バージョン照合、コピー、ハッシュ表示を実施。出力：releases/health-log-v1.0.3.apk。

同名APKが存在すると停止する。配布済み版を上書きせず、次のversionNameとversionCodeを使用する。署名鍵・アプリIDは維持。更新前にバックアップし、アンインストールせず上書き更新してデータ・通知・設定・オフラインを確認する。


## 07  署名・ローカル設定・秘密管理

release.local.jsonはGit管理外。jdkPath、keystorePath、keyAlias、certificateSha256の4項目を設定する。パスはJSONのバックスラッシュを二重にする。

**jdkPath の例**

```text
%USERPROFILE%\.jdks\temurin-21.0.13.1
```

**keystorePath の例**

```text
%USERPROFILE%\AndroidKeystores\health-log-release.jks
```

**keyAlias / certificateSha256**

```text
health-log / 既存配布APKの証明書SHA-256 digest（apksigner verify --print-certsで取得）
```

署名鍵は原本と暗号化した別媒体のバックアップを保持。パスワードは別途安全に管理。スクリプトは署名時のみ一時環境変数にパスワードを渡し、終了時に削除する。実行中のPCを信頼できる状態に保つ。

Gitに含めない：release.local.json、releases/、APK、JKS、keystore、健康記録JSON、node_modules、dist。既に追跡済みのファイルには.gitignoreが効かない。GitHub Desktopで差分を確認する。


## 08  トラブル対応と保守

JDK or keystore not found：release.local.jsonのパスと実ファイルを確認。Stable Android SDK Build Tools not found：SDK Managerで安定版Build Toolsを導入しANDROID_HOMEを確認。

APK already exists：既存配布版を保護するため停止。新しいバージョンを設定する。Signing certificate mismatch：元の署名鍵・エイリアス・証明書ハッシュを確認し、照合を無効化しない。

GradleのAccessDenied：Android Studioを閉じ、OneDrive同期を一時停止し、生成物android/app/buildを削除して再試行。ソースや署名鍵は削除しない。

通知：OS権限・省電力・記録済み判定を確認。ネイティブ通知は約30日先まで予約し起動時等に更新。厳密な時刻は保証しない。強制停止後の通知は保証対象外。

npm audit --omit=dev と npm audit で定期確認。過去の検証では本番依存0件、開発依存に残存警告あり。強制更新は避け、互換性を確認して更新する。

リリース前チェック：lint・テスト、署名・ID・バージョン、実機CRUD、グラフ、テーマ、通知、バックアップ復元、上書き更新、オフライン、Gitの秘密情報確認。

資料の根拠：開発チャットでの検証報告、step10-6-release-automation.zipのpackage.jsonとPowerShell、既存のガイド実装履歴。最終PC上の全ソースを再取得したわけではないため、実際のファイルと差異があれば現行ソースを優先する。


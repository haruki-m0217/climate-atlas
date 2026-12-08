# Climate Atlas & Quiz

共通テスト（地理総合・地理探究）対策と、気候・大地形メカニズムへの知的好奇心を両立したインタラクティブ気候学習 Web アプリです。

## 主な機能

- **Explore（インタラクティブ気候アトラス）**
  - 世界地図上に **32 都市**（＋ユーザー追加の My 都市）をケッペン気候区分（A〜E, H）別に色分け配置
  - 気候帯フィルタ・赤道／南北回帰線・**主要海流**・**気圧帯季節移動（1月⇔7月）**・**プレート境界アニメーション（塗り分け＋進行矢印）**・**新期造山帯**レイヤー
  - 雨温図 ⇔ ハイサーグラフの切り替え＆判定基準ライン（18℃ / 10℃ / -3℃）＆ハイサーグラフ「シルエット瞬殺ガイド」
  - 気候帯ごとのオリジナルフラット図鑑 SVG イラスト＆メカニズム解説
- **Quiz（雨温図・気候クイズ）**
  - **4地点 × 4グラフ マッチング（共通テスト本番形式）**：1画面完結レイアウト、Y軸統一比較、重複選択チェック＆消去法解説
  - 4択モード：都市名当て / ケッペン気候区分当て / 南半球トラップ特化 / 苦手克服（軽量SRS）
  - PC キーボードショートカット（`1`〜`4` キーで選択、`Enter` で次へ）
  - 誤答時は「選んだ都市（または区分）」と「正解都市」の雨温図を共通スケールで並列比較

## 開発・検証コマンド

```powershell
cd apps\climate-atlas
npm install
npm run verify-data   # cities.json 全32都市と koppen.ts 判定ロジックの自動整合性検証
npm run typecheck     # TypeScript 型チェック
npm run build         # 本番ビルド (dist/ 出力)
npm run dev           # 開発サーバー起動 (http://0.0.0.0:5179)
```

`vite.config.ts` で専用ポート **`5179`**（`strictPort: true`, `host: '0.0.0.0'`）を固定しています。

---

## 一般公開手順 1：Vercel での常時公開（推奨）

Tailscale を使っていない友人や学校端末からも HTTPS で常時アクセスできるようにする手順です。API キー不要の静的フロントエンド（`dist/`）＋ `vercel.json`（SPA リライト設定済み）のため、無料でそのまま公開できます。

### 方法 A：GitHub 連携でデプロイ（最も簡単）
1. リポジトリを GitHub に push します。
2. [Vercel](https://vercel.com/) にログインし、「Add New Project」から対象リポジトリを選択します。
3. **Root Directory** に `apps/climate-atlas` を指定します（Framework Preset: `Vite`、Build Command: `npm run build`、Output Directory: `dist` が自動認識されます）。
4. 「Deploy」を押すと常時公開用の `https://<project>.vercel.app` が発行されます。

### 方法 B：CLI から直接デプロイ
```powershell
cd apps\climate-atlas
npx vercel --prod
```

---

## 一般公開手順 2：Tailscale Funnel での一時一般公開（既存設定を邪魔しない手順）

ローカルで動かしている開発サーバー（`5179`）を、一時的に Tailnet 外のインターネットへ共有したい場合の手順です。**既存の `tailscale serve`（`8443` 等）を上書きしないよう、別の空きポート（例：`10000`、`443`、`8443` 等）を指定してください**。

### 1. 既存設定の事前確認（必須）
```powershell
tailscale serve status
```

### 2. 空きポートで一時一般公開（例：ポート 10000）
※ Tailscale 管理画面（Access Controls）で Funnel が許可されている必要があります。
```powershell
tailscale funnel --bg --https=10000 http://localhost:5179
```

### 3. 一時公開の安全な停止（他ポートへ影響しない単体解除）
```powershell
tailscale funnel --https=10000 off
```

---

## Tailnet 内限定でのスマホ公開手順（自分専用）

```powershell
tailscale serve status
tailscale serve --bg --https=8443 http://localhost:5179
# 解除時（他の設定を残したまま単体停止）
tailscale serve --https=8443 off
```

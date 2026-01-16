<<<<<<< HEAD
# マンション管理システム

React Native (Expo) と Firebase を使用したマンション管理システムです。

## 機能

### 管理者機能
- 異常検知の送信と解除
- タイムライン表示（異常検知履歴）
- 住民へのお知らせ送信
- 申請管理
- 問い合わせ管理

### 住民機能
- お知らせ受信
- 異常検知通知の確認
- 申請提出
- 問い合わせ送信

## セットアップ

### 前提条件
- Node.js (v16以上)
- npm または yarn
- Expo CLI
- Firebaseアカウント

### インストール手順

1. リポジトリをクローン
```bash
git clone <repository-url>
cd <project-directory>
```

2. 依存関係をインストール
```bash
npm install
```

3. Firebase設定ファイルを作成
```bash
cp firebaseConfig.example.ts firebaseConfig.ts
```

4. `firebaseConfig.ts` を編集して、あなたのFirebase設定を入力

または、環境変数を使用する場合：
```bash
cp .env.example .env
```
`.env` ファイルを編集して、Firebase設定を入力

5. 開発サーバーを起動
```bash
npm start
```

## 使用技術

- **フロントエンド**: React Native, Expo
- **バックエンド**: Firebase Realtime Database
- **ルーティング**: Expo Router
- **UI**: React Native, Expo Linear Gradient
- **アイコン**: Expo Vector Icons

## プロジェクト構造

```
.
├── app/                      # アプリケーションのメイン画面
│   ├── client/              # 住民用画面
│   ├── login/               # ログイン画面（iPhone/Android/Admin）
│   ├── management/          # 管理者用画面
│   └── index.tsx            # エントリーポイント
├── components/              # 再利用可能なコンポーネント
├── constants/               # 定数・テーマ
├── hooks/                   # カスタムフック
├── assets/                  # 画像などのアセット
└── firebaseConfig.ts        # Firebase設定（要作成）
```

## ログイン

### 管理者
- 管理者専用ログイン画面からログイン
- PC最適化

### 住民（iPhone）
- iPhone端末専用ログイン画面
- 簡易パスワード（PIN）機能あり

### 住民（Android）
- Android端末専用ログイン画面
- 簡易パスワード（PIN）機能あり

## セキュリティ注意事項

- `firebaseConfig.ts` は `.gitignore` に含まれています
- 本番環境では環境変数を使用してください
- Firebase のセキュリティルールを適切に設定してください

## ライセンス

このプロジェクトは個人利用を目的としています。

## 開発者

開発に関する質問や問題がある場合は、Issueを作成してください。
=======
# mobile-client
SECUREの一旦完成形
>>>>>>> 6ff1d2f911765bd251d73922b40ce36f5b60f143

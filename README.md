# メールアドレス判定

RFC 5322 の実務でよく使うルールに基づくメールアドレス検証ロジックです。

## ファイル

| ファイル | 説明 |
|---------|------|
| `email-validator-core.js` | 判定ロジック本体（ブラウザ直読み込み可） |
| `email-validator.js` | Node.js テスト用 ESM ラッパー |
| `app.js` | ブラウザ UI |
| `index.html` | デモ画面 |
| `email-validator.test.js` | テスト |

## 使い方

### ブラウザ（モジュール）

```javascript
import { validateEmail, isValidEmail, getEmailError } from './email-validator.js';

const result = validateEmail('user@example.com');
// { valid: true, code: 'OK', message: '...', normalized: 'user@example.com', parts: {...} }

if (isValidEmail(input.value)) { /* OK */ }

const err = getEmailError(input.value); // 無効時のみ文字列
```

### Node.js

```bash
node --test email-validator.test.js
```

## 検証内容

- 全体 254 文字以内
- ローカル部 64 文字以内（@ の前）
- ドメイン部 253 文字以内（@ の後）
- `@` はちょうど 1 つ
- ローカル部: 英数字と `!#$%&'*+/=?^_\`{|}~-`、ドットは連続・先頭末尾不可
- ドメイン: ラベル形式（各 63 文字以内）、TLD 必須（オプションで無効化可）
- オプション: 表示名付き、IP ドメイン

## 起動（デモ UI）

**方法1:** `index.html` をブラウザで直接開く（ダブルクリックでも可）

**方法2:** ローカルサーバー経由

```bash
cd email-validator
python -m http.server 8080
```

http://localhost:8080 を開く

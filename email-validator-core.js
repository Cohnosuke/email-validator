/**
 * メールアドレス判定ロジック
 * RFC 5322 の実務でよく使うサブセットに基づく検証
 */

/** @typedef {'OK'|'EMPTY'|'TOO_LONG'|'NO_AT'|'MULTIPLE_AT'|'LOCAL_EMPTY'|'LOCAL_TOO_LONG'|'LOCAL_INVALID'|'LOCAL_DOT'|'DOMAIN_EMPTY'|'DOMAIN_TOO_LONG'|'DOMAIN_INVALID'|'DOMAIN_LABEL'|'DOMAIN_TLD'|'IP_DOMAIN_NOT_ALLOWED'|'DISPLAY_NAME_INVALID'} ValidationCode */

/**
 * @typedef {Object} EmailValidationOptions
 * @property {boolean} [normalize=true] - 前後空白除去・ドメイン小文字化
 * @property {boolean} [requireTld=true] - トップレベルドメイン必須（例: .com）
 * @property {boolean} [allowIPDomain=false] - IP リテラルドメイン（user@[192.0.2.1]）を許可
 * @property {boolean} [allowDisplayName=false] - 表示名付き（"名前 <a@b.com>"）を許可
 */

/**
 * @typedef {Object} EmailValidationResult
 * @property {boolean} valid - 有効なら true
 * @property {ValidationCode} code - 結果コード
 * @property {string} message - 日本語メッセージ
 * @property {string|null} normalized - 正規化後のメール（無効時は null）
 * @property {{ local: string, domain: string }|null} parts - 分解結果
 */

const MAX_TOTAL_LENGTH = 254;
const MAX_LOCAL_LENGTH = 64;
const MAX_DOMAIN_LENGTH = 253;
const MAX_LABEL_LENGTH = 63;

/** ローカル部: 英数字と一般的な記号（ドットは連続・先頭末尾不可） */
const LOCAL_PART_PATTERN =
  /^[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+)*$/;

/** ドメインラベル: 英数字・ハイフン（先頭末尾はハイフン不可） */
const DOMAIN_LABEL_PATTERN = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/;

/** 表示名付きメールからアドレス部分を抽出 */
const DISPLAY_NAME_PATTERN = /^[^<]*<([^>]+)>$/;

/** IP リテラルドメイン [IPv4] または [IPv6] */
const IP_DOMAIN_PATTERN = /^\[([^\]]+)\]$/;

const MESSAGES = {
  OK: '有効なメールアドレスです',
  EMPTY: 'メールアドレスを入力してください',
  TOO_LONG: `メールアドレスは ${MAX_TOTAL_LENGTH} 文字以内にしてください`,
  NO_AT: '@ を1つ含めてください',
  MULTIPLE_AT: '@ は1つだけ使用できます',
  LOCAL_EMPTY: 'ローカル部（@ の前）が空です',
  LOCAL_TOO_LONG: `ローカル部は ${MAX_LOCAL_LENGTH} 文字以内にしてください`,
  LOCAL_INVALID: 'ローカル部に使用できない文字が含まれています',
  LOCAL_DOT: 'ローカル部の先頭・末尾にドットは使えません。また連続するドットも不可です',
  DOMAIN_EMPTY: 'ドメイン部（@ の後）が空です',
  DOMAIN_TOO_LONG: `ドメイン部は ${MAX_DOMAIN_LENGTH} 文字以内にしてください`,
  DOMAIN_INVALID: 'ドメイン部の形式が不正です',
  DOMAIN_LABEL: 'ドメインの各ラベルは 1〜63 文字の英数字・ハイフンで構成してください',
  DOMAIN_TLD: 'トップレベルドメイン（.com など）が必要です',
  IP_DOMAIN_NOT_ALLOWED: 'IP アドレス形式のドメインは許可されていません',
  DISPLAY_NAME_INVALID: '表示名付きメールの形式が不正です',
};

/**
 * 結果オブジェクトを生成
 * @param {ValidationCode} code
 * @param {string|null} normalized
 * @param {{ local: string, domain: string }|null} parts
 * @returns {EmailValidationResult}
 */
function result(code, normalized = null, parts = null) {
  return {
    valid: code === 'OK',
    code,
    message: MESSAGES[code],
    normalized,
    parts,
  };
}

/**
 * 表示名付き形式からメール部分を取り出す
 * @param {string} input
 * @returns {{ ok: boolean, email: string }}
 */
function extractFromDisplayName(input) {
  const trimmed = input.trim();
  const match = trimmed.match(DISPLAY_NAME_PATTERN);
  if (!match) {
    if (trimmed.includes('<') || trimmed.includes('>')) {
      return { ok: false, email: '' };
    }
    return { ok: true, email: trimmed };
  }
  return { ok: true, email: match[1].trim() };
}

/**
 * IPv4 アドレスか簡易判定
 * @param {string} host
 */
function isIPv4(host) {
  const parts = host.split('.');
  if (parts.length !== 4) return false;
  return parts.every((p) => {
    if (!/^\d{1,3}$/.test(p)) return false;
    const n = Number(p);
    return n >= 0 && n <= 255;
  });
}

/**
 * ドメイン部を検証
 * @param {string} domain
 * @param {EmailValidationOptions} options
 * @returns {ValidationCode}
 */
function validateDomain(domain, options) {
  if (!domain) return 'DOMAIN_EMPTY';
  if (domain.length > MAX_DOMAIN_LENGTH) return 'DOMAIN_TOO_LONG';

  const ipMatch = domain.match(IP_DOMAIN_PATTERN);
  if (ipMatch) {
    if (!options.allowIPDomain) return 'IP_DOMAIN_NOT_ALLOWED';
    const host = ipMatch[1];
    if (!isIPv4(host) && !host.includes(':')) return 'DOMAIN_INVALID';
    return 'OK';
  }

  if (domain.startsWith('.') || domain.endsWith('.') || domain.includes('..')) {
    return 'DOMAIN_INVALID';
  }

  const labels = domain.split('.');
  if (labels.length < 2 && options.requireTld) return 'DOMAIN_TLD';

  for (const label of labels) {
    if (!label || label.length > MAX_LABEL_LENGTH) return 'DOMAIN_LABEL';
    if (!DOMAIN_LABEL_PATTERN.test(label)) return 'DOMAIN_LABEL';
  }

  if (options.requireTld) {
    const tld = labels[labels.length - 1];
    if (tld.length < 2 || !/^[a-zA-Z]+$/.test(tld)) return 'DOMAIN_TLD';
  }

  return 'OK';
}

/**
 * ローカル部を検証
 * @param {string} local
 * @returns {ValidationCode}
 */
function validateLocal(local) {
  if (!local) return 'LOCAL_EMPTY';
  if (local.length > MAX_LOCAL_LENGTH) return 'LOCAL_TOO_LONG';
  if (local.startsWith('.') || local.endsWith('.') || local.includes('..')) {
    return 'LOCAL_DOT';
  }
  if (!LOCAL_PART_PATTERN.test(local)) return 'LOCAL_INVALID';
  return 'OK';
}

/**
 * メールアドレスを詳細に判定する
 * @param {unknown} input
 * @param {EmailValidationOptions} [options]
 * @returns {EmailValidationResult}
 */
function validateEmail(input, options = {}) {
  const opts = {
    normalize: true,
    requireTld: true,
    allowIPDomain: false,
    allowDisplayName: false,
    ...options,
  };

  if (input === null || input === undefined) {
    return result('EMPTY');
  }

  let raw = String(input);
  if (opts.normalize) {
    raw = raw.trim();
  }

  if (!raw) {
    return result('EMPTY');
  }

  if (raw.length > MAX_TOTAL_LENGTH) {
    return result('TOO_LONG');
  }

  let email = raw;
  if (opts.allowDisplayName) {
    const extracted = extractFromDisplayName(raw);
    if (!extracted.ok) return result('DISPLAY_NAME_INVALID');
    email = extracted.email;
  }

  const atCount = (email.match(/@/g) || []).length;
  if (atCount === 0) return result('NO_AT');
  if (atCount > 1) return result('MULTIPLE_AT');

  const atIndex = email.indexOf('@');
  const local = email.slice(0, atIndex);
  const domain = email.slice(atIndex + 1);

  const localCode = validateLocal(local);
  if (localCode !== 'OK') return result(localCode);

  const domainCode = validateDomain(domain, opts);
  if (domainCode !== 'OK') return result(domainCode);

  const normalizedDomain = opts.normalize ? domain.toLowerCase() : domain;
  const normalized = `${local}@${normalizedDomain}`;
  const parts = { local, domain: normalizedDomain };

  return result('OK', normalized, parts);
}

/**
 * 有効かどうかだけを返す（簡易版）
 * @param {unknown} input
 * @param {EmailValidationOptions} [options]
 * @returns {boolean}
 */
function isValidEmail(input, options) {
  return validateEmail(input, options).valid;
}

/**
 * エラーメッセージだけ取得（無効時）。有効なら null
 * @param {unknown} input
 * @param {EmailValidationOptions} [options]
 * @returns {string|null}
 */
function getEmailError(input, options) {
  const r = validateEmail(input, options);
  return r.valid ? null : r.message;
}

/** ブラウザ・Node 共通の公開 API */
const EmailValidator = { validateEmail, isValidEmail, getEmailError };

if (typeof window !== 'undefined') {
  window.EmailValidator = EmailValidator;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = EmailValidator;
}

/**
 * メール判定ロジックの簡易テスト（Node.js 18+）
 * 実行: node --test email-validator.test.js
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validateEmail, isValidEmail, getEmailError } from './email-validator.js';

describe('validateEmail', () => {
  it('有効な一般的なアドレス', () => {
    const r = validateEmail('user@example.com');
    assert.equal(r.valid, true);
    assert.equal(r.code, 'OK');
    assert.equal(r.normalized, 'user@example.com');
  });

  it('プラス・ドット付きローカル部', () => {
    assert.equal(isValidEmail('user.name+tag@example.co.jp'), true);
  });

  it('前後空白を除去して正規化', () => {
    const r = validateEmail('  User@Example.COM  ');
    assert.equal(r.valid, true);
    assert.equal(r.normalized, 'User@example.com');
  });

  it('空文字は無効', () => {
    assert.equal(validateEmail('').code, 'EMPTY');
    assert.equal(validateEmail('   ').code, 'EMPTY');
  });

  it('@ なしは無効', () => {
    assert.equal(validateEmail('not-an-email').code, 'NO_AT');
  });

  it('@ 複数は無効', () => {
    assert.equal(validateEmail('a@@b.com').code, 'MULTIPLE_AT');
  });

  it('ローカル部の連続ドットは無効', () => {
    assert.equal(validateEmail('a..b@example.com').code, 'LOCAL_DOT');
  });

  it('ローカル部 65 文字以上は無効', () => {
    const local = 'a'.repeat(65);
    assert.equal(validateEmail(`${local}@example.com`).code, 'LOCAL_TOO_LONG');
  });

  it('ドメインに TLD がない場合は無効', () => {
    assert.equal(validateEmail('user@localhost').code, 'DOMAIN_TLD');
  });

  it('requireTld: false なら TLD なしも可', () => {
    assert.equal(isValidEmail('user@localhost', { requireTld: false }), true);
  });

  it('表示名付き（許可時）', () => {
    const r = validateEmail('山田 <taro@example.com>', { allowDisplayName: true });
    assert.equal(r.valid, true);
    assert.equal(r.normalized, 'taro@example.com');
  });

  it('表示名付き（未許可時は @ 前が不正）', () => {
    const r = validateEmail('山田 <taro@example.com>');
    assert.equal(r.valid, false);
  });

  it('IP ドメイン（未許可）', () => {
    assert.equal(validateEmail('user@[192.0.2.1]').code, 'IP_DOMAIN_NOT_ALLOWED');
  });

  it('IP ドメイン（許可時）', () => {
    assert.equal(
      isValidEmail('user@[192.0.2.1]', { allowIPDomain: true, requireTld: false }),
      true
    );
  });
});

describe('getEmailError', () => {
  it('有効時は null', () => {
    assert.equal(getEmailError('a@b.co'), null);
  });

  it('無効時はメッセージ', () => {
    assert.ok(getEmailError('invalid'));
  });
});

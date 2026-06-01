/**
 * メール判定 UI（通常スクリプト。file:// でも動作）
 */
(function () {
  const { validateEmail } = window.EmailValidator || {};

  const form = document.getElementById('form');
  const input = document.getElementById('email');
  const loadError = document.getElementById('load-error');
  const statusBanner = document.getElementById('status-banner');
  const statusLabel = document.getElementById('status-label');
  const statusHint = document.getElementById('status-hint');
  const resultPanel = document.getElementById('result');
  const detailVerdict = document.getElementById('detail-verdict');
  const detailMessage = document.getElementById('detail-message');
  const detailInput = document.getElementById('detail-input');
  const detailNormalized = document.getElementById('detail-normalized');
  const detailParts = document.getElementById('detail-parts');
  const detailCode = document.getElementById('detail-code');
  const rowNormalized = document.getElementById('row-normalized');
  const rowParts = document.getElementById('row-parts');
  const sampleList = document.getElementById('sample-list');

  if (typeof validateEmail !== 'function') {
    loadError.textContent =
      '判定ロジックを読み込めませんでした。email-validator-core.js と app.js が同じフォルダにあるか確認してください。';
    loadError.classList.remove('hidden');
    return;
  }

  const samples = [
    'user@example.com',
    'user.name+tag@example.co.jp',
    'invalid@@example.com',
    'no-at-sign.com',
    '.user@example.com',
    'user@',
    'user@.com',
    'a'.repeat(65) + '@example.com',
    '山田太郎 <taro@example.com>',
  ];

  function getOptions() {
    return {
      allowDisplayName: document.getElementById('opt-display-name').checked,
      allowIPDomain: document.getElementById('opt-ip').checked,
      requireTld: document.getElementById('opt-no-tld').checked,
    };
  }

  /** 未入力状態 */
  function showIdle() {
    input.classList.remove('input--valid', 'input--invalid');
    statusBanner.className = 'status-banner status-banner--idle';
    statusBanner.querySelector('.status-banner__icon').textContent = '?';
    statusLabel.textContent = '未判定';
    statusHint.textContent = 'メールアドレスを入力してください';

    resultPanel.className = 'result-panel result-panel--idle';
    detailVerdict.textContent = '—';
    detailVerdict.className = '';
    detailMessage.textContent = '入力を待っています';
    detailInput.textContent = '—';
    detailNormalized.textContent = '—';
    detailParts.textContent = '—';
    detailCode.textContent = '—';
    rowNormalized.hidden = true;
    rowParts.hidden = true;
  }

  /** 判定結果を画面に反映 */
  function showResult(value) {
    const trimmed = value.trim();
    if (!trimmed) {
      showIdle();
      return;
    }

    const r = validateEmail(value, getOptions());

    input.classList.remove('input--valid', 'input--invalid');
    input.classList.add(r.valid ? 'input--valid' : 'input--invalid');

    statusBanner.className = `status-banner status-banner--${r.valid ? 'valid' : 'invalid'}`;
    statusBanner.querySelector('.status-banner__icon').textContent = r.valid ? '✓' : '✗';
    statusLabel.textContent = r.valid ? '有効なメールアドレス' : '無効なメールアドレス';
    statusHint.textContent = r.message;

    resultPanel.className = `result-panel result-panel--${r.valid ? 'valid' : 'invalid'}`;
    detailVerdict.textContent = r.valid ? 'OK（有効）' : 'NG（無効）';
    detailVerdict.className = r.valid ? 'verdict-ok' : 'verdict-ng';
    detailMessage.textContent = r.message;
    detailInput.textContent = value;
    detailCode.textContent = r.code;

    if (r.normalized) {
      rowNormalized.hidden = false;
      detailNormalized.textContent = r.normalized;
    } else {
      rowNormalized.hidden = true;
      detailNormalized.textContent = '—';
    }

    if (r.parts) {
      rowParts.hidden = false;
      detailParts.textContent = `ローカル部: ${r.parts.local} ／ ドメイン部: ${r.parts.domain}`;
    } else {
      rowParts.hidden = true;
      detailParts.textContent = '—';
    }
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    showResult(input.value);
  });

  input.addEventListener('input', () => showResult(input.value));

  document.querySelectorAll('.options input').forEach((el) => {
    el.addEventListener('change', () => {
      if (input.value.trim()) showResult(input.value);
    });
  });

  samples.forEach((s) => {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sample-btn';
    btn.textContent = s.length > 40 ? s.slice(0, 40) + '…' : s;
    btn.title = s;
    btn.addEventListener('click', () => {
      input.value = s;
      showResult(s);
      input.focus();
    });
    li.appendChild(btn);
    sampleList.appendChild(li);
  });

  showIdle();
})();

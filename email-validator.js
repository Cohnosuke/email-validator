/**
 * Node.js テスト用 ESM ラッパー（判定ロジック本体は email-validator-core.js）
 */
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { validateEmail, isValidEmail, getEmailError } = require('./email-validator-core.js');

export { validateEmail, isValidEmail, getEmailError };

/** Cria/atualiza o arquivo .env com o hash da senha administrativa. A senha nunca é salva. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import readline from 'node:readline';
import { Writable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { hashPassword } from '../server/services/password.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envFile = path.join(root, '.env');
const MIN_LENGTH = 10;

function createPrompt() {
  let muted = false;
  const output = new Writable({
    write(chunk, _encoding, done) {
      if (!muted) process.stdout.write(chunk);
      done();
    },
  });
  const rl = readline.createInterface({ input: process.stdin, output, terminal: Boolean(process.stdin.isTTY) });
  const lines = rl[Symbol.asyncIterator]();
  return {
    async ask(question) {
      process.stdout.write(question);
      muted = true;
      const { value = '' } = await lines.next();
      muted = false;
      process.stdout.write('\n');
      return value;
    },
    close: () => rl.close(),
  };
}

function setVariable(content, key, value) {
  const line = `${key}=${value}`;
  const pattern = new RegExp(`^${key}=.*$`, 'm');
  return pattern.test(content) ? content.replace(pattern, line) : `${content.trimEnd()}\n${line}\n`;
}

const prompt = createPrompt();
const password = await prompt.ask(`Nova senha do painel (mínimo ${MIN_LENGTH} caracteres, não aparece na tela): `);
const confirmation = await prompt.ask('Repita a senha: ');
prompt.close();

if (password.length < MIN_LENGTH || password.length > 200) {
  console.error(`A senha deve ter entre ${MIN_LENGTH} e 200 caracteres.`);
  process.exit(1);
}
if (password !== confirmation) {
  console.error('As senhas não conferem. Nada foi alterado.');
  process.exit(1);
}

let content = '';
if (fs.existsSync(envFile)) content = fs.readFileSync(envFile, 'utf8');
else content = fs.readFileSync(path.join(root, '.env.example'), 'utf8');

const hash = await hashPassword(password);
content = setVariable(content, 'ADMIN_PASSWORD_HASH', hash);
if (!/^SESSION_SECRET=.{32,}$/m.test(content)) {
  content = setVariable(content, 'SESSION_SECRET', crypto.randomBytes(48).toString('hex'));
}
fs.writeFileSync(envFile, content, { mode: 0o600 });

console.log('Senha configurada no arquivo .env. Reinicie o servidor para aplicar.');
console.log('Para a hospedagem, copie estes valores para as variáveis de ambiente do serviço:');
console.log(`ADMIN_PASSWORD_HASH=${hash}`);
console.log('SESSION_SECRET=(gere um novo valor ou copie o do arquivo .env)');

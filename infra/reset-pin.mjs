// Cambia el PIN de un jugador que lo olvidó. Ejecutar en la PC del servidor: node infra/reset-pin.mjs
import { randomBytes, scryptSync } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const db = new DatabaseSync(fileURLToPath(new URL('../backend/auth-service/data/auth.db', import.meta.url)));
const rl = createInterface({ input: process.stdin, output: process.stdout });

const users = db.prepare('SELECT username FROM users ORDER BY username').all();
console.log(`Usuarios: ${users.map((u) => u.username).join(', ')}`);

const username = (await rl.question('Usuario: ')).trim();
const pin = (await rl.question('PIN nuevo (4 números): ')).trim();
rl.close();

if (!/^\d{4}$/.test(pin)) {
  console.log('El PIN debe ser de 4 números. No se cambió nada.');
  process.exit(1);
}
const salt = randomBytes(16).toString('hex');
const hash = scryptSync(pin, salt, 32).toString('hex');
const { changes } = db.prepare('UPDATE users SET pin_hash = ?, salt = ? WHERE username = ?').run(hash, salt, username);
console.log(changes ? 'Listo. Ya puedes entrar con el PIN nuevo.' : 'No existe ese usuario. No se cambió nada.');

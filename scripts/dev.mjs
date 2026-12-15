import { spawn } from 'node:child_process';

const rawArgs = process.argv.slice(2).filter(arg => arg !== '--strictPort');
const args = ['dev'];
for (let i = 0; i < rawArgs.length; i++) {
  args.push(rawArgs[i] === '--host' ? '--hostname' : rawArgs[i]);
}
const hasFlag = (...names) =>
  args.some(arg => names.some(name => arg === name || arg.startsWith(name + '=')));
if (!hasFlag('--hostname', '-H')) args.push('--hostname', '127.0.0.1');
if (!hasFlag('--port', '-p')) args.push('--port', '4173');

const child = spawn(
  process.execPath,
  ['node_modules/next/dist/bin/next', ...args],
  { stdio: 'inherit' },
);
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => child.kill(signal));
}
child.on('exit', code => process.exit(code ?? 0));

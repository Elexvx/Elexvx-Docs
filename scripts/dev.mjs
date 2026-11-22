import { spawn } from 'node:child_process';
// Sites supplies Vite-compatible flags. Rspress accepts host and port,
// while strict-port behavior is configured through Rsbuild in the config.
const args = process.argv.slice(2).filter(arg => arg !== '--strictPort');
const hasFlag = (...names) => args.some(arg => names.some(name => arg === name || arg.startsWith(name + '=')));
if (!hasFlag('--host')) args.push('--host', '127.0.0.1');
if (!hasFlag('--port', '-p')) args.push('--port', '4173');
const child = spawn(process.execPath, ['node_modules/@rspress/core/bin/rspress.js', ...args], { stdio: 'inherit' });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
child.on('exit', code => process.exit(code || 0));

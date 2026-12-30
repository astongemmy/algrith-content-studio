
import { spawn } from 'node:child_process';
import vm from 'node:vm';

export const executeJavaScript = (code: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['--permission', '--max-old-space-size=64', '-'], {
      env: { NODE_ENV: 'production', NO_COLOR: '1' },
      killSignal: 'SIGKILL',
      timeout: 4000
    });

    let out = '';
    let err = '';
    
    child.stdout.on('data', (d) => {
      out += d;
      if (out.length > 65536) child.kill('SIGKILL');
    });
    
    child.stderr.on('data', (d) => { err += d; });
    child.on('error', reject);
    
    child.on('close', (status) =>
      status === 0
        ? resolve(out.trimEnd())
        : reject(new Error(err.slice(-1500) || 'Execution failed or timed out.')),
    );

    child.stdin.on('error', () => {});
    child.stdin.end(code);
  });
};

export const validateJavaScriptSyntax = (code: string): void => {
  new vm.Script(code, {
    filename: 'challenge.js',
  });
}
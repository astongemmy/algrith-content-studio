
import { spawn } from 'node:child_process';
import vm from 'node:vm';

const EXECUTION_TIMEOUT = 3_000;
const MAX_OUTPUT_SIZE = 64 * 1024;

declare global {
  var __logs: string[];
}

const runner = String.raw`
const vm = require('node:vm');

let input = '';

process.stdin.setEncoding('utf8');

process.stdin.on('data', (chunk) => {
  input += chunk;
});

process.stdin.on('end', () => {
  try {
    const { code, timeout } = JSON.parse(input);
    const sandbox = {};

    const bootstrap = [
      'globalThis.__logs = [];',
      'const format = (value) => {',
      '  if (typeof value === "string") return value;',
      '  if (typeof value === "undefined") return "undefined";',
      '  if (typeof value === "bigint") return value + "n";',
      '  try { return JSON.stringify(value) ?? String(value); }',
      '  catch { return String(value); }',
      '};',
      'globalThis.console = {',
      '  log: (...args) => __logs.push(args.map(format).join(" ")),',
      '  info: (...args) => __logs.push(args.map(format).join(" ")),',
      '  warn: (...args) => __logs.push(args.map(format).join(" ")),',
      '  error: (...args) => __logs.push(args.map(format).join(" "))',
      '};'
    ].join('\n');

    const options = {
      timeout,
      codeGeneration: {
        strings: false,
        wasm: false
      }
    };

    vm.runInNewContext(bootstrap, sandbox, options);
    vm.runInNewContext(code, sandbox, options);

    process.stdout.write(JSON.stringify({
      success: true,
      output: Array.from(sandbox.__logs)
    }));
  } catch (error) {
    process.stdout.write(JSON.stringify({
      success: false,
      error: error.message
    }));

    process.exitCode = 1;
  }
});
`;

interface ExecutionResult {
  success: boolean;
  output: string[];
  error?: string;
}

export async function executeJavaScript(
  code: string,
): Promise<string> {
  // Node's permission model provides additional isolation.
  if (!process.allowedNodeEnvironmentFlags.has('--permission')) {
    throw new Error(
      'JavaScript validation requires Node.js with the permission model enabled. Use Node.js 22.13 or later.',
    );
  }

  return new Promise((resolve, reject) => {
    const child = spawn(
      process.execPath,
      ['--permission', '-e', runner],
      {
        stdio: ['pipe', 'pipe', 'pipe'],
      },
    );

    let stdout = '';
    let stderr = '';
    let settled = false;

    const finish = (callback: () => void) => {
      if (settled) return;

      settled = true;
      clearTimeout(timer);
      callback();
    };

    const timer = setTimeout(() => {
      child.kill('SIGKILL');

      finish(() => {
        reject(new Error('JavaScript execution timed out.'));
      });
    }, EXECUTION_TIMEOUT + 1_000);

    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');

    child.stdout.on('data', (chunk: string) => {
      stdout += chunk;

      if (stdout.length > MAX_OUTPUT_SIZE) {
        child.kill('SIGKILL');

        finish(() => {
          reject(new Error('JavaScript output exceeded the limit.'));
        });
      }
    });

    child.stderr.on('data', (chunk: string) => {
      stderr += chunk;
    });

    child.on('error', (error) => {
      finish(() => reject(error));
    });

    child.on('close', (exitCode) => {
      finish(() => {
        let result: ExecutionResult;

        try {
          result = JSON.parse(stdout);
        } catch {
          reject(
            new Error(
              `Could not parse execution result: ${stderr || stdout}`,
            ),
          );
          return;
        }

        if (!result.success || exitCode !== 0) {
          reject(
            new Error(result.error || stderr || 'Execution failed.'),
          );
          return;
        }

        resolve(result.output.join('\n'));
      });
    });

    child.stdin.end(
      JSON.stringify({
        code,
        timeout: EXECUTION_TIMEOUT,
      }),
    );
  });
}

export function validateJavaScriptSyntax(code: string): void {
  new vm.Script(code, {
    filename: 'challenge.js',
  });
}
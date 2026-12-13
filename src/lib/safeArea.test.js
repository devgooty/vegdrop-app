import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

/**
 * Every pad for the status bar and the home indicator must go through
 * var(--vd-safe-top) / var(--vd-safe-bottom), defined once in index.css.
 *
 * env(safe-area-inset-*) written straight into a component is right in a
 * browser and wrong in the Android app on WebView < 140, where env() reads 0
 * and the app supplies the real size through --safe-area-inset-* instead
 * (MainActivity.watchSystemBars). A component that bypasses the variable puts
 * its header under the clock on exactly those phones, and nothing else fails.
 */
const SRC = join(__dirname, '..');

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return walk(path);
    return /\.(jsx?|mjs|css)$/.test(name) && !name.endsWith('.test.js') ? [path] : [];
  });
}

describe('safe-area insets', () => {
  it('are read through --vd-safe-top / --vd-safe-bottom, never env() directly', () => {
    const offenders = [];
    for (const file of walk(SRC)) {
      const lines = readFileSync(file, 'utf8').split('\n');
      lines.forEach((line, i) => {
        if (!line.includes('env(safe-area-inset')) return;
        // The one definition: `--vd-safe-*: max(env(...), var(--safe-area-inset-*))`.
        if (/^\s*--vd-safe-(top|bottom):\s*max\(env\(/.test(line)) return;
        // Prose in comments may name env(); only code counts.
        if (/^\s*(\*|\/\/|\/\*)/.test(line)) return;
        offenders.push(`${relative(SRC, file)}:${i + 1}`);
      });
    }
    expect(offenders).toEqual([]);
  });

  it('defines both variables from env() and the app-supplied property', () => {
    const css = readFileSync(join(SRC, 'index.css'), 'utf8');
    expect(css).toMatch(/--vd-safe-top:\s*max\(env\(safe-area-inset-top, 0px\), var\(--safe-area-inset-top, 0px\)\)/);
    expect(css).toMatch(/--vd-safe-bottom:\s*max\(env\(safe-area-inset-bottom, 0px\), var\(--safe-area-inset-bottom, 0px\)\)/);
  });
});

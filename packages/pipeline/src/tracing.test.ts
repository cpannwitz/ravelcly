import { expect, test } from 'vitest';
import { mask } from './tracing.ts';

test('mask keeps no Source content, only length and hash', () => {
  const data = JSON.stringify({ body: '<p>Secret Band live, 12 Dec</p>' });
  const masked = mask({ data });
  expect(masked).not.toContain('Secret Band');
  expect(masked).toMatch(new RegExp(`^\\[masked length=${data.length} sha256=[0-9a-f]{64}\\]$`));
});

test('mask never throws', () => {
  const cyclic: Record<string, unknown> = {};
  cyclic.self = cyclic;
  expect(mask({ data: cyclic })).toBe('[masked]');
});

import { expect, test } from 'vitest';
import { maskAttributes } from './tracing.ts';

test('masks content attributes, keeps model, usage and names', () => {
  const messages = JSON.stringify([{ role: 'user', parts: [{ type: 'text', content: 'Secret Band live, 12 Dec' }] }]);
  const attrs: Record<string, unknown> = {
    'gen_ai.input.messages': messages,
    'gen_ai.output.messages': ['Secret Band'],
    'some.future.attribute': 'Secret Band',
    'gen_ai.request.model': 'openai/gpt-oss-20b',
    'gen_ai.usage.input_tokens': 12,
    'langfuse.internal.is_app_root': true,
  };
  maskAttributes(attrs);
  expect(JSON.stringify(attrs)).not.toContain('Secret Band');
  expect(JSON.parse(attrs['gen_ai.input.messages'] as string)).toEqual({
    masked: true,
    length: messages.length,
    sha256: expect.stringMatching(/^[0-9a-f]{64}$/),
  });
  expect(attrs['gen_ai.request.model']).toBe('openai/gpt-oss-20b');
  expect(attrs['gen_ai.usage.input_tokens']).toBe(12);
  expect(attrs['langfuse.internal.is_app_root']).toBe(true);
});

test('never throws on values it cannot serialise', () => {
  const cyclic: Record<string, unknown> = {};
  cyclic.self = cyclic;
  const attrs: Record<string, unknown> = { x: cyclic };
  maskAttributes(attrs);
  expect(attrs.x).toBe('{"masked":true}');
});

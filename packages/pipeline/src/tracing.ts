import { createHash } from 'node:crypto';
import { registerTelemetry } from 'ai';
import { LangfuseSpanProcessor } from '@langfuse/otel';
import { LangfuseVercelAiSdkIntegration } from '@langfuse/vercel-ai-sdk';
import { NodeSDK, type tracing } from '@opentelemetry/sdk-node';

const EU_BASE_URL = 'https://cloud.langfuse.com';

/** Text attributes that never hold Source content; every other string or array attribute gets masked. */
const PLAIN_KEYS =
  /^(gen_ai\.(request\.model|response\.(model|id|finish_reasons)|provider\.name|operation\.name|agent\.name)|langfuse\.(trace\.(name|tags)|observation\.type|environment|release))$/;

/**
 * Langfuse may only see Source content masked (docs/legal/langfuse-cloud.md). Fail closed: any string
 * or array attribute not in PLAIN_KEYS becomes its length and sha256. Numbers and booleans (tokens,
 * durations, flags) can't carry content and pass through. Langfuse's own `mask` option doesn't cover
 * the gen_ai.* attributes AI SDK 7 writes inputs and outputs to, so this runs on every span instead.
 * shortcut: masks our own prompt text and extracted Listings too; narrow it if traces get too opaque to debug.
 */
export function maskAttributes(attributes: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(attributes)) {
    if (typeof value === 'number' || typeof value === 'boolean' || PLAIN_KEYS.test(key)) continue;
    try {
      const text = typeof value === 'string' ? value : JSON.stringify(value);
      // JSON, because Langfuse parses message attributes as JSON
      attributes[key] = JSON.stringify({ masked: true, length: text.length, sha256: createHash('sha256').update(text).digest('hex') });
    } catch {
      attributes[key] = '{"masked":true}';
    }
  }
}

// Runs before the Langfuse processor, so the exporter only ever sees masked spans.
const masking: tracing.SpanProcessor = {
  onStart: () => {},
  onEnd: (span) => maskAttributes(span.attributes as Record<string, unknown>),
  forceFlush: async () => {},
  shutdown: async () => {},
};

/** Starts tracing of every AI SDK call to Langfuse Cloud (EU). Returns the shutdown that flushes it, or null when no keys are set. */
export function startTracing(): (() => Promise<void>) | null {
  if (!process.env.LANGFUSE_PUBLIC_KEY) return null;
  if (process.env.LANGFUSE_BASE_URL !== EU_BASE_URL) {
    throw new Error(`LANGFUSE_BASE_URL must be ${EU_BASE_URL} (EU region only, docs/legal/langfuse-cloud.md)`);
  }
  const sdk = new NodeSDK({
    serviceName: 'stagepoi-pipeline',
    resourceDetectors: [], // keep host name, OS user and file paths out of Langfuse
    spanProcessors: [masking, new LangfuseSpanProcessor()],
  });
  sdk.start();
  registerTelemetry(new LangfuseVercelAiSdkIntegration());
  return () => sdk.shutdown();
}

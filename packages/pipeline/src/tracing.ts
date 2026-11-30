import { createHash } from 'node:crypto';
import { registerTelemetry } from 'ai';
import { LangfuseSpanProcessor } from '@langfuse/otel';
import { LangfuseVercelAiSdkIntegration } from '@langfuse/vercel-ai-sdk';
import { NodeSDK } from '@opentelemetry/sdk-node';

const EU_BASE_URL = 'https://cloud.langfuse.com';

/**
 * Langfuse may only see Source content masked (docs/legal/langfuse-cloud.md): every observation's
 * input, output and metadata becomes its length and sha256. Model, tokens, cost, latency and errors
 * are span attributes and stay intact.
 * shortcut: masks everything, including our own prompt text and extracted Listings; narrow it if traces get too opaque to debug.
 */
export function mask({ data }: { data: unknown }): string {
  try {
    const text = typeof data === 'string' ? data : JSON.stringify(data);
    return `[masked length=${text.length} sha256=${createHash('sha256').update(text).digest('hex')}]`;
  } catch {
    return '[masked]'; // never throw: fail closed, whatever the SDK does on a throwing mask
  }
}

/** Starts tracing of every AI SDK call to Langfuse Cloud (EU). Returns the shutdown that flushes it, or null when no keys are set. */
export function startTracing(): (() => Promise<void>) | null {
  if (!process.env.LANGFUSE_PUBLIC_KEY) return null;
  if (process.env.LANGFUSE_BASE_URL !== EU_BASE_URL) {
    throw new Error(`LANGFUSE_BASE_URL must be ${EU_BASE_URL} (EU region only, docs/legal/langfuse-cloud.md)`);
  }
  const sdk = new NodeSDK({ spanProcessors: [new LangfuseSpanProcessor({ mask })] });
  sdk.start();
  registerTelemetry(new LangfuseVercelAiSdkIntegration());
  return () => sdk.shutdown();
}

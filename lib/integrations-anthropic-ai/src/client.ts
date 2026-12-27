import Anthropic from "@anthropic-ai/sdk";

function readApiKey(): string | undefined {
  return (
    process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY?.trim() ||
    process.env.ANTHROPIC_API_KEY?.trim() ||
    undefined
  );
}

function readBaseUrl(): string | undefined {
  return process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL?.trim() || undefined;
}

export function isAnthropicConfigured(): boolean {
  return Boolean(readApiKey());
}

function createClient(): Anthropic | null {
  const apiKey = readApiKey();
  if (!apiKey) return null;
  const baseURL = readBaseUrl();
  return new Anthropic(baseURL ? { apiKey, baseURL } : { apiKey });
}

export const anthropic: Anthropic | null = createClient();

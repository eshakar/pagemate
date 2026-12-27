import { fetchWithRetry } from '../common/fetch-with-retry';
import { LlmBlockedError } from './llm-provider';

const URL = 'https://generativelanguage.googleapis.com/v1beta/interactions';
const API_REVISION = '2026-05-20';
const TIMEOUT_MS = 25_000;

/** https://ai.google.dev/gemini-api/docs/api-errors#generation-blocked-codes */
const BLOCKED_CODES = new Set([
  'safety',
  'jailbreak',
  'recitation',
  'language',
  'prohibited_content',
  'spii',
  'blocklist',
  'content_blocked',
]);

type Part = { type: string; text?: string; data?: string };
type Interaction = { status: string; steps?: { type: string; content?: Part[] }[] };

/** Calls Gemini's Interactions API and returns what the model wrote or said. */
export async function callGemini(apiKey: string, body: object): Promise<Part[]> {
  const response = await fetchWithRetry(
    URL,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Api-Revision': API_REVISION,
        'x-goog-api-key': apiKey,
      },
      // Do not keep the reader's notes and questions as a stored conversation.
      body: JSON.stringify({ ...body, store: false }),
    },
    TIMEOUT_MS,
  );
  if (!response.ok) throw await toError(response);

  const { status, steps = [] } = (await response.json()) as Interaction;
  // "incomplete" means the answer was cut off.
  if (status !== 'completed') throw new Error(`no usable answer, status "${status}"`);
  return steps.filter((step) => step.type === 'model_output').flatMap((step) => step.content ?? []);
}

type ErrorBody = { error?: { code?: string | number; message?: string } };

async function toError(response: Response): Promise<Error> {
  const body = (await response.json().catch(() => null)) as ErrorBody | ErrorBody[] | null;
  // Undocumented: an invalid key is answered with a list and a numeric code.
  const { code = 'unknown', message = '' } = (Array.isArray(body) ? body[0] : body)?.error ?? {};
  if (BLOCKED_CODES.has(String(code))) return new LlmBlockedError(String(code));
  return new Error(`${response.status} ${code} ${message}`);
}

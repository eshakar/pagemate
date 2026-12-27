export type LlmRequest = {
  /** Trusted rules. Never put anything a user typed in here. */
  instructions: string;
  /** The material to work on. It may contain text from users. */
  input: string;
};

/** The model refused, for example because of its safety filter. Asking again will not help. */
export class LlmBlockedError extends Error {}

/** A language model. To add another vendor, extend this and choose it in llm.module.ts. */
export abstract class LlmProvider {
  /**
   * Returns plain text.
   * @throws LlmBlockedError when the model refuses
   * @throws ServiceUnavailableException when the model cannot be reached or is not set up
   */
  abstract generate(request: LlmRequest): Promise<string>;
}

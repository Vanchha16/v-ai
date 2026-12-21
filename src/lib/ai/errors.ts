import type { TextKey } from "../i18n";

/** Every way an AI request can fail. The screen shows the message for the code. */
export const AI_ERRORS = {
  no_key: { status: 503, text: "aiNoKey" },
  no_access_setup: { status: 503, text: "aiNoAccessSetup" },
  bad_code: { status: 401, text: "aiBadCode" },
  bad_input: { status: 400, text: "aiBadInput" },
  limit: { status: 429, text: "aiLimit" },
  timeout: { status: 504, text: "aiTimeout" },
  bad_output: { status: 502, text: "aiBadOutput" },
  invented: { status: 422, text: "aiInvented" },
  key_rejected: { status: 503, text: "aiKeyRejected" },
  busy: { status: 503, text: "aiBusy" },
  failed: { status: 502, text: "aiFailed" },
} as const satisfies Record<string, { status: number; text: TextKey }>;

export type AiErrorCode = keyof typeof AI_ERRORS;

/** The header the app sends the access code in. */
export const ACCESS_HEADER = "x-access-code";

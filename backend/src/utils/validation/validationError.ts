import type { Response } from 'express';
import * as zod from 'zod';

// Every failed Zod validation answers in the API's error format ({ code, error }, see DEV_DOC):
// `error` is the first problem, ready to display; `fieldErrors` keeps every message per field,
// for a form that wants to show them under each input.
export function sendValidationError(res: Response, error: zod.ZodError) {
  return res.status(400).json({
    code: 'VALIDATION_ERROR',
    error: error.issues[0]?.message ?? 'Invalid request',
    fieldErrors: zod.flattenError(error).fieldErrors,
  });
}

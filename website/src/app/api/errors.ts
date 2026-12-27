import { HttpErrorResponse } from '@angular/common/http';

/** The error of a call the service refused: {"error": {"tag": "web.NotFound", "message": "..."}}. */
interface ServiceError {
  tag: string;
  message: string;
}

function serviceErrorOf(err: unknown): Partial<ServiceError> | undefined {
  if (!(err instanceof HttpErrorResponse)) return undefined;
  return (err.error as { error?: Partial<ServiceError> } | null)?.error;
}

/** Whether a call failed because the user isn't signed in. */
export const isSignedOut = (err: unknown) => serviceErrorOf(err)?.tag === 'web.Unauthorized';

/** What to tell the user of a failed call: the service's own words, unless the failure is its own. */
export function failureText(err: unknown): string {
  if (err instanceof HttpErrorResponse && err.status !== 500) {
    const message = serviceErrorOf(err)?.message;
    if (message) return message;
  }
  return 'Vi kan ikke få forbindelse lige nu. Prøv igen om lidt.';
}

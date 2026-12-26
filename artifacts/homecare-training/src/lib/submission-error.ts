/** Replace raw 401 API details with a clear recovery step on learner submissions. */
export function submissionErrorMessage(error: unknown, fallback: string): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    (error as { status?: unknown }).status === 401
  ) {
    return "Your sign-in has expired. Reload the page and sign in again, then retry your submission.";
  }
  return error instanceof Error ? error.message : fallback;
}

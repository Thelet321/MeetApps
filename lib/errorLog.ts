import { prisma } from "@/lib/db";

/**
 * Writes an unexpected error to the database (in addition to console.error,
 * which is the only other place it'd otherwise go — and Vercel's own
 * function logs for this project aren't accessible outside of Vercel's own
 * dashboard). Never lets a logging failure break the response that's about
 * to be returned to the customer.
 *
 * Always includes Vercel's own deployment identifiers (which environment,
 * which git commit, which URL/instance) alongside whatever context the call
 * site passes — a request failing on a STALE deployment that never picked
 * up an env-var fix looks identical to a real bug from the error message
 * alone, so this is what actually distinguishes the two.
 */
export async function logError(route: string, error: unknown, context?: Record<string, unknown>): Promise<void> {
  console.error(`[${route}]`, error);
  const fullContext = {
    ...context,
    deployment: {
      vercelEnv: process.env.VERCEL_ENV ?? null,
      vercelUrl: process.env.VERCEL_URL ?? null,
      gitCommitSha: process.env.VERCEL_GIT_COMMIT_SHA ?? null,
      gitCommitMessage: process.env.VERCEL_GIT_COMMIT_MESSAGE ?? null,
      nodeEnv: process.env.NODE_ENV ?? null,
      // The exact raw value, outside the error message string, in case
      // that gets truncated or reformatted anywhere along the way.
      rawPaymentProviderEnv: process.env.PAYMENT_PROVIDER ?? null,
    },
  };
  try {
    await prisma.errorLog.create({
      data: {
        route,
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? (error.stack ?? null) : null,
        context: JSON.stringify(fullContext),
      },
    });
  } catch (logError) {
    console.error(`[${route}] failed to persist error log:`, logError);
  }
}

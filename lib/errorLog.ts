import { prisma } from "@/lib/db";

/**
 * Writes an unexpected error to the database (in addition to console.error,
 * which is the only other place it'd otherwise go — and Vercel's own
 * function logs for this project aren't accessible outside of Vercel's own
 * dashboard). Never lets a logging failure break the response that's about
 * to be returned to the customer.
 */
export async function logError(route: string, error: unknown, context?: Record<string, unknown>): Promise<void> {
  console.error(`[${route}]`, error);
  try {
    await prisma.errorLog.create({
      data: {
        route,
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? (error.stack ?? null) : null,
        context: context ? JSON.stringify(context) : null,
      },
    });
  } catch (logError) {
    console.error(`[${route}] failed to persist error log:`, logError);
  }
}

import type { Instrumentation } from "next";

/**
 * Records every unexpected server error (render, route handler or server
 * action) in the ErrorLog table, so it shows up under /admin/errors with its
 * real message. In production Next replaces the message the browser sees with
 * a generic one, which made failures in the admin forms impossible to
 * diagnose from the screen alone.
 */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const digest =
    typeof err === "object" && err !== null && "digest" in err ? String((err as { digest: unknown }).digest) : undefined;
  // redirect()/notFound() surface as errors with these digests but are normal control flow.
  if (digest?.startsWith("NEXT_")) return;

  const { logError } = await import("@/lib/errorLog");
  await logError(`${request.method} ${request.path}`, err, {
    digest,
    routeType: context.routeType,
    routePath: context.routePath,
    renderSource: context.renderSource,
  });
};

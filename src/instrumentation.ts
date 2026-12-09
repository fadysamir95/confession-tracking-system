/**
 * Runs once when the server starts. The Bible text is read and prepared for
 * searching in the background, after the server is already answering, so the
 * first reader of the Bible page is not the one who waits for it.
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { warmBible } = await import("@/server/bible");
  setTimeout(() => {
    try {
      warmBible();
    } catch (error) {
      // The page copes with a missing or unreadable text on its own; this only warms it.
      console.error("[bible] warm-up skipped:", error instanceof Error ? error.message : error);
    }
  }, 0);
}

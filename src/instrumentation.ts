export async function register() {
  if (
    process.env.NEXT_RUNTIME === "nodejs" &&
    process.env.NEXT_PHASE !== "phase-production-build"
  ) {
    try {
      const { isPassEnabled, migrateApprovedUsersToPass } = await import("@/lib/pass");
      if (isPassEnabled()) {
        void migrateApprovedUsersToPass().catch((err) => {
          console.warn(
            "[pass-migrate] startup migration failed:",
            err instanceof Error ? err.message : err
          );
        });
      }
    } catch (err) {
      console.error(
        "[pass] configuration error:",
        err instanceof Error ? err.message : err
      );
    }
  }
}

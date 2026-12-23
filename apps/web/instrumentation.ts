export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NODE_ENV === "production") {
    const { enforceProductionSettings } = await import("@/lib/production-checks");
    await enforceProductionSettings();
  }
}

const EMULATOR_HOST_API = "http://10.0.2.2:3000";

/** Base URL of the platform API; the Android emulator reaches the host machine at 10.0.2.2. */
export function getApiBaseUrl(env: { EXPO_PUBLIC_API_URL?: string }, isDev: boolean): string {
  if (env.EXPO_PUBLIC_API_URL) return env.EXPO_PUBLIC_API_URL;
  if (isDev) return EMULATOR_HOST_API;
  throw new Error("EXPO_PUBLIC_API_URL is required in release builds");
}

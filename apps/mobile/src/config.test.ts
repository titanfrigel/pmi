import { getApiBaseUrl } from "./config";

describe("getApiBaseUrl", () => {
  it("defaults to the host machine from the Android emulator in development", () => {
    expect(getApiBaseUrl({}, true)).toBe("http://10.0.2.2:3000");
  });

  it("uses EXPO_PUBLIC_API_URL when set", () => {
    expect(getApiBaseUrl({ EXPO_PUBLIC_API_URL: "https://x" }, false)).toBe("https://x");
  });

  it("requires EXPO_PUBLIC_API_URL in release builds", () => {
    expect(() => getApiBaseUrl({}, false)).toThrow(
      "EXPO_PUBLIC_API_URL is required in release builds",
    );
  });
});

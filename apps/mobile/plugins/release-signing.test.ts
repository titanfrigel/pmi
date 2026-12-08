import { addReleaseSigning } from "./release-signing";

const template = `    signingConfigs {
        debug {
            storeFile file('debug.keystore')
        }
    }
    buildTypes {
        release {
            // Caution! In production, you need to generate your own keystore file.
            signingConfig signingConfigs.debug
            minifyEnabled false
        }
    }`;

describe("addReleaseSigning", () => {
  it("adds a release signing config read from environment variables", () => {
    const result = addReleaseSigning(template);
    expect(result).toContain(
      "release {\n            storeFile System.getenv('PMI_UPLOAD_STORE_FILE') ? file(System.getenv('PMI_UPLOAD_STORE_FILE')) : null",
    );
    expect(result).toContain("System.getenv('PMI_UPLOAD_KEY_PASSWORD')");
  });

  it("signs release builds with it when the keystore is provided, else with the debug key", () => {
    const result = addReleaseSigning(template);
    expect(result).toContain(
      "signingConfig System.getenv('PMI_UPLOAD_STORE_FILE') ? signingConfigs.release : signingConfigs.debug",
    );
    expect(result).not.toMatch(
      /release \{\n\s+\/\/ Caution[\s\S]*signingConfig signingConfigs\.debug\n/,
    );
  });

  it("is idempotent", () => {
    const once = addReleaseSigning(template);
    expect(addReleaseSigning(once)).toBe(once);
  });

  it("fails loudly when the template changes", () => {
    expect(() => addReleaseSigning("android {}")).toThrow("release-signing");
  });
});

import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const ATTEMPT_KEY = "magic_link_attempt";
const LEGACY_VERIFIER_KEY = "pkce_verifier";
const LEGACY_EMAIL_KEY = "magic_link_email";

type MagicLinkAttempt = { verifier: string; email: string | null; signOutOthers: boolean };

async function read(key: string) {
  return Platform.OS === "web" ? window.localStorage.getItem(key) : SecureStore.getItemAsync(key);
}

export const magicLinkStorage = {
  async set(verifier: string, email: string, signOutOthers: boolean) {
    const value = JSON.stringify({ verifier, email, signOutOthers });
    if (Platform.OS === "web") window.localStorage.setItem(ATTEMPT_KEY, value);
    else await SecureStore.setItemAsync(ATTEMPT_KEY, value);
  },
  async get(): Promise<MagicLinkAttempt | null> {
    const value = await read(ATTEMPT_KEY);
    if (value) {
      try {
        const attempt = JSON.parse(value);
        if (typeof attempt?.verifier !== "string" || typeof attempt.email !== "string") return null;

        return { verifier: attempt.verifier, email: attempt.email, signOutOthers: attempt.signOutOthers === true };
      } catch {
        return null;
      }
    }

    // Links requested before the checkbox was introduced are always ordinary sign-ins.
    const [verifier, email] = await Promise.all([read(LEGACY_VERIFIER_KEY), read(LEGACY_EMAIL_KEY)]);

    return verifier ? { verifier, email, signOutOthers: false } : null;
  },
  async remove() {
    await Promise.all([ATTEMPT_KEY, LEGACY_VERIFIER_KEY, LEGACY_EMAIL_KEY].map(async (key) => {
      if (Platform.OS === "web") window.localStorage.removeItem(key);
      else await SecureStore.deleteItemAsync(key);
    }));
  },
};

import type { ErrorMessages } from "./types";

export const profileDeckErrorMessages: ErrorMessages = {
  fallback: "Couldn’t load profiles. Check your connection and try again.",
  statuses: {
    429: "Profiles are being refreshed too quickly. Please wait a moment and try again.",
  },
};

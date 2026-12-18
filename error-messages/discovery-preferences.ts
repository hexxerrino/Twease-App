import type { ErrorMessages } from "./types";

export const discoveryPreferencesErrorMessages: ErrorMessages = {
  fallback: "Couldn’t update your discovery preferences. Please try again.",
  statuses: {
    400: "Choose valid discovery preferences and try again.",
    404: "Your discovery preferences could not be found.",
  },
};

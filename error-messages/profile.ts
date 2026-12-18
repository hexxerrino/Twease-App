import type { ErrorMessages } from "./types";

export const profileEditErrorMessages: ErrorMessages = {
  fallback: "Couldn’t save your profile. Please try again.",
  statuses: {
    400: "Some profile information is invalid. Please review it and try again.",
    404: "Your profile could not be found.",
  },
};

export const profileSetupErrorMessages: ErrorMessages = {
  fallback: "Couldn’t update your profile. Please try again.",
  statuses: {
    400: "Some profile information is invalid. Please review it and try again.",
  },
};

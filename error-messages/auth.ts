import type { ErrorMessages } from "./types";

export const authRestoreErrorMessages: ErrorMessages = {
  fallback: "Couldn’t reach the server. Check your connection and try again.",
};

export const magicLinkSendErrorMessages: ErrorMessages = {
  fallback: "Couldn’t send the sign-in link. Please try again.",
  statuses: {
    400: "Enter a valid email address and try again.",
    429: "Too many sign-in links were requested. Please wait and try again.",
  },
};

export const magicLinkConfirmErrorMessages: ErrorMessages = {
  fallback: "Couldn’t confirm the sign-in link. Please try again.",
  statuses: {
    400: "This sign-in link is invalid.",
    401: "This sign-in link is invalid or has expired.",
  },
};

export const otpSendErrorMessages: ErrorMessages = {
  fallback: "Couldn’t send the sign-in code. Please try again.",
  statuses: {
    400: "Enter a valid email address and try again.",
    429: "Too many codes were requested. Please wait before requesting another.",
  },
};

export const otpConfirmErrorMessages: ErrorMessages = {
  fallback: "Couldn’t finish signing in. Please request a new code and try again.",
  statuses: {
    400: "Enter a valid email address and the six-digit code.",
    401: "This code is invalid or expired. Check your email or request a new code.",
  },
};

export const signOutErrorMessages: ErrorMessages = {
  fallback: "Couldn’t sign out. Please try again.",
};

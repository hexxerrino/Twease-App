import { ApiError } from "@/helpers/api";

import {
  authRestoreErrorMessages,
  magicLinkConfirmErrorMessages,
  magicLinkSendErrorMessages,
  otpConfirmErrorMessages,
  otpSendErrorMessages,
  signOutErrorMessages,
} from "./auth";
import { defaultErrorMessages } from "./default";
import { discoveryPreferencesErrorMessages } from "./discovery-preferences";
import {
  profileEditErrorMessages,
  profileSetupErrorMessages,
} from "./profile";
import { profileDeckErrorMessages } from "./profile-deck";

const errorMessages = {
  authRestore: authRestoreErrorMessages,
  discoveryPreferences: discoveryPreferencesErrorMessages,
  magicLinkConfirm: magicLinkConfirmErrorMessages,
  magicLinkSend: magicLinkSendErrorMessages,
  otpConfirm: otpConfirmErrorMessages,
  otpSend: otpSendErrorMessages,
  profileEdit: profileEditErrorMessages,
  profileDeck: profileDeckErrorMessages,
  profileSetup: profileSetupErrorMessages,
  signOut: signOutErrorMessages,
} as const;

export type ErrorMessageComponent = keyof typeof errorMessages;

export function getErrorMessages(component: ErrorMessageComponent) {
  const componentMessages = errorMessages[component];
  const statuses = {
    ...defaultErrorMessages.statuses,
    ...componentMessages.statuses,
  };

  return (statusCode?: number): string =>
    (statusCode === undefined ? undefined : statuses[statusCode])
    ?? componentMessages.fallback
    ?? defaultErrorMessages.fallback;
}

export function getErrorStatusCode(error: unknown): number | undefined {
  return error instanceof ApiError ? error.status : undefined;
}

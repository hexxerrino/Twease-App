import { useQuery } from "@tanstack/react-query";

import {
  getErrorMessages,
  getErrorStatusCode,
} from "@/error-messages";
import {
  apiFetch,
  responseError,
  storeResponseTokens,
} from "@/helpers/api";
import { magicLinkStorage } from "@/helpers/magic-link-storage";
import { clearSessionNotice } from "@/helpers/query-cache";
import {
  MAGIC_LINK_CONFIRMATION,
  ME,
  queryClient,
} from "@/lib/query-client";

export type MagicLinkConfirmation = { authenticated: true };

class MissingMagicLinkVerifierError extends Error {}

const getConfirmationErrorMessage = getErrorMessages("magicLinkConfirm");

async function confirmMagicLink(hash: string): Promise<MagicLinkConfirmation> {
  const attempt = await magicLinkStorage.get();
  if (!attempt) throw new MissingMagicLinkVerifierError();

  const response = await apiFetch(
    `/api/auth/magic-link-confirm/${encodeURIComponent(hash)}`,
    {
      method: "POST",
      body: JSON.stringify({ code_verifier: attempt.verifier, sign_out_others: attempt.signOutOthers }),
    },
  );
  if (!response.ok) throw responseError(response);
  await storeResponseTokens(response);
  clearSessionNotice();
  await magicLinkStorage.remove().catch(() => {});
  await queryClient.invalidateQueries({ queryKey: ME });

  return { authenticated: true };
}

export function useMagicLinkConfirmation(
  hash: string | undefined,
  enabled: boolean,
) {
  const query = useQuery({
    queryKey: MAGIC_LINK_CONFIRMATION,
    queryFn: () => confirmMagicLink(hash!),
    enabled: enabled && Boolean(hash),
    retry: false,
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnMount: false,
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
  });
  const errorMessage = query.error instanceof MissingMagicLinkVerifierError
    ? "This sign-in link must be opened on the device where it was requested."
    : query.error
      ? getConfirmationErrorMessage(getErrorStatusCode(query.error))
      : null;

  return { ...query, errorMessage };
}

export function useMagicLinkConfirmationResult() {
  return useQuery<MagicLinkConfirmation | null>({
    queryKey: MAGIC_LINK_CONFIRMATION,
    queryFn: () =>
      queryClient.getQueryData<MagicLinkConfirmation>(
        MAGIC_LINK_CONFIRMATION,
      ) ?? null,
    enabled: false,
    staleTime: Infinity,
    gcTime: Infinity,
  });
}

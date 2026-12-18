import { useCallback, useEffect, useState } from "react";
import {
  getErrorMessages,
  getErrorStatusCode,
} from "@/error-messages";
import { apiFetch, responseError } from "@/helpers/api";
import { magicLinkStorage } from "@/helpers/magic-link-storage";
import { generatePkcePair } from "@/helpers/pkce";
import {
  MAGIC_LINK_CONFIRMATION,
  queryClient,
} from "@/lib/query-client";

export type MagicLinkResponse = { status: "sent"; email: string };

const getSendErrorMessage = getErrorMessages("magicLinkSend");

export function useMagicLink() {
  const [isLoading, setIsLoading] = useState(false);
  const [response, setResponse] = useState<MagicLinkResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const clearError = useCallback(() => {
    setError(null);
  }, []);
  const clearResponse = useCallback(() => {
    setResponse(null);
  }, []);

  useEffect(() => {
    if (response?.status !== "sent") return;

    void queryClient.resetQueries({
      queryKey: MAGIC_LINK_CONFIRMATION,
      exact: true,
    });
  }, [response]);

  const send = useCallback(
    async (email: string, signOutOthers: boolean): Promise<void> => {
      clearError();
      setResponse(null);
      setIsLoading(true);

      try {
        const { verifier, challenge } = await generatePkcePair();
        await magicLinkStorage.set(verifier, email, signOutOthers);

        const result = await apiFetch("/api/auth/magic-link", {
          method: "POST",
          body: JSON.stringify({ email, code_challenge: challenge }),
        });
        if (!result.ok) throw responseError(result);
        setResponse({ status: "sent", email });
      } catch (cause) {
        await magicLinkStorage.remove().catch(() => {});
        setError(getSendErrorMessage(getErrorStatusCode(cause)));
      } finally {
        setIsLoading(false);
      }
    },
    [clearError],
  );

  return {
    send,
    isLoading,
    response,
    error,
    setError,
    clearError,
    clearResponse,
  };
}

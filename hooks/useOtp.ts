import { useMutation } from "@tanstack/react-query";
import { useRef } from "react";

import { apiFetch, responseError, storeResponseTokens } from "@/helpers/api";
import { generatePkcePair } from "@/helpers/pkce";
import { clearSessionNotice } from "@/helpers/query-cache";
import type { User } from "@/helpers/user";
import { ME, queryClient } from "@/lib/query-client";

export function useOtp() {
  const attempt = useRef<{ id: string; email: string; verifier: string; signOutOthers: boolean } | null>(null);
  const send = useMutation({
    retry: false,
    networkMode: "always",
    gcTime: 0,
    mutationFn: async ({ email, signOutOthers }: { email: string; signOutOthers: boolean }) => {
      const { challenge, verifier } = await generatePkcePair();
      const response = await apiFetch("/api/auth/otp", {
        method: "POST",
        body: JSON.stringify({ email, code_challenge: challenge }),
      });

      if (!response.ok) throw responseError(response);
      const { attempt_id: id } = await response.json() as { attempt_id?: string };
      if (!id) throw new Error("Missing sign-in attempt.");
      attempt.current = { id, email, verifier, signOutOthers };

      return email;
    },
  });
  const confirm = useMutation({
    retry: false,
    networkMode: "always",
    gcTime: 0,
    mutationFn: async ({ email, code }: { email: string; code: string }) => {
      const current = attempt.current;
      if (!current || current.email !== email) {
        throw new Error("Request a new sign-in code first.");
      }

      const response = await apiFetch("/api/auth/otp-confirm", {
        method: "POST",
        body: JSON.stringify({
          email,
          code,
          attempt_id: current.id,
          code_verifier: current.verifier,
          sign_out_others: current.signOutOthers,
        }),
      });

      if (!response.ok) throw responseError(response);
      attempt.current = null;

      await storeResponseTokens(response);
      clearSessionNotice();
      await queryClient.invalidateQueries({ queryKey: ME, exact: true }, { throwOnError: true });

      if (!queryClient.getQueryData<User | null>(ME)) {
        throw new Error("Could not verify the new session");
      }
    },
  });

  return { send, confirm };
}

import { useQuery } from "@tanstack/react-query";

import {
  clearSessionNotice,
  type SessionNotice,
} from "@/helpers/query-cache";
import { SESSION_NOTICE } from "@/lib/query-client";

export function useSessionNotice() {
  const { data: notice = null } = useQuery<SessionNotice>({
    queryKey: SESSION_NOTICE,
    queryFn: () => null,
    enabled: false,
    staleTime: Infinity,
    gcTime: Infinity,
  });

  return { notice, dismissNotice: clearSessionNotice };
}

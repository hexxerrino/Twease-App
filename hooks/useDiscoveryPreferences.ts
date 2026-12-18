import { useQuery } from "@tanstack/react-query";

import { fetchDiscoveryPreferences } from "@/helpers/discovery-preferences";
import { DISCOVERY_PREFERENCES } from "@/lib/query-client";

export function useDiscoveryPreferences() {
  return useQuery({
    queryKey: DISCOVERY_PREFERENCES,
    queryFn: fetchDiscoveryPreferences,
    staleTime: Infinity,
  });
}

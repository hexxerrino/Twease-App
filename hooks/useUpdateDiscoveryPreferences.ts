import { useMutation } from "@tanstack/react-query";

import {
  replaceDiscoveryPreferences,
  type DiscoveryPreferences,
} from "@/helpers/discovery-preferences";
import { DISCOVERY_PREFERENCES, queryClient } from "@/lib/query-client";

export function useUpdateDiscoveryPreferences() {
  return useMutation({
    mutationFn: replaceDiscoveryPreferences,
    scope: { id: "discovery-preferences" },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: DISCOVERY_PREFERENCES });
    },
    onSuccess: (preferences) => {
      queryClient.setQueryData<DiscoveryPreferences>(
        DISCOVERY_PREFERENCES,
        preferences,
      );
    },
  });
}

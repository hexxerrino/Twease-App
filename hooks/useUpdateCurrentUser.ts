import { useMutation } from "@tanstack/react-query";

import {
  updateCurrentUser,
  type User,
} from "@/helpers/user";
import { ME, queryClient } from "@/lib/query-client";

export function useUpdateCurrentUser() {
  return useMutation({
    mutationFn: updateCurrentUser,
    scope: { id: "current-user" },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ME });
    },
    onSuccess: (user) => {
      const cachedUser = queryClient.getQueryData<User>(ME);
      if (!cachedUser) return;
      if (user) {
        if (user.id !== cachedUser.id) return;

        queryClient.setQueryData(ME, user);

        return;
      }

      void queryClient.invalidateQueries({ queryKey: ME });
    },
  });
}

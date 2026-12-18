import { useQuery } from "@tanstack/react-query";

import {
  fetchCurrentUser,
  type User,
  type UserField,
} from "@/helpers/user";
import { ME } from "@/lib/query-client";

export function useUserFields<const Fields extends readonly UserField[]>(fields: Fields) {
  return useQuery({
    queryKey: ME,
    queryFn: fetchCurrentUser,
    select: (user) => user
      ? Object.fromEntries(
        fields.map((field) => [field, user[field]]),
      ) as Pick<User, Fields[number]>
      : undefined,
  });
}

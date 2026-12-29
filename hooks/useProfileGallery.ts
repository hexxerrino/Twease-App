import { useQuery } from "@tanstack/react-query";
import { useIsFocused } from "expo-router";

import { fetchProfilePhotos } from "@/helpers/profile-photos";
import { PROTECTED_QUERY_KEY } from "@/lib/query-client";

export const profileGalleryKey = (userId?: string) => [...PROTECTED_QUERY_KEY, "profile-photos", userId] as const;

export function useProfileGallery(userId?: string) {
  const focused = useIsFocused();

  return useQuery({
    queryKey: profileGalleryKey(userId),
    queryFn: ({ signal }) => fetchProfilePhotos(signal),
    enabled: focused && Boolean(userId),
  });
}

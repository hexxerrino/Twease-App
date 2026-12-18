import { authApiFetch, responseError } from "@/helpers/api";

export interface InboxItem {
  id: string;
  profile: { id: string; name: string; age: number | null; location: string | null };
  createdAt: number;
  unseen: boolean;
}

async function fetchItems(kind: "matches" | "likes"): Promise<InboxItem[]> {
  const response = await authApiFetch(`/api/${kind}`);
  if (!response.ok) throw responseError(response);
  const result = await response.json() as Partial<Record<typeof kind, InboxItem[]>>;
  const items = result[kind];
  if (!Array.isArray(items)) throw new Error("Invalid inbox response.");

  return items;
}

export const fetchMatches = () => fetchItems("matches");
export const fetchLikes = () => fetchItems("likes");

export async function markMatchSeen(id: string): Promise<void> {
  const response = await authApiFetch(`/api/matches/${encodeURIComponent(id)}/seen`, {
    method: "POST",
  });
  if (!response.ok) throw responseError(response);
}

export async function markLikesSeen(ids: string[]): Promise<void> {
  for (let offset = 0; offset < ids.length; offset += 1000) {
    const response = await authApiFetch("/api/likes/seen", {
      method: "POST",
      body: JSON.stringify({ ids: ids.slice(offset, offset + 1000) }),
    });
    if (!response.ok) throw responseError(response);
  }
}

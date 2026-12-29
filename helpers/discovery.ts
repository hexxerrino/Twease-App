import { authApiFetch, responseError } from "@/helpers/api";

export interface Profile {
  id: string;
  name: string;
  bio: string | null;
  gender: string | null;
  age: number;
  location: string | null;
  occupation: string | null;
  education: string | null;
  relationshipGoal: string | null;
  heightCm: number | null;
  interests: string[];
  photoKeys?: string[];
}

export interface Swipe {
  profileId: string;
  direction: "left" | "right";
}

export type ProfileAnimation = {
  type: "return" | "swipe";
  direction: Swipe["direction"];
} | null;

export type DeckProfile = Profile & { animation: ProfileAnimation };

export class LimitReachedError extends Error {
  constructor(public readonly resetsInSeconds: number) {
    super("Daily swipe limit reached");
    this.name = "LimitReachedError";
  }
}

export async function fetchProfiles({
  limit,
  excludeIds,
}: {
  limit: number;
  excludeIds: string[];
}): Promise<Profile[]> {
  const response = await authApiFetch("/api/users/discovery", {
    method: "POST",
    body: JSON.stringify({ limit, excludeIds }),
  });
  if (!response.ok) throw responseError(response);
  const data = await response.json() as { profiles?: Profile[] };
  if (!Array.isArray(data.profiles)) throw new Error("Invalid discovery response.");

  return data.profiles;
}

export async function sendSwipes(swipes: Swipe[]): Promise<boolean> {
  const response = await authApiFetch("/api/users/discovery/swipes", {
    method: "POST",
    body: JSON.stringify({ swipes }),
  });
  if (!response.ok) throw responseError(response);

  const result = await response.json() as Record<string, unknown>;
  if (result.code === "daily_limit_reached") {
    const resetsInSeconds = typeof result.resetsInSeconds === "number"
      && Number.isFinite(result.resetsInSeconds)
      && result.resetsInSeconds > 0
      ? result.resetsInSeconds
      : 60;

    throw new LimitReachedError(resetsInSeconds);
  }

  if (result.type !== "ok" || typeof result.matched !== "boolean") {
    throw new Error("Invalid swipe response.");
  }

  return result.matched;
}

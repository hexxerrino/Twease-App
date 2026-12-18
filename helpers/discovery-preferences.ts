import { authApiFetch, responseError } from "@/helpers/api";

export type PreferredGender =
  | "female"
  | "male"
  | "non-binary"
  | "not-specified";

export type PreferredRelationshipGoal =
  | "long-term"
  | "short-term-open-long"
  | "friendship"
  | "figuring-out";

export interface DiscoveryPreferences {
  minAge: number;
  maxAge: number;
  preferredGenders: PreferredGender[];
  preferredRelationshipGoals: PreferredRelationshipGoal[];
}

const PREFERENCES_PATH = "/api/users/me/discovery-preferences";

export async function fetchDiscoveryPreferences(): Promise<DiscoveryPreferences> {
  const response = await authApiFetch(PREFERENCES_PATH);
  if (!response.ok) throw responseError(response);
  const result = await response.json() as {
    preferences?: DiscoveryPreferences;
  };
  if (!result.preferences) {
    throw new Error("Invalid discovery preferences response.");
  }

  return result.preferences;
}

export async function replaceDiscoveryPreferences(
  preferences: DiscoveryPreferences,
): Promise<DiscoveryPreferences> {
  const response = await authApiFetch(PREFERENCES_PATH, {
    method: "PUT",
    body: JSON.stringify(preferences),
  });
  if (!response.ok) throw responseError(response);
  const result = await response.json() as {
    preferences?: DiscoveryPreferences;
  };
  if (!result.preferences) {
    throw new Error("Invalid discovery preferences response.");
  }

  return result.preferences;
}

export function getDiscoveryPreferencesKey(
  preferences: DiscoveryPreferences,
): string {
  return JSON.stringify({
    minAge: preferences.minAge,
    maxAge: preferences.maxAge,
    preferredGenders: [...preferences.preferredGenders].sort(),
    preferredRelationshipGoals: [
      ...preferences.preferredRelationshipGoals,
    ].sort(),
  });
}

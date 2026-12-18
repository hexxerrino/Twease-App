import { authApiFetch, responseError } from "@/helpers/api";

export interface User {
  id: string;
  email: string | null;
  name: string | null;
  bio: string | null;
  gender: string | null;
  birthdate: string | null;
  location: string | null;
  occupation: string | null;
  education: string | null;
  relationshipGoal: string | null;
  heightCm: number | null;
  interests: string[];
  profileImageUrl: string | null;
  profileCompleted: boolean;
  profileSkipped: boolean;
}

export type UserField = keyof User;
export type UserUpdate = Partial<Omit<User, "id" | "email">>;

export async function fetchCurrentUser(): Promise<User | null> {
  const response = await authApiFetch("/api/users/me");
  if (!response.ok) {
    if (response.status === 401) return null;

    throw responseError(response);
  }

  const data = await response.json() as { user?: User };
  if (!data.user) throw new Error("Invalid user response.");

  return data.user;
}

export async function updateCurrentUser(data: UserUpdate): Promise<User | undefined> {
  const response = await authApiFetch("/api/users/me", {
    method: "PATCH",
    body: JSON.stringify({ data }),
  });
  if (!response.ok) throw responseError(response);
  const result = await response.json() as { user?: User };

  return result.user;
}

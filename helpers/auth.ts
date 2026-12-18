import { ME, queryClient } from "@/lib/query-client";

export { signOut } from "@/helpers/api";

export type AuthState =
  | { status: "restoring" }
  | { status: "authenticated" }
  | { status: "unauthenticated" }
  | { status: "error"; message: string };

export function refetchAuth(): Promise<void> {
  return queryClient.refetchQueries({ queryKey: ME, type: "active" });
}

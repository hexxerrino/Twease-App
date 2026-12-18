import { Stack } from "expo-router";
import { useMagicLinkConfirmationResult } from "@/hooks/useMagicLinkConfirmation";

export default function AuthLayout() {
  const { data: confirmation } = useMagicLinkConfirmationResult();

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="login" />

      <Stack.Protected guard={!confirmation}>
        <Stack.Screen name="magic-link-waiting-room" />
      </Stack.Protected>
    </Stack>
  );
}

import { useState } from "react";
import { Text, View } from "react-native";

import AuthButton from "@/components/auth/AuthButton";
import { getErrorMessages, getErrorStatusCode } from "@/error-messages";
import { signOut } from "@/helpers/auth";

import { profileStyles as styles } from "./styles";

const getSignOutErrorMessage = getErrorMessages("signOut");

export function ProfileSetupSignOut() {
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string>();

  const handleSignOut = async () => {
    setErrorMessage(undefined);
    setPending(true);

    try {
      await signOut();
    } catch (error) {
      setErrorMessage(getSignOutErrorMessage(getErrorStatusCode(error)));
    } finally {
      setPending(false);
    }
  };

  return (
    <View>
      <AuthButton
        accessibilityLabel="Sign out"
        title="Sign out"
        variant="outline"
        isLoading={pending}
        onPress={() => void handleSignOut()}
      />
      {errorMessage && (
        <Text accessibilityRole="alert" style={[styles.subtitle, styles.signOut]}>
          {errorMessage}
        </Text>
      )}
    </View>
  );
}

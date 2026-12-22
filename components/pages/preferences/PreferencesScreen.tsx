import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import AuthButton from "@/components/auth/AuthButton";
import { FormScrollView } from "@/components/molecules/form-scroll-view/FormScrollView";
import { DiscoveryPreferencesForm } from "@/components/organisms/discovery-preferences-form/DiscoveryPreferencesForm";
import { palette, paperStyles } from "@/components/palette";
import { profileStyles } from "@/components/pages/profile/styles";
import { getErrorMessages, getErrorStatusCode } from "@/error-messages";
import { useDesktopBoard } from "@/hooks/useDesktopBoard";
import { useDiscoveryPreferences } from "@/hooks/useDiscoveryPreferences";
import { useUpdateDiscoveryPreferences } from "@/hooks/useUpdateDiscoveryPreferences";

const getPreferencesErrorMessage = getErrorMessages("discoveryPreferences");

export default function PreferencesScreen() {
  const desktop = useDesktopBoard();
  const router = useRouter();
  const preferences = useDiscoveryPreferences();
  const update = useUpdateDiscoveryPreferences();

  return (
    <SafeAreaView style={profileStyles.screen}>
      {!desktop ? (
        <View style={profileStyles.header}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.canGoBack() ? router.back() : router.replace("/")}
            style={profileStyles.backButton}
          >
            <Ionicons name="chevron-back" size={20} color={palette.blue} />
            <Text style={profileStyles.backLabel}>Back</Text>
          </Pressable>
        </View>
      ) : null}
      <FormScrollView contentContainerStyle={profileStyles.content}>
        <View style={profileStyles.intro}>
          <Text accessibilityRole="header" style={paperStyles.heading}>Discovery preferences</Text>
          <Text style={profileStyles.subtitle}>Choose who appears in your deck.</Text>
        </View>
        {preferences.data ? (
          <View style={paperStyles.sheet}>
            <View pointerEvents="none" style={[paperStyles.tape, profileStyles.tape]} />
            <DiscoveryPreferencesForm
              preferences={preferences.data}
              errorMessage={update.error ? getPreferencesErrorMessage(getErrorStatusCode(update.error)) : undefined}
              isSaving={update.isPending}
              onSave={async (values) => { await update.mutateAsync(values); }}
            />
          </View>
        ) : preferences.isPending ? (
          <ActivityIndicator color={palette.red} accessibilityLabel="Loading preferences" />
        ) : (
          <View style={[paperStyles.sheet, profileStyles.sheet]}>
            <Text style={profileStyles.subtitle}>
              {getPreferencesErrorMessage(getErrorStatusCode(preferences.error))}
            </Text>
            <AuthButton title="Try again" onPress={() => void preferences.refetch()} />
          </View>
        )}
      </FormScrollView>
    </SafeAreaView>
  );
}

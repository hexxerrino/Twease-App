import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  ActivityIndicator,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { palette } from "@/components/palette";
import { ProfileDeck } from "@/components/organisms/profile-deck";
import {
  getErrorMessages,
  getErrorStatusCode,
} from "@/error-messages";
import { getDiscoveryPreferencesKey } from "@/helpers/discovery-preferences";
import { useDesktopBoard } from "@/hooks/useDesktopBoard";
import { useDiscoveryPreferences } from "@/hooks/useDiscoveryPreferences";

import { styles } from "./styles";

const getPreferencesErrorMessage = getErrorMessages("discoveryPreferences");

export default function DiscoverScreen() {
  const router = useRouter();
  const desktop = useDesktopBoard();
  const preferencesQuery = useDiscoveryPreferences();
  const preferences = preferencesQuery.data;
  const preferencesKey = preferences
    ? getDiscoveryPreferencesKey(preferences)
    : null;
  const queryError = preferencesQuery.error
    ? getPreferencesErrorMessage(getErrorStatusCode(preferencesQuery.error))
    : undefined;

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.page}>
        {!desktop ? (
          <View style={styles.header}>
            <View style={styles.brand}>
              <View style={styles.brandMark} importantForAccessibility="no-hide-descendants">
                <Ionicons name="heart-outline" size={19} color={palette.field} />
              </View>
              <Text style={styles.logo}>Twease</Text>
            </View>
            <View style={styles.headerActions}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Discovery preferences"
                onPress={() => router.push("/preferences")}
                style={styles.headerButton}
              >
                <Ionicons name="options-outline" size={24} color={palette.blue} />
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Edit profile"
                onPress={() => router.push("/profile-edit")}
                style={styles.headerButton}
              >
                <Ionicons name="person-outline" size={24} color={palette.blue} />
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        <Text accessibilityRole="header" style={[styles.title, desktop && styles.desktopTitle]}>Discover</Text>
        {preferencesQuery.isPending ? (
          <View style={styles.centered}>
            <ActivityIndicator color={palette.red} size="large" />
            <Text style={styles.stateText}>Loading your preferences…</Text>
          </View>
        ) : preferencesQuery.isError || !preferences || !preferencesKey ? (
          <View style={styles.centered}>
            <Ionicons name="cloud-offline-outline" size={42} color={palette.muted} />
            <Text style={styles.stateTitle}>Couldn&apos;t load preferences</Text>
            <Text style={styles.stateText}>
              {queryError}
            </Text>
            <TouchableOpacity
              onPress={() => {
                void preferencesQuery.refetch();
              }}
              style={styles.retryButton}
            >
              <Text style={styles.retryButtonText}>Try again</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <ProfileDeck key={preferencesKey} />
        )}

      </View>
    </SafeAreaView>
  );
}

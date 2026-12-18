import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import {
  ActivityIndicator,
  SafeAreaView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { DiscoveryPreferencesPopup } from "@/components/organisms/discovery-preferences-popup";
import { ProfileDeck } from "@/components/organisms/profile-deck";
import {
  getErrorMessages,
  getErrorStatusCode,
} from "@/error-messages";
import { getDiscoveryPreferencesKey } from "@/helpers/discovery-preferences";
import { useDiscoveryPreferences } from "@/hooks/useDiscoveryPreferences";
import { useUpdateDiscoveryPreferences } from "@/hooks/useUpdateDiscoveryPreferences";

import { styles } from "./styles";

const getPreferencesErrorMessage = getErrorMessages("discoveryPreferences");

export default function DiscoverScreen() {
  const router = useRouter();
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const preferencesQuery = useDiscoveryPreferences();
  const updatePreferences = useUpdateDiscoveryPreferences();
  const preferences = preferencesQuery.data;
  const preferencesKey = preferences
    ? getDiscoveryPreferencesKey(preferences)
    : null;
  const mutationError = updatePreferences.error
    ? getPreferencesErrorMessage(getErrorStatusCode(updatePreferences.error))
    : undefined;
  const queryError = preferencesQuery.error
    ? getPreferencesErrorMessage(getErrorStatusCode(preferencesQuery.error))
    : undefined;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Text style={styles.logo}>Twease</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            accessibilityLabel="Discovery preferences"
            disabled={!preferences}
            onPress={() => {
              updatePreferences.reset();
              setPreferencesOpen(true);
            }}
            style={styles.headerButton}
          >
            <Ionicons name="options-outline" size={24} color="#333333" />
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityLabel="Edit profile"
            onPress={() => router.push("/profile-edit")}
            style={styles.headerButton}
          >
            <Ionicons name="person-outline" size={24} color="#333333" />
          </TouchableOpacity>
        </View>
      </View>

      {preferencesQuery.isPending ? (
        <View style={styles.centered}>
          <ActivityIndicator color="#FF5B67" size="large" />
          <Text style={styles.stateText}>Loading your preferences…</Text>
        </View>
      ) : preferencesQuery.isError || !preferences || !preferencesKey ? (
        <View style={styles.centered}>
          <Ionicons name="cloud-offline-outline" size={42} color="#6E6E76" />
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

      {preferencesOpen && preferences ? (
        <DiscoveryPreferencesPopup
          errorMessage={mutationError}
          isSaving={updatePreferences.isPending}
          onDismiss={() => setPreferencesOpen(false)}
          onSave={async (nextPreferences) => {
            await updatePreferences.mutateAsync(nextPreferences);
            setPreferencesOpen(false);
          }}
          preferences={preferences}
        />
      ) : null}
    </SafeAreaView>
  );
}

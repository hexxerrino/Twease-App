import { Ionicons } from "@expo/vector-icons";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";

import { RoundIconButton } from "@/components/atoms/round-icon-button";
import { EmptyProfileDeck } from "@/components/molecules/empty-profile-deck";
import { LimitReachedPopup } from "@/components/organisms/limit-reached-popup";
import { ProfileCard } from "@/components/organisms/profile-card";
import {
  getErrorMessages,
  getErrorStatusCode,
} from "@/error-messages";
import { useProfileDeck } from "@/hooks/useProfileDeck";

import { styles } from "./styles";

const getProfileDeckErrorMessage = getErrorMessages("profileDeck");

export function ProfileDeck() {
  const {
    profile,
    nextProfile,
    initSwipe,
    isLoading,
    isEnd,
    error,
    retryFetch,
    limitMessage,
    dismissLimit,
    finishProfileAnimation,
    cancelProfileAnimation,
  } = useProfileDeck();

  return (
    <View style={styles.container}>
      <View style={styles.deck}>
        {isLoading ? (
          <View style={styles.centered}>
            <ActivityIndicator color="#FF5B67" size="large" />
            <Text style={styles.stateText}>Finding people near you…</Text>
          </View>
        ) : error ? (
          <View style={styles.centered}>
            <Ionicons name="cloud-offline-outline" size={42} color="#6E6E76" />
            <Text style={styles.stateTitle}>Couldn&apos;t load profiles</Text>
            <Text style={styles.stateText}>
              {getProfileDeckErrorMessage(getErrorStatusCode(error))}
            </Text>
            <TouchableOpacity
              onPress={() => {
                void retryFetch();
              }}
              style={styles.retryButton}
            >
              <Text style={styles.retryButtonText}>Try again</Text>
            </TouchableOpacity>
          </View>
        ) : profile ? (
          <>
            {nextProfile ? (
              <ProfileCard
                key={nextProfile.id}
                onAnimationCancelled={cancelProfileAnimation}
                onAnimationFinished={finishProfileAnimation}
                profile={nextProfile}
                underlay
              />
            ) : null}
            <ProfileCard
              key={profile.id}
              onAnimationCancelled={cancelProfileAnimation}
              onAnimationFinished={finishProfileAnimation}
              onSwipeRequested={initSwipe}
              profile={profile}
            />
          </>
        ) : isEnd ? <EmptyProfileDeck /> : null}
      </View>

      {profile ? (
        <View style={styles.actions}>
          <RoundIconButton
            accessibilityLabel="Pass"
            color="#606B85"
            icon="close"
            onPress={() => initSwipe("left")}
            variant="pass"
          />
          <RoundIconButton
            accessibilityLabel="Like"
            color="#FF5B67"
            icon="heart"
            onPress={() => initSwipe("right")}
            variant="like"
          />
        </View>
      ) : null}

      {limitMessage ? (
        <LimitReachedPopup
          onDismiss={dismissLimit}
          resetsAt={limitMessage.resetsAt}
        />
      ) : null}
    </View>
  );
}

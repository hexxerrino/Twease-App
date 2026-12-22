import { Ionicons } from "@expo/vector-icons";
import { Text, TouchableOpacity, View } from "react-native";

import { palette } from "@/components/palette";
import { useMarkMatchSeen, useMatches, usePendingMatchDismissals } from "@/hooks/useInbox";

import { getCardStackStyle, styles } from "./styles";

const MAX_VISIBLE_MATCHES = 3;
const ACCENT_COLORS = [palette.redWash, palette.blueWash, palette.mustard];

function getAccentColor(id: string): string {
  const index = [...id].reduce((total, character) => total + character.charCodeAt(0), 0);

  return ACCENT_COLORS[index % ACCENT_COLORS.length];
}

export function MatchPopupStack() {
  const { data } = useMatches();
  const { mutate: onDismiss, isError } = useMarkMatchSeen();
  const dismissing = usePendingMatchDismissals();
  const matches = data?.filter((match) => match.unseen && !dismissing.includes(match.id)).reverse() ?? [];
  if (matches.length === 0) return null;

  const visibleMatches = matches.slice(-MAX_VISIBLE_MATCHES);

  return (
    <View accessibilityViewIsModal style={styles.overlay}>
      <View style={styles.backdrop} />
      <View style={styles.stack}>
        {visibleMatches.map((match, index) => {
          const { name } = match.profile;
          const isTop = index === visibleMatches.length - 1;
          const depth = visibleMatches.length - index - 1;

          return (
            <View
              key={match.id}
              pointerEvents={isTop ? "auto" : "none"}
              style={[styles.card, getCardStackStyle(depth, index)]}
            >
              <TouchableOpacity
                accessibilityLabel={`Dismiss match with ${name}`}
                onPress={() => onDismiss(match.id)}
                style={styles.closeButton}
              >
                <Ionicons color={palette.muted} name="close" size={24} />
              </TouchableOpacity>

              <View style={[styles.avatar, { backgroundColor: getAccentColor(match.id) }]}>
                <Text style={styles.initial}>{name.slice(0, 1)}</Text>
                <View style={styles.heartBadge}>
                  <Ionicons color={palette.field} name="heart" size={19} />
                </View>
              </View>

              <Text style={styles.eyebrow}>IT&apos;S A MATCH</Text>
              <Text style={styles.title}>You and {name} like each other</Text>
              <Text style={styles.message}>
                {isError ? "Couldn’t dismiss this match. Please try again." : "You both chose each other."}
              </Text>

              <TouchableOpacity
                accessibilityLabel={`Continue after matching with ${name}`}
                onPress={() => onDismiss(match.id)}
                style={styles.continueButton}
              >
                <Text style={styles.continueButtonText}>Continue</Text>
              </TouchableOpacity>

              {matches.length > 1 ? (
                <Text style={styles.pendingText}>
                  {matches.length - 1} more {matches.length === 2 ? "match" : "matches"}
                </Text>
              ) : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}

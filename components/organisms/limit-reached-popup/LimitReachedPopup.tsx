import { Ionicons } from "@expo/vector-icons";
import { Text, TouchableOpacity, View } from "react-native";

import { palette } from "@/components/palette";

import { styles } from "./styles";

interface LimitReachedPopupProps {
  resetsAt: number;
  onDismiss: () => void;
}

function formatResetTime(resetsAt: number): string {
  return new Date(resetsAt).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function LimitReachedPopup({ resetsAt, onDismiss }: LimitReachedPopupProps) {
  return (
    <View accessibilityViewIsModal style={styles.overlay}>
      <View style={styles.backdrop} />
      <View style={styles.card}>
        <View style={styles.iconContainer}>
          <Ionicons color={palette.red} name="hourglass-outline" size={38} />
        </View>

        <Text style={styles.eyebrow}>THAT&apos;S ALL FOR TODAY</Text>
        <Text style={styles.title}>Daily like limit reached</Text>
        <Text style={styles.message}>
          You can keep passing on profiles, or come back after {formatResetTime(resetsAt)} to send more likes.
        </Text>

        <TouchableOpacity
          accessibilityLabel="Dismiss daily swipe limit message"
          onPress={onDismiss}
          style={styles.button}
        >
          <Text style={styles.buttonText}>Got it</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

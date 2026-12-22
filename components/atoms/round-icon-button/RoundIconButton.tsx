import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { Text, TouchableOpacity } from "react-native";

import { styles } from "./styles";

interface RoundIconButtonProps {
  accessibilityLabel: string;
  color: string;
  icon: ComponentProps<typeof Ionicons>["name"];
  onPress: () => void;
  variant: "like" | "pass";
}

export function RoundIconButton({
  accessibilityLabel,
  color,
  icon,
  onPress,
  variant,
}: RoundIconButtonProps) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={[styles.button, variant === "like" ? styles.like : styles.pass]}
    >
      <Ionicons name={icon} size={21} color={color} />
      <Text style={[styles.label, { color }]}>{accessibilityLabel}</Text>
    </TouchableOpacity>
  );
}

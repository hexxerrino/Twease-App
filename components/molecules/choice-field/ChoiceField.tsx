import { Ionicons } from "@expo/vector-icons";
import { Text, TouchableOpacity, View } from "react-native";

import { palette } from "@/components/palette";

import { styles } from "./styles";

export interface Choice {
  label: string;
  value: string;
}

interface ChoiceFieldProps {
  label: string;
  options: Choice[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

export function ChoiceField({ label, options, value, onChange, error }: ChoiceFieldProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.choices}>
        {options.map((option) => (
          <TouchableOpacity
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected: value === option.value }}
            onPress={() => onChange(option.value)}
            style={[styles.choice, value === option.value && styles.selectedChoice]}
          >
            {value === option.value ? <Ionicons name="checkmark" size={14} color={palette.blue} /> : null}
            <Text style={[styles.choiceText, value === option.value && styles.selectedChoiceText]}>
              {option.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      {error ? <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}
    </View>
  );
}

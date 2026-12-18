import { Text, TouchableOpacity, View } from "react-native";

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
}

export function ChoiceField({ label, options, value, onChange }: ChoiceFieldProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.choices}>
        {options.map((option) => (
          <TouchableOpacity
            key={option.value}
            onPress={() => onChange(option.value)}
            style={[styles.choice, value === option.value && styles.selectedChoice]}
          >
            <Text style={[styles.choiceText, value === option.value && styles.selectedChoiceText]}>
              {option.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

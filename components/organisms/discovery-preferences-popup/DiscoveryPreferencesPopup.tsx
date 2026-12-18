import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  Modal,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import type {
  DiscoveryPreferences,
  PreferredGender,
  PreferredRelationshipGoal,
} from "@/helpers/discovery-preferences";

import { styles } from "./styles";

const GENDER_OPTIONS: { label: string; value: PreferredGender }[] = [
  { label: "Women", value: "female" },
  { label: "Men", value: "male" },
  { label: "Non-binary", value: "non-binary" },
  { label: "Not specified", value: "not-specified" },
];

const RELATIONSHIP_OPTIONS: {
  label: string;
  value: PreferredRelationshipGoal;
}[] = [
  { label: "Long-term", value: "long-term" },
  { label: "Short-term, open to long", value: "short-term-open-long" },
  { label: "Friendship", value: "friendship" },
  { label: "Figuring it out", value: "figuring-out" },
];

interface DiscoveryPreferencesPopupProps {
  errorMessage?: string;
  isSaving: boolean;
  onDismiss: () => void;
  onSave: (preferences: DiscoveryPreferences) => Promise<void>;
  preferences: DiscoveryPreferences;
}

function toggleValue<T extends string>(values: T[], value: T): T[] {
  return values.includes(value)
    ? values.filter((candidate) => candidate !== value)
    : [...values, value];
}

export function DiscoveryPreferencesPopup({
  errorMessage,
  isSaving,
  onDismiss,
  onSave,
  preferences,
}: DiscoveryPreferencesPopupProps) {
  const [minAge, setMinAge] = useState(String(preferences.minAge));
  const [maxAge, setMaxAge] = useState(String(preferences.maxAge));
  const [preferredGenders, setPreferredGenders] = useState(
    preferences.preferredGenders,
  );
  const [preferredRelationshipGoals, setPreferredRelationshipGoals] = useState(
    preferences.preferredRelationshipGoals,
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  const save = async () => {
    const parsedMinAge = Number(minAge);
    const parsedMaxAge = Number(maxAge);
    if (
      !Number.isInteger(parsedMinAge) ||
      !Number.isInteger(parsedMaxAge) ||
      parsedMinAge < 18 ||
      parsedMaxAge > 100 ||
      parsedMinAge > parsedMaxAge
    ) {
      setValidationError("Choose an age range between 18 and 100.");

      return;
    }

    setValidationError(null);

    try {
      await onSave({
        minAge: parsedMinAge,
        maxAge: parsedMaxAge,
        preferredGenders,
        preferredRelationshipGoals,
      });
    } catch {
      // The mutation error is rendered below.
    }
  };

  return (
    <Modal animationType="fade" onRequestClose={onDismiss} transparent visible>
      <View style={styles.overlay}>
        <TouchableOpacity
          accessibilityLabel="Close discovery preferences"
          activeOpacity={1}
          onPress={onDismiss}
          style={styles.backdrop}
        />
        <View accessibilityViewIsModal style={styles.card}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Discovery preferences</Text>
              <Text style={styles.subtitle}>
                Choose who appears in your deck.
              </Text>
            </View>
            <TouchableOpacity
              accessibilityLabel="Close discovery preferences"
              onPress={onDismiss}
              style={styles.closeButton}
            >
              <Ionicons color="#333333" name="close" size={24} />
            </TouchableOpacity>
          </View>

          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.label}>Age range</Text>
            <View style={styles.ageRow}>
              <TextInput
                accessibilityLabel="Minimum age"
                keyboardType="number-pad"
                maxLength={3}
                onChangeText={setMinAge}
                placeholder="18"
                style={styles.ageInput}
                value={minAge}
              />
              <Text style={styles.ageSeparator}>to</Text>
              <TextInput
                accessibilityLabel="Maximum age"
                keyboardType="number-pad"
                maxLength={3}
                onChangeText={setMaxAge}
                placeholder="100"
                style={styles.ageInput}
                value={maxAge}
              />
            </View>

            <Text style={styles.label}>Show me</Text>
            <Text style={styles.hint}>
              Leave everything unselected to show everyone.
            </Text>
            <View style={styles.options}>
              {GENDER_OPTIONS.map((option) => {
                const selected = preferredGenders.includes(option.value);

                return (
                  <TouchableOpacity
                    key={option.value}
                    onPress={() => {
                      setPreferredGenders((current) =>
                        toggleValue(current, option.value),
                      );
                    }}
                    style={[styles.option, selected && styles.selectedOption]}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        selected && styles.selectedOptionText,
                      ]}
                    >
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Relationship goals</Text>
            <Text style={styles.hint}>
              Leave everything unselected for any goal.
            </Text>
            <View style={styles.options}>
              {RELATIONSHIP_OPTIONS.map((option) => {
                const selected = preferredRelationshipGoals.includes(
                  option.value,
                );

                return (
                  <TouchableOpacity
                    key={option.value}
                    onPress={() => {
                      setPreferredRelationshipGoals((current) =>
                        toggleValue(current, option.value),
                      );
                    }}
                    style={[styles.option, selected && styles.selectedOption]}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        selected && styles.selectedOptionText,
                      ]}
                    >
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {validationError || errorMessage ? (
              <Text style={styles.errorText}>
                {validationError ?? errorMessage}
              </Text>
            ) : null}
          </ScrollView>

          <TouchableOpacity
            accessibilityLabel="Save discovery preferences"
            disabled={isSaving}
            onPress={() => {
              void save();
            }}
            style={[styles.saveButton, isSaving && styles.disabledButton]}
          >
            <Text style={styles.saveButtonText}>
              {isSaving ? "Saving…" : "Apply preferences"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

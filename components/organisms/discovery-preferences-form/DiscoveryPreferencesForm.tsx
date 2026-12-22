import { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";

import { AgeRangeField, MAX_AGE, MIN_AGE } from "@/components/molecules/age-range-field/AgeRangeField";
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

interface DiscoveryPreferencesFormProps {
  errorMessage?: string;
  isSaving: boolean;
  onSave: (preferences: DiscoveryPreferences) => Promise<void>;
  preferences: DiscoveryPreferences;
}

function toggleValue<T extends string>(values: T[], value: T): T[] {
  return values.includes(value)
    ? values.filter((candidate) => candidate !== value)
    : [...values, value];
}

export function DiscoveryPreferencesForm({
  errorMessage,
  isSaving,
  onSave,
  preferences,
}: DiscoveryPreferencesFormProps) {
  const [minAge, setMinAge] = useState(String(preferences.minAge));
  const [maxAge, setMaxAge] = useState(String(preferences.maxAge));
  const [preferredGenders, setPreferredGenders] = useState(
    preferences.preferredGenders,
  );
  const [preferredRelationshipGoals, setPreferredRelationshipGoals] = useState(
    preferences.preferredRelationshipGoals,
  );
  const [saved, setSaved] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const save = async () => {
    setSaved(false);

    const parsedMinAge = Number(minAge);
    const parsedMaxAge = Number(maxAge);
    if (
      !Number.isInteger(parsedMinAge) ||
      !Number.isInteger(parsedMaxAge) ||
      parsedMinAge < MIN_AGE ||
      parsedMaxAge > MAX_AGE ||
      parsedMinAge > parsedMaxAge
    ) {
      setValidationError(`Choose an age range between ${MIN_AGE} and ${MAX_AGE}.`);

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
      setSaved(true);
    } catch {
      // The mutation error is rendered below.
    }
  };

  const fields = (
    <View style={styles.content}>
      <AgeRangeField
        min={minAge}
        max={maxAge}
        onChangeMin={(value) => { setSaved(false); setMinAge(value); }}
        onChangeMax={(value) => { setSaved(false); setMaxAge(value); }}
      />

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
              accessibilityRole="checkbox"
              accessibilityState={{ checked: selected }}
              onPress={() => {
                setSaved(false);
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
              accessibilityRole="checkbox"
              accessibilityState={{ checked: selected }}
              onPress={() => {
                setSaved(false);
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
        <Text accessibilityLiveRegion="polite" style={styles.errorText}>
          {validationError ?? errorMessage}
        </Text>
      ) : null}
    </View>
  );

  return (
    <>
      {fields}
      <TouchableOpacity
        accessibilityRole="button"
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
      {saved ? (
        <Text accessibilityLiveRegion="polite" style={styles.savedText}>Preferences saved.</Text>
      ) : null}
    </>
  );
}

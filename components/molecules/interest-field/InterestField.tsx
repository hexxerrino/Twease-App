import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, TextInput, View } from "react-native";

import { palette, paperStyles } from "@/components/palette";

import { styles } from "./styles";

const suggestions = ["Cooking", "Live music", "Hiking", "Reading", "Films", "Board games"];
export const MAX_INTERESTS = 10;
const MAX_LENGTH = 30;

interface InterestFieldProps {
  interests: string[];
  draft: string;
  onChange: (interests: string[]) => void;
  onChangeDraft: (draft: string) => void;
}

export function InterestField({ interests, draft, onChange, onChangeDraft }: InterestFieldProps) {
  const isFull = interests.length >= MAX_INTERESTS;
  const canAdd = Boolean(draft.trim()) && !interests.includes(draft.trim()) && !isFull;

  function add(value: string) {
    const interest = value.trim();
    if (!interest || interests.includes(interest) || isFull) return;
    onChange([...interests, interest]);

    if (interest === draft.trim()) onChangeDraft("");
  }

  return (
    <View style={styles.field}>
      <Text style={paperStyles.label}>Interests · optional</Text>
      <Text style={styles.hint}>Add up to {MAX_INTERESTS} things you’d like to talk about. {interests.length}/{MAX_INTERESTS} added.</Text>
      {interests.length ? (
        <View style={styles.chips}>
          {interests.map((interest, index) => (
            <Pressable
              key={`${interest}-${index}`}
              accessibilityLabel={`Remove ${interest}`}
              accessibilityRole="button"
              onPress={() => onChange(interests.filter((_, position) => position !== index))}
              style={[styles.chip, styles.added]}
            >
              <Text style={styles.chipText}>{interest}</Text>
              <Ionicons name="close" size={16} color={palette.blue} />
            </Pressable>
          ))}
        </View>
      ) : null}
      {!isFull ? (
        <>
          <View style={styles.inputRow}>
            <TextInput
              accessibilityLabel="Custom interest"
              maxLength={MAX_LENGTH}
              onChangeText={onChangeDraft}
              onSubmitEditing={() => add(draft)}
              placeholder="Add your own"
              placeholderTextColor={palette.muted}
              returnKeyType="done"
              style={[paperStyles.input, styles.input]}
              value={draft}
            />
            <Pressable
              accessibilityLabel="Add custom interest"
              accessibilityRole="button"
              disabled={!canAdd}
              onPress={() => add(draft)}
              style={[styles.addButton, !canAdd && styles.disabled]}
            >
              <Text style={styles.addButtonText}>Add</Text>
            </Pressable>
          </View>
          <View style={styles.chips}>
            {suggestions.filter((interest) => !interests.includes(interest)).map((interest) => (
              <Pressable
                key={interest}
                accessibilityLabel={`Add ${interest}`}
                accessibilityRole="button"
                onPress={() => add(interest)}
                style={styles.chip}
              >
                <Ionicons name="add" size={15} color={palette.blue} />
                <Text style={styles.chipText}>{interest}</Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}

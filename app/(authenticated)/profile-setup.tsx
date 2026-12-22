import { Redirect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import AuthButton from "@/components/auth/AuthButton";
import AuthInput from "@/components/auth/AuthInput";
import { BirthdateField } from "@/components/molecules/birthdate-field/BirthdateField";
import { ChoiceField } from "@/components/molecules/choice-field";
import { paperStyles } from "@/components/palette";
import { GENDER_OPTIONS } from "@/components/pages/profile/options";
import { profileStyles as styles } from "@/components/pages/profile/styles";
import {
  getErrorMessages,
  getErrorStatusCode,
} from "@/error-messages";
import { isValidName, normalizeBirthdate } from "@/helpers/validation";
import { useUpdateCurrentUser } from "@/hooks/useUpdateCurrentUser";
import { useUserFields } from "@/hooks/useUserFields";

const PROFILE_STATUS_FIELDS = ["profileCompleted", "profileSkipped"] as const;
const getProfileSetupErrorMessage = getErrorMessages("profileSetup");

export default function ProfileSetupScreen() {
  const { data: user } = useUserFields(PROFILE_STATUS_FIELDS);
  const updateUser = useUpdateCurrentUser();

  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [gender, setGender] = useState("");
  const [birthdate, setBirthdate] = useState("");
  const [errors, setErrors] = useState<{
    name?: string;
    gender?: string;
    birthdate?: string;
  }>({});

  const handleCompleteProfile = async () => {
    const normalizedBirthdate = normalizeBirthdate(birthdate);
    const newErrors = {
      name: isValidName(name) ? undefined : "Enter a name with at least two characters.",
      gender: gender ? undefined : "Choose how to describe your gender.",
      birthdate: normalizedBirthdate ? undefined : "Enter a valid day, month, and four-digit year.",
    };
    setErrors(newErrors);

    if (!normalizedBirthdate || newErrors.name || newErrors.gender) return;

    try {
      await updateUser.mutateAsync({
        name,
        bio,
        gender,
        birthdate: normalizedBirthdate,
        profileCompleted: true,
        profileSkipped: false,
      });
    } catch (error) {
      console.error("Profile setup error:", error);
      Alert.alert(
        "Error",
        getProfileSetupErrorMessage(getErrorStatusCode(error)),
      );
    }
  };

  if (user?.profileCompleted || user?.profileSkipped) {
    return <Redirect href="/" />;
  }

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.intro}>
            <Text accessibilityRole="header" style={paperStyles.heading}>Make it yours</Text>
            <Text style={styles.subtitle}>Add the basics to start your dating profile.</Text>
          </View>
          <View style={[paperStyles.sheet, styles.sheet]}>
            <View pointerEvents="none" style={[paperStyles.tape, styles.tape]} />
            <Text accessibilityRole="header" style={styles.sectionTitle}>The basics</Text>
            <AuthInput
              label="Display name"
              placeholder="The name you go by"
              value={name}
              onChangeText={setName}
              error={errors.name}
              maxLength={100}
            />
            <ChoiceField
              label="Gender"
              options={GENDER_OPTIONS}
              value={gender}
              onChange={setGender}
              error={errors.gender}
            />
            <BirthdateField value={birthdate} onChange={setBirthdate} error={errors.birthdate} />
            <AuthInput
              label="A little about you · optional"
              placeholder="What would your ideal Sunday look like?"
              value={bio}
              onChangeText={setBio}
              maxLength={500}
              multiline
              numberOfLines={4}
              style={styles.bio}
            />
            <AuthButton
              title="Complete profile"
              onPress={handleCompleteProfile}
              isLoading={updateUser.isPending}
            />
            <TouchableOpacity
              accessibilityRole="button"
              disabled={updateUser.isPending}
              style={styles.textButton}
              onPress={async () => {
                try {
                  // Mark profile as skipped but not completed
                  await updateUser.mutateAsync({
                    profileCompleted: false,
                    profileSkipped: true,
                  });
                } catch (error) {
                  console.error("Error skipping profile setup:", error);
                  Alert.alert(
                    "Error",
                    getProfileSetupErrorMessage(getErrorStatusCode(error)),
                  );
                }
              }}
            >
              <Text style={styles.textAction}>Skip for now</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

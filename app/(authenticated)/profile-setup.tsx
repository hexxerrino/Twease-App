import { Redirect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import AuthButton from "@/components/auth/AuthButton";
import AuthInput from "@/components/auth/AuthInput";
import {
  getErrorMessages,
  getErrorStatusCode,
} from "@/error-messages";
import { isValidName } from "@/helpers/validation";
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
    bio?: string;
    gender?: string;
    birthdate?: string;
  }>({});

  const validateForm = () => {
    const newErrors: {
      name?: string;
      bio?: string;
      gender?: string;
      birthdate?: string;
    } = {};

    if (!name) {
      newErrors.name = "Name is required";
    } else if (!isValidName(name)) {
      newErrors.name = "Name must be at least 2 characters";
    }

    if (!gender) {
      newErrors.gender = "Please select your gender";
    }

    if (!birthdate) {
      newErrors.birthdate = "Birthdate is required";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleCompleteProfile = async () => {
    if (!validateForm()) return;

    try {
      await updateUser.mutateAsync({
        name,
        bio,
        gender,
        birthdate,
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

  const genderOptions = [
    { label: "Male", value: "male" },
    { label: "Female", value: "female" },
    { label: "Non-binary", value: "non-binary" },
    { label: "Prefer not to say", value: "not-specified" },
  ];

  if (user?.profileCompleted || user?.profileSkipped) {
    return <Redirect href="/" />;
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 50 : 0}
    >
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.title}>Complete Your Profile</Text>
          <Text style={styles.subtitle}>Let others know about you</Text>
        </View>

        <View style={styles.form}>
          <AuthInput
            label="Full Name"
            placeholder="Enter your full name"
            value={name}
            onChangeText={setName}
            error={errors.name}
            icon="person-outline"
          />

          <View style={styles.genderContainer}>
            <Text style={styles.genderLabel}>Gender</Text>
            <View style={styles.genderOptions}>
              {genderOptions.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.genderOption,
                    gender === option.value && styles.selectedGenderOption,
                  ]}
                  onPress={() => setGender(option.value)}
                >
                  <Text
                    style={[
                      styles.genderOptionText,
                      gender === option.value &&
                        styles.selectedGenderOptionText,
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            {errors.gender && (
              <Text style={styles.errorText}>{errors.gender}</Text>
            )}
          </View>

          <AuthInput
            label="Date of Birth"
            placeholder="YYYY-MM-DD"
            value={birthdate}
            onChangeText={setBirthdate}
            error={errors.birthdate}
            icon="calendar-outline"
            keyboardType="numbers-and-punctuation"
          />

          <AuthInput
            label="Bio"
            placeholder="Tell us about yourself..."
            value={bio}
            onChangeText={setBio}
            multiline
            numberOfLines={4}
            style={styles.bioInput}
          />

          <AuthButton
            title="Complete Profile"
            onPress={handleCompleteProfile}
            isLoading={updateUser.isPending}
            disabled={!name || !gender || !birthdate}
          />

          <TouchableOpacity
            style={styles.skipButton}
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
            <Text style={styles.skipButtonText}>Skip for now</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  scrollContent: {
    flexGrow: 1,
    padding: 24,
  },
  header: {
    alignItems: "center",
    marginTop: 40,
    marginBottom: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#333333",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#666666",
  },
  form: {
    marginBottom: 24,
  },
  genderContainer: {
    marginBottom: 16,
  },
  genderLabel: {
    fontSize: 14,
    fontWeight: "500",
    marginBottom: 6,
    color: "#333333",
  },
  genderOptions: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginHorizontal: -4,
  },
  genderOption: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E0E0E0",
    marginHorizontal: 4,
    marginBottom: 8,
  },
  selectedGenderOption: {
    backgroundColor: "#FF6B6B",
    borderColor: "#FF6B6B",
  },
  genderOptionText: {
    color: "#666666",
    fontSize: 14,
  },
  selectedGenderOptionText: {
    color: "#FFFFFF",
    fontWeight: "500",
  },
  bioInput: {
    height: 100,
    textAlignVertical: "top",
    paddingTop: 12,
  },
  skipButton: {
    alignItems: "center",
    padding: 12,
  },
  skipButtonText: {
    color: "#666666",
    fontSize: 14,
  },
  errorText: {
    color: "#FF3B30",
    fontSize: 12,
    marginTop: 4,
  },
});

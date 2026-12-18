import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import AuthButton from "@/components/auth/AuthButton";
import AuthInput from "@/components/auth/AuthInput";
import ChangeEmailForm from "@/components/auth/ChangeEmailForm";
import { ChoiceField } from "@/components/molecules/choice-field";
import {
  getErrorMessages,
  getErrorStatusCode,
} from "@/error-messages";
import { signOut } from "@/helpers/auth";
import { isValidName } from "@/helpers/validation";
import { useUpdateCurrentUser } from "@/hooks/useUpdateCurrentUser";
import { useUserFields } from "@/hooks/useUserFields";

const getProfileEditErrorMessage = getErrorMessages("profileEdit");
const getSignOutErrorMessage = getErrorMessages("signOut");

const PROFILE_FIELDS = [
  "id",
  "email",
  "name",
  "bio",
  "gender",
  "birthdate",
  "location",
  "occupation",
  "education",
  "relationshipGoal",
  "heightCm",
  "interests",
  "profileCompleted",
  "profileSkipped",
] as const;

const GENDER_OPTIONS = [
  { label: "Woman", value: "female" },
  { label: "Man", value: "male" },
  { label: "Non-binary", value: "non-binary" },
  { label: "Prefer not to say", value: "not-specified" },
];

const RELATIONSHIP_OPTIONS = [
  { label: "Long-term relationship", value: "long-term" },
  { label: "Short-term, open to long", value: "short-term-open-long" },
  { label: "Friendship", value: "friendship" },
  { label: "Still figuring it out", value: "figuring-out" },
];

export default function ProfileEditScreen() {
  const router = useRouter();
  const { data: user } = useUserFields(PROFILE_FIELDS);
  const updateUser = useUpdateCurrentUser();
  const initialized = useRef(false);
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [gender, setGender] = useState("");
  const [birthdate, setBirthdate] = useState("");
  const [location, setLocation] = useState("");
  const [occupation, setOccupation] = useState("");
  const [education, setEducation] = useState("");
  const [relationshipGoal, setRelationshipGoal] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [interests, setInterests] = useState("");

  useEffect(() => {
    if (!user || initialized.current) return;

    setName(user.name ?? "");
    setBio(user.bio ?? "");
    setGender(user.gender ?? "");
    setBirthdate(user.birthdate ?? "");
    setLocation(user.location ?? "");
    setOccupation(user.occupation ?? "");
    setEducation(user.education ?? "");
    setRelationshipGoal(user.relationshipGoal ?? "");
    setHeightCm(user.heightCm?.toString() ?? "");
    setInterests(user.interests.join(", "));
    initialized.current = true;
  }, [user]);

  const saveProfile = async () => {
    if (!isValidName(name) || !gender || !birthdate) {
      Alert.alert(
        "Complete the basics",
        "A valid name, gender, and birthdate are required to save your profile.",
      );

      return;
    }

    const parsedHeight = heightCm ? Number(heightCm) : null;
    if (parsedHeight !== null && (
      !Number.isInteger(parsedHeight) || parsedHeight < 120 || parsedHeight > 230
    )) {
      Alert.alert("Check your height", "Height must be between 120 and 230 cm.");

      return;
    }

    const parsedInterests = [...new Set(
      interests.split(",").map((interest) => interest.trim()).filter(Boolean),
    )].slice(0, 10);
    try {
      await updateUser.mutateAsync({
        name,
        bio: bio || null,
        gender: gender || null,
        birthdate: birthdate || null,
        location: location || null,
        occupation: occupation || null,
        education: education || null,
        relationshipGoal: relationshipGoal || null,
        heightCm: parsedHeight,
        interests: parsedInterests,
        profileCompleted: true,
        profileSkipped: false,
      });
      router.back();
    } catch (error) {
      Alert.alert(
        "Could not save profile",
        getProfileEditErrorMessage(getErrorStatusCode(error)),
      );
    }
  };

  if (!user) return null;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.container}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.headerButton}>
            <Ionicons name="chevron-back" size={26} color="#242424" />
          </TouchableOpacity>
          <Text style={styles.title}>Edit profile</Text>
          <View style={styles.headerButton} />
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.sectionTitle}>About you</Text>
          <AuthInput label="Name" value={name} onChangeText={setName} maxLength={100} />
          <AuthInput
            label="Bio"
            value={bio}
            onChangeText={setBio}
            maxLength={500}
            multiline
            numberOfLines={4}
            style={styles.bioInput}
          />
          <ChoiceField label="Gender" options={GENDER_OPTIONS} value={gender} onChange={setGender} />
          <AuthInput
            label="Birthdate"
            placeholder="YYYY-MM-DD"
            value={birthdate}
            onChangeText={setBirthdate}
            maxLength={10}
          />
          <AuthInput label="Location" value={location} onChangeText={setLocation} maxLength={100} />
          <AuthInput
            label="Height (cm)"
            value={heightCm}
            onChangeText={setHeightCm}
            keyboardType="number-pad"
            maxLength={3}
          />

          <Text style={styles.sectionTitle}>Life</Text>
          <AuthInput label="Occupation" value={occupation} onChangeText={setOccupation} maxLength={100} />
          <AuthInput label="Education" value={education} onChangeText={setEducation} maxLength={150} />
          <AuthInput
            label="Interests"
            placeholder="Hiking, music, cooking"
            value={interests}
            onChangeText={setInterests}
          />
          <Text style={styles.helpText}>Separate interests with commas. Add up to 10.</Text>

          <Text style={styles.sectionTitle}>Dating intent</Text>
          <ChoiceField
            label="Looking for"
            options={RELATIONSHIP_OPTIONS}
            value={relationshipGoal}
            onChange={setRelationshipGoal}
          />

          <AuthButton
            title="Save profile"
            isLoading={updateUser.isPending}
            onPress={() => {
              void saveProfile();
            }}
          />
          <Text style={styles.sectionTitle}>Account</Text>
          <Text style={styles.email}>{user.email}</Text>
          {user.email && <ChangeEmailForm userId={user.id} currentEmail={user.email} />}
          <TouchableOpacity
            style={styles.signOutButton}
            onPress={() => {
              void signOut().catch((error) => {
                Alert.alert(
                  "Could not sign out",
                  getSignOutErrorMessage(getErrorStatusCode(error)),
                );
              });
            }}
          >
            <Text style={styles.signOutText}>Sign out</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  container: {
    flex: 1,
  },
  header: {
    alignItems: "center",
    borderBottomColor: "#EEEEEE",
    borderBottomWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerButton: {
    alignItems: "center",
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  title: {
    color: "#242424",
    fontSize: 19,
    fontWeight: "700",
  },
  content: {
    padding: 22,
    paddingBottom: 48,
  },
  sectionTitle: {
    color: "#242424",
    fontSize: 19,
    fontWeight: "700",
    marginBottom: 16,
    marginTop: 12,
  },
  bioInput: {
    height: 92,
    paddingTop: 12,
    textAlignVertical: "top",
  },
  helpText: {
    color: "#777777",
    fontSize: 12,
    marginBottom: 18,
    marginTop: -10,
  },
  email: {
    color: "#5B5B5B",
    marginBottom: 12,
  },
  signOutButton: {
    alignItems: "center",
    padding: 14,
  },
  signOutText: {
    color: "#B42318",
    fontSize: 15,
    fontWeight: "600",
  },
});

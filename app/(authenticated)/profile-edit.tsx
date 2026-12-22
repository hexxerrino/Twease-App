import { Ionicons } from "@expo/vector-icons";
import { useIsFocused, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { memo, useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ScreenSkeleton } from "@/components/atoms/screen-skeleton/ScreenSkeleton";
import AuthButton from "@/components/auth/AuthButton";
import AuthInput from "@/components/auth/AuthInput";
import ChangeEmailForm from "@/components/auth/ChangeEmailForm";
import { BirthdateField } from "@/components/molecules/birthdate-field/BirthdateField";
import { ChoiceField } from "@/components/molecules/choice-field";
import {
  InterestField,
  MAX_INTERESTS,
} from "@/components/molecules/interest-field/InterestField";
import {
  GENDER_OPTIONS,
  RELATIONSHIP_OPTIONS,
} from "@/components/pages/profile/options";
import { profileStyles as styles } from "@/components/pages/profile/styles";
import { palette, paperStyles } from "@/components/palette";
import { getErrorMessages, getErrorStatusCode } from "@/error-messages";
import { signOut } from "@/helpers/auth";
import type { User } from "@/helpers/user";
import { isValidName, normalizeBirthdate } from "@/helpers/validation";
import { useDesktopBoard } from "@/hooks/useDesktopBoard";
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
] as const;

type ProfileUser = Pick<User, (typeof PROFILE_FIELDS)[number]>;

export default function ProfileEditScreen() {
  const router = useRouter();
  const focused = useIsFocused();
  const desktop = useDesktopBoard();
  const leaveEditor = () =>
    router.canGoBack() ? router.back() : router.replace("/");
  const { data: user, isError, isFetching, refetch } = useUserFields(PROFILE_FIELDS);
  const [formReady, setFormReady] = useState(false);

  useEffect(() => {
    // On a cold open, give the screen shell a frame before mounting the inputs.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setFormReady(true));
    });

    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <SafeAreaView style={styles.screen}>
      {focused ? <StatusBar style="dark" /> : null}
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.container}
      >
        {!desktop ? (
          <View style={styles.header}>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={leaveEditor}
              style={styles.backButton}
            >
              <Ionicons name="chevron-back" size={20} color={palette.blue} />
              <Text style={styles.backLabel}>Back</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.intro}>
            <Text accessibilityRole="header" style={paperStyles.heading}>
              Edit profile
            </Text>
            <Text style={styles.subtitle}>
              Add the details you’d like people to discover.
            </Text>
          </View>

          {user && formReady ? (
            <ProfileEditForm key={user.id} user={user} />
          ) : !user && isError && !isFetching ? (
            <View style={[paperStyles.sheet, styles.sheet]}>
              <Text accessibilityLiveRegion="polite" style={styles.subtitle}>
                Couldn’t load your profile.
              </Text>
              <AuthButton title="Try again" variant="outline" onPress={() => void refetch()} />
            </View>
          ) : (
            <ScreenSkeleton label="Loading profile" shape="form" />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

type ProfileDraft = {
  name: string;
  bio: string;
  gender: string;
  birthdate: string;
  location: string;
  occupation: string;
  education: string;
  relationshipGoal: string;
  heightCm: string;
  interests: string[];
};

const ProfileEditForm = memo(function ProfileEditForm({ user }: { user: ProfileUser }) {
  const updateUser = useUpdateCurrentUser();
  // Keep untouched fields in sync with the query while the editor is preloaded.
  const [draft, setDraft] = useState<Partial<ProfileDraft>>({});
  const {
    name = user.name ?? "",
    bio = user.bio ?? "",
    gender = user.gender ?? "",
    birthdate = user.birthdate ?? "",
    location = user.location ?? "",
    occupation = user.occupation ?? "",
    education = user.education ?? "",
    relationshipGoal = user.relationshipGoal ?? "",
    heightCm = user.heightCm?.toString() ?? "",
    interests = user.interests,
  } = draft;
  const [interestDraft, setInterestDraft] = useState("");
  const [errors, setErrors] = useState<{
    name?: string;
    gender?: string;
    birthdate?: string;
    height?: string;
  }>({});

  const changeField = <Field extends keyof ProfileDraft>(field: Field, value: ProfileDraft[Field]) => {
    setDraft((current) => ({ ...current, [field]: value }));
  };

  const saveProfile = async () => {
    const normalizedBirthdate = normalizeBirthdate(birthdate);
    const parsedHeight = heightCm ? Number(heightCm) : null;
    const validHeight =
      parsedHeight === null ||
      (Number.isInteger(parsedHeight) &&
        parsedHeight >= 120 &&
        parsedHeight <= 230);
    const newErrors = {
      name: isValidName(name)
        ? undefined
        : "Enter a name with at least two characters.",
      gender: gender ? undefined : "Choose how to describe your gender.",
      birthdate: normalizedBirthdate
        ? undefined
        : "Enter a valid day, month, and four-digit year.",
      height: validHeight
        ? undefined
        : "Enter a height between 120 and 230 cm.",
    };
    setErrors(newErrors);

    if (
      !normalizedBirthdate ||
      newErrors.name ||
      newErrors.gender ||
      newErrors.height
    )
      return;

    const parsedInterests = [
      ...new Set(
        [...interests, interestDraft]
          .map((interest) => interest.trim())
          .filter(Boolean),
      ),
    ].slice(0, MAX_INTERESTS);
    try {
      await updateUser.mutateAsync({
        name,
        bio: bio || null,
        gender: gender || null,
        birthdate: normalizedBirthdate,
        location: location || null,
        occupation: occupation || null,
        education: education || null,
        relationshipGoal: relationshipGoal || null,
        heightCm: parsedHeight,
        interests: parsedInterests,
        profileCompleted: true,
        profileSkipped: false,
      });

      setDraft((current) => ({
        ...current,
        interests: current.interests === draft.interests ? parsedInterests : current.interests,
        birthdate: current.birthdate === draft.birthdate ? normalizedBirthdate : current.birthdate,
      }));
      setInterestDraft((current) => (current === interestDraft ? "" : current));
    } catch (error) {
      Alert.alert(
        "Could not save profile",
        getProfileEditErrorMessage(getErrorStatusCode(error)),
      );
    }
  };

  return (
    <>
      <View style={[paperStyles.sheet, styles.sheet]}>
        <View
          pointerEvents="none"
          style={[paperStyles.tape, styles.tape]}
        />
        <Text accessibilityRole="header" style={styles.sectionTitle}>
          The basics
        </Text>
        <AuthInput
          label="Display name"
          value={name}
          onChangeText={(value) => changeField("name", value)}
          maxLength={100}
          error={errors.name}
        />
        <ChoiceField
          label="Gender"
          options={GENDER_OPTIONS}
          value={gender}
          onChange={(value) => changeField("gender", value)}
          error={errors.gender}
        />
        <BirthdateField
          value={birthdate}
          onChange={(value) => changeField("birthdate", value)}
          error={errors.birthdate}
        />
        <AuthInput
          label="City · optional"
          placeholder="Where you’re based"
          value={location}
          onChangeText={(value) => changeField("location", value)}
          maxLength={100}
        />
        <AuthInput
          label="Height in cm · optional"
          value={heightCm}
          onChangeText={(text) => changeField("heightCm", text.replace(/[^0-9]/g, ""))}
          keyboardType="number-pad"
          maxLength={3}
          error={errors.height}
        />
      </View>

      <View style={[paperStyles.sheet, styles.sheet]}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>
          What you’re looking for
        </Text>
        <ChoiceField
          label="Dating intent · optional"
          options={RELATIONSHIP_OPTIONS}
          value={relationshipGoal}
          onChange={(value) =>
            changeField("relationshipGoal", value === relationshipGoal ? "" : value)
          }
        />
      </View>

      <View style={[paperStyles.sheet, styles.sheet]}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>
          Conversation starters
        </Text>
        <AuthInput
          label="A little about you · optional"
          placeholder="What could you talk about for hours?"
          value={bio}
          onChangeText={(value) => changeField("bio", value)}
          maxLength={500}
          multiline
          numberOfLines={4}
          style={styles.bio}
        />
        <InterestField
          interests={interests}
          draft={interestDraft}
          onChange={(value) => changeField("interests", value)}
          onChangeDraft={setInterestDraft}
        />
        <AuthInput
          label="Occupation · optional"
          value={occupation}
          onChangeText={(value) => changeField("occupation", value)}
          maxLength={100}
        />
        <AuthInput
          label="Education · optional"
          value={education}
          onChangeText={(value) => changeField("education", value)}
          maxLength={150}
        />
      </View>

      <AuthButton
        title="Save profile"
        isLoading={updateUser.isPending}
        onPress={() => {
          updateUser.reset();
          void saveProfile();
        }}
      />
      {updateUser.isSuccess ? (
        <Text accessibilityLiveRegion="polite" style={styles.subtitle}>
          Profile saved.
        </Text>
      ) : null}

      <View style={[paperStyles.sheet, styles.sheet]}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>
          Account
        </Text>
        <Text style={styles.email}>{user.email}</Text>
        {user.email && (
          <ProfileEmailSettings userId={user.id} currentEmail={user.email} />
        )}
        <TouchableOpacity
          accessibilityRole="button"
          style={styles.textButton}
          onPress={() => {
            void signOut().catch((error) => {
              Alert.alert(
                "Could not sign out",
                getSignOutErrorMessage(getErrorStatusCode(error)),
              );
            });
          }}
        >
          <Text style={[styles.textAction, styles.signOut]}>Sign out</Text>
        </TouchableOpacity>
      </View>
    </>
  );
});

function ProfileEmailSettings({ userId, currentEmail }: { userId: string; currentEmail: string }) {
  const focused = useIsFocused();

  return focused ? <ChangeEmailForm userId={userId} currentEmail={currentEmail} /> : null;
}

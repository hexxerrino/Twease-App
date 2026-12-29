import { Redirect, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ScreenSkeleton } from "@/components/atoms/screen-skeleton/ScreenSkeleton";
import AuthButton from "@/components/auth/AuthButton";
import AuthInput from "@/components/auth/AuthInput";
import { BirthdateField } from "@/components/molecules/birthdate-field/BirthdateField";
import { ChoiceField } from "@/components/molecules/choice-field";
import { FormScrollView } from "@/components/molecules/form-scroll-view/FormScrollView";
import { palette, paperStyles } from "@/components/palette";
import { GENDER_OPTIONS } from "@/components/pages/profile/options";
import { ProfileSetupSignOut } from "@/components/pages/profile/ProfileSetupSignOut";
import { profileStyles as styles } from "@/components/pages/profile/styles";
import { getErrorMessages, getErrorStatusCode } from "@/error-messages";
import type { User } from "@/helpers/user";
import { isValidName, normalizeBirthdate } from "@/helpers/validation";
import { useProfileGallery } from "@/hooks/useProfileGallery";
import { useUpdateCurrentUser } from "@/hooks/useUpdateCurrentUser";
import { useUserFields } from "@/hooks/useUserFields";

const PROFILE_FIELDS = ["id", "profileCompleted", "name", "gender", "birthdate", "bio"] as const;
const getProfileSetupErrorMessage = getErrorMessages("profileSetup");
type SetupUser = Pick<User, (typeof PROFILE_FIELDS)[number]>;

export default function ProfileSetupDetailsScreen() {
  const router = useRouter();
  const { data: user } = useUserFields(PROFILE_FIELDS);
  const gallery = useProfileGallery(user?.profileCompleted ? undefined : user?.id);
  const backToPhotos = () => router.dismissTo("/profile-setup");

  if (user?.profileCompleted) return <Redirect href="/" />;
  if (gallery.data?.images.length === 0) return <Redirect href="/profile-setup" />;

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <FormScrollView contentContainerStyle={styles.content}>
        <View style={styles.intro}>
          <Text style={styles.subtitle}>Step 2 of 2</Text>
          <Text accessibilityRole="header" style={paperStyles.heading}>Add your details</Text>
          <Text style={styles.subtitle}>Enter your display name, gender, and birthdate to complete your profile.</Text>
        </View>

        {user && gallery.data ? (
          <ProfileDetailsForm
            key={user.id}
            user={user}
            backToPhotos={backToPhotos}
            onPhotoRequired={() => {
              void gallery.refetch();
              backToPhotos();
            }}
          />
        ) : gallery.isError ? (
          <View style={[paperStyles.sheet, styles.sheet]}>
            <Text accessibilityRole="alert" style={styles.subtitle}>Couldn’t load your profile photos.</Text>
            <AuthButton title="Try again" variant="outline" onPress={() => void gallery.refetch()} />
            <AuthButton title="Back to photos" variant="outline" onPress={backToPhotos} />
          </View>
        ) : <ScreenSkeleton label="Checking your photos" shape="form" />}
        <ProfileSetupSignOut />
      </FormScrollView>
    </SafeAreaView>
  );
}

function ProfileDetailsForm({ user, backToPhotos, onPhotoRequired }: {
  user: SetupUser;
  backToPhotos: () => void;
  onPhotoRequired: () => void;
}) {
  const updateUser = useUpdateCurrentUser();
  const [name, setName] = useState(user.name ?? "");
  const [gender, setGender] = useState(user.gender ?? "");
  const [birthdate, setBirthdate] = useState(user.birthdate ?? "");
  const [bio, setBio] = useState(user.bio ?? "");
  const [errors, setErrors] = useState<{ name?: string; gender?: string; birthdate?: string }>({});
  const [submitError, setSubmitError] = useState<string>();

  const completeProfile = async () => {
    const normalizedBirthdate = normalizeBirthdate(birthdate);
    const newErrors = {
      name: isValidName(name) ? undefined : "Enter a name with at least two characters.",
      gender: gender ? undefined : "Choose how to describe your gender.",
      birthdate: normalizedBirthdate ? undefined : "Enter a valid day, month, and four-digit year.",
    };
    setErrors(newErrors);
    setSubmitError(undefined);

    if (!normalizedBirthdate || newErrors.name || newErrors.gender) return;

    try {
      await updateUser.mutateAsync({
        name,
        gender,
        birthdate: normalizedBirthdate,
        bio: bio.trim() || null,
        profileCompleted: true,
      });
    } catch (error) {
      const status = getErrorStatusCode(error);
      if (status === 409) {
        onPhotoRequired();

        return;
      }

      setSubmitError(getProfileSetupErrorMessage(status));
    }
  };

  return (
    <View style={[paperStyles.sheet, styles.sheet]}>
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
      {submitError && <Text accessibilityRole="alert" style={[styles.subtitle, { color: palette.red }]}>{submitError}</Text>}
      <AuthButton title="Complete profile" onPress={() => void completeProfile()} isLoading={updateUser.isPending} />
      <TouchableOpacity
        accessibilityRole="button"
        disabled={updateUser.isPending}
        style={styles.textButton}
        onPress={backToPhotos}
      >
        <Text style={styles.textAction}>Back to photos</Text>
      </TouchableOpacity>
    </View>
  );
}

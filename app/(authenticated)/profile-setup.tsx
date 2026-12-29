import { Redirect, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ScreenSkeleton } from "@/components/atoms/screen-skeleton/ScreenSkeleton";
import { FormScrollView } from "@/components/molecules/form-scroll-view/FormScrollView";
import { paperStyles } from "@/components/palette";
import { ProfilePhotos } from "@/components/pages/profile/ProfilePhotos";
import { ProfileSetupSignOut } from "@/components/pages/profile/ProfileSetupSignOut";
import { profileStyles as styles } from "@/components/pages/profile/styles";
import { useUserFields } from "@/hooks/useUserFields";

export default function ProfileSetupScreen() {
  const router = useRouter();
  const { data: user } = useUserFields(["id", "profileCompleted"]);
  if (user?.profileCompleted) return <Redirect href="/" />;

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <FormScrollView contentContainerStyle={styles.content}>
        <View style={styles.intro}>
          <Text style={styles.subtitle}>Step 1 of 2</Text>
          <Text accessibilityRole="header" style={paperStyles.heading}>Add profile photos</Text>
          <Text style={styles.subtitle}>Upload at least one photo to continue.</Text>
        </View>

        {user ? (
          <ProfilePhotos
            key={user.id}
            userId={user.id}
            onContinue={() => router.push("/profile-setup-details")}
          />
        ) : <ScreenSkeleton label="Loading your profile" shape="form" />}
        <ProfileSetupSignOut />
      </FormScrollView>
    </SafeAreaView>
  );
}

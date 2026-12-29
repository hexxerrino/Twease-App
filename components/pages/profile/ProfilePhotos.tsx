import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useIsFocused } from "expo-router";
import { useRef, useState } from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from "react-native";

import AuthButton from "@/components/auth/AuthButton";
import { palette, paperStyles } from "@/components/palette";
import { profileStyles } from "@/components/pages/profile/styles";
import { prepareProfilePhoto } from "@/helpers/prepare-profile-photo";
import {
  deleteProfilePhoto,
  fetchProfilePhoto,
  moveProfilePhoto,
  ProfilePhotoError,
  uploadProfilePhoto,
} from "@/helpers/profile-photos";
import type { User } from "@/helpers/user";
import { profileGalleryKey, useProfileGallery } from "@/hooks/useProfileGallery";
import { ME } from "@/lib/query-client";

type PhotoAction =
  | { type: "upload"; asset: ImagePicker.ImagePickerAsset }
  | { type: "move"; imageKey: string; position: number }
  | { type: "delete"; imageKey: string };

type PhotoSource = "library" | "camera";

const actionErrors = {
  upload: "Couldn’t upload that photo. Try again.",
  move: "Couldn’t move that photo. Try again.",
  delete: "Couldn’t remove that photo. Try again.",
};

const previewKey = (userId: string, imageKey: string) => [...profileGalleryKey(userId), "content", imageKey] as const;

export function ProfilePhotos({ userId, onContinue }: { userId: string; onContinue?: () => void }) {
  const focused = useIsFocused();
  const client = useQueryClient();
  const queryKey = profileGalleryKey(userId);
  const gallery = useProfileGallery(userId);
  const [photoSource, setPhotoSource] = useState<PhotoSource>();
  const pickerOpen = useRef(false);
  const [confirmRemoval, setConfirmRemoval] = useState<string>();
  const [errorMessage, setErrorMessage] = useState<string>();

  const isCurrentUser = () => client.getQueryData<User>(ME)?.id === userId;
  const action = useMutation({
    mutationFn: async (operation: PhotoAction) => {
      if (operation.type === "upload") {
        const { body, contentType } = await prepareProfilePhoto(operation.asset);
        if (isCurrentUser()) await uploadProfilePhoto(body, contentType);

        return;
      }

      if (!isCurrentUser()) return;

      if (operation.type === "move") {
        await moveProfilePhoto(operation.imageKey, operation.position);
      } else {
        await deleteProfilePhoto(operation.imageKey);
      }
    },
    onError: (error, operation) => {
      setErrorMessage(error instanceof ProfilePhotoError ? error.message : actionErrors[operation.type]);
    },
    onSettled: async (_result, error, operation) => {
      if (!isCurrentUser()) return;

      await client.invalidateQueries({ queryKey, exact: true });

      if (operation.type === "delete" && !error) {
        client.removeQueries({ queryKey: previewKey(userId, operation.imageKey), exact: true });
      }
    },
  });
  const photos = gallery.data?.images ?? [];
  const busy = photoSource !== undefined || action.isPending;
  const uploading = action.isPending && action.variables?.type === "upload";
  const addDisabled = busy || photos.length >= (gallery.data?.maxImages ?? 0);

  const perform = (operation: PhotoAction) => {
    setErrorMessage(undefined);
    setConfirmRemoval(undefined);
    action.mutate(operation);
  };

  const selectPhoto = async (source: PhotoSource) => {
    if (pickerOpen.current || busy) return;

    pickerOpen.current = true;
    setPhotoSource(source);
    setErrorMessage(undefined);

    const fromCamera = source === "camera";
    try {
      if (fromCamera && Platform.OS !== "web") {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          setErrorMessage(permission.canAskAgain
            ? "Allow camera access to take a profile photo."
            : "Enable camera access for Twease in Settings to take a profile photo.");

          return;
        }
      }

      const selected = fromCamera
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ["images"] })
        : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ["images"],
          preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
        });
      if (selected.canceled) return;

      const asset = selected.assets[0];
      if (!asset) return;

      try {
        if (isCurrentUser()) {
          setConfirmRemoval(undefined);
          await action.mutateAsync({ type: "upload", asset }).catch(() => undefined);
        }
      } finally {
        if (Platform.OS === "web" && asset.uri.startsWith("blob:")) {
          URL.revokeObjectURL(asset.uri);
        }
      }
    } catch {
      setErrorMessage(fromCamera
        ? "Couldn’t open the camera. You can choose a photo from your library."
        : "Couldn’t open that photo. Try a JPEG, PNG, or WebP image.");
    } finally {
      pickerOpen.current = false;
      setPhotoSource(undefined);
    }
  };

  return (
    <View style={[paperStyles.sheet, profileStyles.sheet]}>
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={[profileStyles.sectionTitle, styles.title]}>Photos</Text>
        {gallery.data && (
          <Text style={styles.count}>{photos.length} of {gallery.data.maxImages}</Text>
        )}
      </View>

      {gallery.data ? (
        <>
          {photos.length > 0 && (
            <View style={styles.grid}>
              {photos.map(({ imageKey }, index) => {
                const previous = photos[index - 1];
                const next = photos[index + 1];
                const photoNumber = index + 1;

                return (
                  <View key={imageKey} style={styles.card}>
                    <PhotoPreview userId={userId} imageKey={imageKey} photoNumber={photoNumber} focused={focused} />
                    <View style={styles.actions}>
                      <PhotoButton icon="chevron-back" label={`Move photo ${photoNumber} earlier`} disabled={busy || !previous}
                        onPress={() => perform({ type: "move", imageKey, position: previous.position })} />
                      <PhotoButton icon="chevron-forward" label={`Move photo ${photoNumber} later`} disabled={busy || !next}
                        onPress={() => perform({ type: "move", imageKey, position: next.position })} />
                      <PhotoButton icon="trash-outline" label={`Remove photo ${photoNumber}`} disabled={busy}
                        onPress={() => setConfirmRemoval(imageKey)} />
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          {confirmRemoval && (
            <>
              <Text style={profileStyles.subtitle}>Remove this photo from your profile?</Text>
              <View style={styles.confirmActions}>
                <AuthButton title="Cancel" variant="outline" onPress={() => setConfirmRemoval(undefined)} />
                <AuthButton title="Remove photo" onPress={() => perform({ type: "delete", imageKey: confirmRemoval })} />
              </View>
            </>
          )}

          <View style={styles.photoSources}>
            <AuthButton
              title="Choose photo"
              variant="outline"
              style={styles.sourceButton}
              disabled={addDisabled}
              isLoading={uploading && photoSource === "library"}
              onPress={() => void selectPhoto("library")}
            />
            <AuthButton
              title="Take photo"
              variant="outline"
              style={styles.sourceButton}
              disabled={addDisabled}
              isLoading={uploading && photoSource === "camera"}
              onPress={() => void selectPhoto("camera")}
            />
          </View>
          <Text style={styles.count}>Photo changes save automatically.</Text>
        </>
      ) : gallery.isError ? null : (
        <ActivityIndicator accessibilityLabel="Loading photos" color={palette.blue} />
      )}

      {gallery.isError && (
        <>
          <Text accessibilityRole="alert" style={styles.error}>Couldn’t load your photos.</Text>
          <AuthButton title="Try again" variant="outline" disabled={busy}
            isLoading={gallery.isFetching} onPress={() => void gallery.refetch()} />
        </>
      )}
      {errorMessage && <Text accessibilityRole="alert" style={styles.error}>{errorMessage}</Text>}
      {onContinue && (
        <AuthButton title="Continue" disabled={busy || photos.length === 0} onPress={onContinue} />
      )}
    </View>
  );
}

function PhotoPreview({ userId, imageKey, photoNumber, focused }: {
  userId: string;
  imageKey: string;
  photoNumber: number;
  focused: boolean;
}) {
  const preview = useQuery({
    queryKey: previewKey(userId, imageKey),
    queryFn: ({ signal }) => fetchProfilePhoto(userId, imageKey, signal),
    enabled: focused,
    staleTime: Infinity,
  });

  if (preview.data) {
    return <Image source={{ uri: preview.data }} style={styles.preview} contentFit="cover"
      cachePolicy="none" accessible accessibilityLabel={`Profile photo ${photoNumber}`} />;
  }

  if (preview.isError) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={`Reload photo ${photoNumber}`}
        style={[styles.preview, styles.placeholder]} onPress={() => void preview.refetch()}>
        <Text style={styles.count}>Reload photo</Text>
      </Pressable>
    );
  }

  return (
    <View style={[styles.preview, styles.placeholder]}>
      <ActivityIndicator accessibilityLabel={`Loading photo ${photoNumber}`} color={palette.blue} />
    </View>
  );
}

function PhotoButton({ icon, label, disabled, onPress }: {
  icon: "chevron-back" | "chevron-forward" | "trash-outline";
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }}
      disabled={disabled} onPress={onPress} style={[styles.iconButton, disabled && styles.disabled]}>
      <Ionicons name={icon} size={20} color={icon === "trash-outline" ? palette.red : palette.blue} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  heading: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginBottom: 14 },
  title: { marginBottom: 0 },
  count: { color: palette.muted, fontSize: 13 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 12 },
  card: { width: "48%", overflow: "hidden", borderWidth: 1, borderColor: palette.line, borderRadius: 4, backgroundColor: palette.field },
  preview: { width: "100%", aspectRatio: 4 / 5, backgroundColor: palette.canvas },
  placeholder: { alignItems: "center", justifyContent: "center" },
  actions: { flexDirection: "row", justifyContent: "space-between" },
  iconButton: { flex: 1, minHeight: 44, alignItems: "center", justifyContent: "center" },
  disabled: { opacity: 0.4 },
  photoSources: { flexDirection: "row", flexWrap: "wrap", columnGap: 8 },
  sourceButton: { flexGrow: 1, paddingHorizontal: 14 },
  confirmActions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  error: { color: palette.red, marginTop: 10 },
});

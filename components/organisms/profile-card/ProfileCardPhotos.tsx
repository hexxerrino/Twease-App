import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { palette } from "@/components/palette";
import type { DeckProfile } from "@/helpers/discovery";
import { fetchProfilePhoto } from "@/helpers/profile-photos";

import { styles } from "./styles";

const ACCENT_COLORS = [palette.redWash, palette.blueWash, "#E4DDC1", "#ECD2AA"];

function CardPhoto({ userId, imageKey, label, selected }: {
  userId: string;
  imageKey: string;
  label: string;
  selected: boolean;
}) {
  const [source, setSource] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void fetchProfilePhoto(userId, imageKey, controller.signal).then((uri) => {
      if (!controller.signal.aborted) setSource(uri);
    }).catch(() => {
      // The card shows its initials artwork when the image is unavailable.
    });

    return () => controller.abort();
  }, [imageKey, userId]);

  if (!source) return null;

  return (
    <Image
      accessibilityLabel={label}
      accessible={selected}
      aria-hidden={!selected}
      cachePolicy="none"
      contentFit="cover"
      importantForAccessibility={selected ? "auto" : "no-hide-descendants"}
      loading="eager"
      onError={() => setSource(null)}
      source={source}
      style={[StyleSheet.absoluteFill, !selected && styles.hiddenPhoto]}
    />
  );
}

export function ProfileCardPhotos({ profile }: { profile: DeckProfile }) {
  const [photoIndex, setPhotoIndex] = useState(0);
  const photoKeys = profile.photoKeys ?? [];
  const index = Math.min(photoIndex, Math.max(0, photoKeys.length - 1));
  const accentIndex = [...profile.id].reduce((total, character) => total + character.charCodeAt(0), 0);

  return (
    <View style={[
      styles.hero,
      photoKeys.length ? styles.photoHero : styles.emptyHero,
      { backgroundColor: ACCENT_COLORS[accentIndex % ACCENT_COLORS.length] },
    ]}>
      <View aria-hidden importantForAccessibility="no-hide-descendants" style={styles.heroArtwork}>
        <View style={styles.paint} />
        <View style={styles.photoCorner} />
        <View style={[styles.photoCorner, styles.bottomCorner]} />
        <Text style={styles.initials}>{[...profile.name.trim()][0]?.toLocaleUpperCase()}</Text>
        <View style={styles.postmark}>
          <Ionicons name="heart-outline" size={27} color={palette.red} />
        </View>
        <View style={styles.postmarkLines}>
          <View style={styles.postmarkLine} />
          <View style={styles.postmarkLine} />
          <View style={styles.postmarkLine} />
        </View>
      </View>
      {/* Keep each image mounted so selecting it can reuse the loaded view. */}
      {photoKeys.map((imageKey, position) => (
        <CardPhoto
          key={imageKey}
          imageKey={imageKey}
          label={`${profile.name}, photo ${position + 1} of ${photoKeys.length}`}
          selected={position === index}
          userId={profile.id}
        />
      ))}
      {photoKeys.length > 1 ? (
        <View pointerEvents="box-none" style={styles.photoControls}>
          <Pressable
            accessibilityLabel="Previous photo"
            accessibilityRole="button"
            disabled={index === 0}
            onPress={() => setPhotoIndex(index - 1)}
            style={[styles.photoButton, index === 0 && styles.hiddenPhotoButton]}
          >
            <Ionicons name="chevron-back" size={22} color={palette.field} />
          </Pressable>
          <Text style={styles.photoCount}>{index + 1} / {photoKeys.length}</Text>
          <Pressable
            accessibilityLabel="Next photo"
            accessibilityRole="button"
            disabled={index === photoKeys.length - 1}
            onPress={() => setPhotoIndex(index + 1)}
            style={[styles.photoButton, index === photoKeys.length - 1 && styles.hiddenPhotoButton]}
          >
            <Ionicons name="chevron-forward" size={22} color={palette.field} />
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

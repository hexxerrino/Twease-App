import { useIsFocused } from "expo-router";
import type { PropsWithChildren } from "react";
import { Platform, StyleSheet, View } from "react-native";

import { type Artwork, PageArtwork } from "@/components/atoms/page-artwork/PageArtwork";
import { useDesktopBoard } from "@/hooks/useDesktopBoard";

export function TabScene({ artwork, children }: PropsWithChildren<{ artwork: Artwork }>) {
  const focused = useIsFocused();
  const desktop = useDesktopBoard();
  const hidden = Platform.OS === "web" && !focused;

  // Hide inactive web tabs while preserving their state.
  return (
    <View aria-hidden={hidden} style={[styles.scene, hidden && styles.hidden]}>
      {desktop ? <PageArtwork artwork={artwork} /> : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { flex: 1 },
  hidden: { display: "none" },
});

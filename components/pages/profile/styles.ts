import { StyleSheet } from "react-native";

import { editorial, palette } from "@/components/palette";

export const profileStyles = StyleSheet.create({
  screen: { flex: 1 },
  container: { flex: 1 },
  content: {
    width: "100%",
    maxWidth: 620,
    alignSelf: "center",
    paddingHorizontal: 18,
    paddingTop: 24,
    paddingBottom: 44,
    gap: 18,
  },
  header: {
    width: "100%",
    maxWidth: 620,
    alignSelf: "center",
    paddingHorizontal: 18,
    paddingVertical: 6,
  },
  backButton: {
    alignSelf: "flex-start",
    alignItems: "center",
    flexDirection: "row",
    gap: 4,
    minHeight: 44,
    paddingRight: 12,
  },
  backLabel: { color: palette.blue, fontWeight: "700" },
  intro: { gap: 7, paddingHorizontal: 4, paddingBottom: 8 },
  subtitle: { color: palette.muted, fontSize: 15, lineHeight: 22 },
  sheet: { padding: 18, paddingTop: 21 },
  tape: { right: 24 },
  sectionTitle: {
    color: palette.blue,
    fontFamily: editorial,
    fontSize: 24,
    marginBottom: 14,
  },
  bio: { minHeight: 100, paddingTop: 12, textAlignVertical: "top" },
  email: { color: palette.muted, marginBottom: 12 },
  textButton: { alignItems: "center", justifyContent: "center", minHeight: 46, padding: 10 },
  textAction: { color: palette.blue, fontSize: 15, fontWeight: "700" },
  signOut: { color: palette.red },
});

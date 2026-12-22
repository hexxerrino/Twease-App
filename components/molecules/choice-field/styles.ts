import { StyleSheet } from "react-native";

import { palette } from "@/components/palette";

export const styles = StyleSheet.create({
  container: { marginBottom: 16 },
  label: { color: palette.ink, fontSize: 14, fontWeight: "700", marginBottom: 8 },
  choices: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  choice: {
    alignItems: "center",
    borderColor: palette.outline,
    borderRadius: 4,
    borderWidth: 1,
    flexDirection: "row",
    gap: 5,
    minHeight: 44,
    maxWidth: "100%",
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  selectedChoice: { backgroundColor: palette.blueWash, borderColor: palette.blue },
  choiceText: { color: palette.ink, flexShrink: 1, fontSize: 14 },
  selectedChoiceText: { color: palette.blue, fontWeight: "700" },
  error: { color: palette.red, fontSize: 13, marginTop: 6 },
});

import { StyleSheet } from "react-native";

import { editorial, palette } from "@/components/palette";

export const styles = StyleSheet.create({
  container: { flex: 1 },
  page: { flex: 1, width: "100%", maxWidth: 644, alignSelf: "center", paddingHorizontal: 20, paddingTop: 16 },
  title: { color: palette.ink, fontFamily: editorial, fontSize: 36, marginBottom: 15 },
  sections: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 },
  section: {
    borderRadius: 4,
    borderWidth: 1,
    borderColor: palette.outline,
    backgroundColor: palette.paper,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  selected: { backgroundColor: palette.blueWash, borderColor: palette.blue },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    marginVertical: 5,
    minHeight: 62,
    padding: 12,
  },
  initial: {
    backgroundColor: palette.redWash,
    borderRadius: 3,
    width: 39,
    height: 39,
    alignItems: "center",
    justifyContent: "center",
    transform: [{ rotate: "-5deg" }],
  },
  initialText: { color: palette.red, fontFamily: editorial, fontSize: 21 },
  rowContent: { flex: 1, paddingRight: 7 },
  label: { color: palette.ink, fontSize: 16, fontWeight: "700" },
  detail: { color: palette.muted, marginTop: 4 },
  newLabel: { color: palette.red, fontWeight: "700" },
  message: { color: palette.muted, paddingVertical: 16, paddingHorizontal: 12 },
});

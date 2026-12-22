import { StyleSheet } from "react-native";

import { palette } from "@/components/palette";

export const styles = StyleSheet.create({
  field: { gap: 8, marginBottom: 16 },
  hint: { color: palette.muted, fontSize: 13, lineHeight: 18 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  chip: {
    alignItems: "center",
    borderColor: palette.outline,
    borderRadius: 4,
    borderStyle: "dashed",
    borderWidth: 1,
    flexDirection: "row",
    gap: 5,
    maxWidth: "100%",
    minHeight: 44,
    paddingHorizontal: 10,
  },
  added: { backgroundColor: palette.blueWash, borderStyle: "solid" },
  chipText: { color: palette.blue, flexShrink: 1 },
  inputRow: { flexDirection: "row", gap: 8 },
  input: { flex: 1, minWidth: 0 },
  addButton: {
    alignItems: "center",
    backgroundColor: palette.blue,
    borderRadius: 4,
    justifyContent: "center",
    minWidth: 52,
    paddingHorizontal: 12,
  },
  addButtonText: { color: palette.field, fontWeight: "700" },
  disabled: { opacity: 0.6 },
});

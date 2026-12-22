import { StyleSheet } from "react-native";

import { palette } from "@/components/palette";

export const styles = StyleSheet.create({
  content: {
    padding: 20,
  },
  label: {
    color: palette.ink,
    fontSize: 15,
    fontWeight: "700",
    marginTop: 4,
  },
  hint: {
    color: palette.muted,
    fontSize: 12,
    marginTop: 4,
  },
  options: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 22,
    marginTop: 10,
  },
  option: {
    borderColor: palette.outline,
    borderRadius: 4,
    minHeight: 44,
    justifyContent: "center",
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  selectedOption: {
    backgroundColor: palette.red,
    borderColor: palette.red,
  },
  optionText: {
    color: palette.ink,
  },
  selectedOptionText: {
    color: palette.paper,
    fontWeight: "700",
  },
  errorText: {
    color: palette.red,
    lineHeight: 19,
    marginBottom: 4,
  },
  saveButton: {
    alignItems: "center",
    backgroundColor: palette.red,
    margin: 20,
    marginTop: 0,
    borderRadius: 4,
    paddingVertical: 13,
  },
  disabledButton: {
    opacity: 0.55,
  },
  saveButtonText: {
    color: palette.paper,
    fontWeight: "800",
  },
  savedText: {
    color: palette.blue,
    fontWeight: "700",
    marginHorizontal: 20,
    marginBottom: 18,
  },
});

import { StyleSheet } from "react-native";

import { palette } from "@/components/palette";

export const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    borderRadius: 4,
    borderWidth: 1,
    flexDirection: "row",
    gap: 7,
    minHeight: 48,
    minWidth: 108,
    paddingHorizontal: 16,
    justifyContent: "center",
    boxShadow: "2px 3px 0px #63402a22",
  },
  pass: { backgroundColor: palette.paper, borderColor: palette.blue },
  like: { backgroundColor: palette.red, borderColor: palette.red },
  label: { fontWeight: "700", fontSize: 15 },
});

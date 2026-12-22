import { StyleSheet } from "react-native";

import { palette } from "@/components/palette";

export const styles = StyleSheet.create({
  container: { marginBottom: 22, gap: 5 },
  hint: { color: palette.muted, fontSize: 13 },
  gestureArea: { height: 44, justifyContent: "center" },
  track: { height: 6, borderRadius: 3, backgroundColor: palette.line },
  selection: { position: "absolute", backgroundColor: palette.red, borderRadius: 3, height: 6 },
  handle: {
    position: "absolute",
    top: -8,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: palette.red,
    backgroundColor: palette.paper,
    boxShadow: "0px 2px 0px #63402a33",
  },
  values: { flexDirection: "row", justifyContent: "space-between", gap: 10 },
  value: { gap: 4, flexBasis: 105 },
  input: { fontVariant: ["tabular-nums"] },
});

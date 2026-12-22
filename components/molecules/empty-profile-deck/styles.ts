import { StyleSheet } from "react-native";

import { editorial, palette } from "@/components/palette";

export const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    backgroundColor: palette.paper,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: palette.line,
    flex: 1,
    justifyContent: "center",
    padding: 30,
  },
  title: {
    color: palette.ink,
    fontSize: 23,
    fontFamily: editorial,
    marginTop: 14,
    textAlign: "center",
  },
  text: {
    color: palette.muted,
    marginTop: 8,
    textAlign: "center",
  },
});

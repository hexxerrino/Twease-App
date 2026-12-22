import { StyleSheet } from "react-native";

import { palette } from "@/components/palette";

export const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  deck: {
    flex: 1,
    marginHorizontal: 18,
    marginTop: 4,
  },
  backing: {
    backgroundColor: palette.mustard,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 4,
    position: "absolute",
    inset: 3,
    transform: [{ rotate: "-1.4deg" }],
  },
  centered: {
    backgroundColor: palette.paper,
    borderColor: palette.line,
    borderWidth: 1,
    borderRadius: 4,
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    padding: 32,
  },
  stateTitle: {
    color: palette.ink,
    fontSize: 18,
    fontWeight: "700",
    marginTop: 14,
    textAlign: "center",
  },
  stateText: {
    color: palette.muted,
    lineHeight: 20,
    marginTop: 8,
    textAlign: "center",
  },
  retryButton: {
    backgroundColor: palette.red,
    borderRadius: 4,
    marginTop: 18,
    paddingHorizontal: 22,
    paddingVertical: 11,
  },
  retryButtonText: {
    color: palette.field,
    fontWeight: "700",
  },
  actions: {
    flexDirection: "row",
    gap: 16,
    justifyContent: "center",
    paddingVertical: 15,
  },
});

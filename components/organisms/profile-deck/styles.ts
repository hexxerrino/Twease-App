import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  deck: {
    flex: 1,
    marginHorizontal: 18,
    marginTop: 4,
  },
  centered: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    padding: 32,
  },
  stateTitle: {
    color: "#333333",
    fontSize: 18,
    fontWeight: "700",
    marginTop: 14,
    textAlign: "center",
  },
  stateText: {
    color: "#6E6E76",
    lineHeight: 20,
    marginTop: 8,
    textAlign: "center",
  },
  retryButton: {
    backgroundColor: "#FF5B67",
    borderRadius: 20,
    marginTop: 18,
    paddingHorizontal: 22,
    paddingVertical: 11,
  },
  retryButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  actions: {
    flexDirection: "row",
    gap: 28,
    justifyContent: "center",
    paddingVertical: 15,
  },
});

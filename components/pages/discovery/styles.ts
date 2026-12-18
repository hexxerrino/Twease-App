import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  container: {
    backgroundColor: "#F8F8FA",
    flex: 1,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  logo: {
    color: "#FF5B67",
    fontSize: 26,
    fontWeight: "800",
  },
  headerActions: {
    flexDirection: "row",
    gap: 10,
  },
  headerButton: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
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
});

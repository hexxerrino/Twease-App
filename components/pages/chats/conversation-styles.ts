import { StyleSheet } from "react-native";

export const conversationStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFFFF" },
  message: { color: "#625E67", padding: 16, textAlign: "center" },
  error: {
    alignItems: "center",
    backgroundColor: "#FFE8EB",
    flexDirection: "row",
    gap: 12,
    padding: 12,
  },
  errorText: { color: "#64232B", flex: 1 },
  action: { color: "#9B2934", fontWeight: "700" },
});

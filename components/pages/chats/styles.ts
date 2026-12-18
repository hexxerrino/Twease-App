import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFFFF", padding: 24, paddingTop: 52 },
  title: { color: "#25232A", fontSize: 28, fontWeight: "800", marginBottom: 20 },
  sections: { flexDirection: "row", gap: 8, marginBottom: 16 },
  section: { borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
  selected: { backgroundColor: "#FFE8EB" },
  row: {
    alignItems: "center",
    borderBottomColor: "#EAE8EC",
    borderBottomWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 14,
  },
  rowContent: { flex: 1, paddingRight: 12 },
  label: { color: "#25232A", fontSize: 16, fontWeight: "700" },
  detail: { color: "#625E67", marginTop: 4 },
  newLabel: { color: "#9B2934", fontWeight: "700" },
  message: { color: "#625E67", paddingVertical: 16 },
});

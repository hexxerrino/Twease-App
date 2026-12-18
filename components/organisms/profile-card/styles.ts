import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  container: {
    bottom: 0,
    elevation: 2,
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
    zIndex: 2,
  },
  underlayContainer: {
    elevation: 0,
    zIndex: 0,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    elevation: 4,
    flex: 1,
    overflow: "hidden",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
  },
  underlayCard: {
    elevation: 0,
    shadowOpacity: 0,
  },
  decisionLabel: {
    borderRadius: 8,
    borderWidth: 4,
    paddingHorizontal: 11,
    paddingVertical: 5,
    position: "absolute",
    top: 30,
    zIndex: 2,
  },
  likeLabel: {
    borderColor: "#35B67A",
    left: 24,
    transform: [{ rotate: "-10deg" }],
  },
  passLabel: {
    borderColor: "#FF5B67",
    right: 24,
    transform: [{ rotate: "10deg" }],
  },
  likeLabelText: {
    color: "#35B67A",
    fontSize: 24,
    fontWeight: "900",
  },
  passLabelText: {
    color: "#FF5B67",
    fontSize: 24,
    fontWeight: "900",
  },
  hero: {
    alignItems: "center",
    height: "38%",
    justifyContent: "center",
  },
  initials: {
    color: "#FFFFFF",
    fontSize: 76,
    fontWeight: "800",
  },
  photoNote: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 12,
    marginTop: 4,
  },
  details: {
    flex: 1,
    padding: 20,
  },
  nameRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 7,
    marginBottom: 8,
  },
  name: {
    color: "#222222",
    fontSize: 26,
    fontWeight: "800",
  },
  detailLine: {
    color: "#5F6470",
    fontSize: 14,
    marginBottom: 5,
  },
  bio: {
    color: "#343434",
    fontSize: 15,
    lineHeight: 22,
    marginVertical: 13,
  },
  tags: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
  },
  tag: {
    backgroundColor: "#F3F1F5",
    borderRadius: 14,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  tagText: {
    color: "#50505A",
    fontSize: 13,
  },
  goal: {
    color: "#A13D52",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 30,
    marginTop: 14,
  },
});

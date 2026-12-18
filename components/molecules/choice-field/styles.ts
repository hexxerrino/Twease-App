import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  label: {
    color: "#333333",
    fontSize: 14,
    fontWeight: "500",
    marginBottom: 8,
  },
  choices: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  choice: {
    borderColor: "#DDDDDD",
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  selectedChoice: {
    backgroundColor: "#FF6B6B",
    borderColor: "#FF6B6B",
  },
  choiceText: {
    color: "#555555",
    fontSize: 14,
  },
  selectedChoiceText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
});

import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  overlay: {
    alignItems: "center",
    backgroundColor: "rgba(24, 20, 28, 0.62)",
    flex: 1,
    justifyContent: "center",
    padding: 20,
  },
  backdrop: {
    bottom: 0,
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    elevation: 12,
    maxHeight: "86%",
    maxWidth: 440,
    overflow: "hidden",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 18,
    width: "100%",
  },
  header: {
    alignItems: "flex-start",
    borderBottomColor: "#EEEEF2",
    borderBottomWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 20,
  },
  title: {
    color: "#25232A",
    fontSize: 22,
    fontWeight: "800",
  },
  subtitle: {
    color: "#6E6E76",
    marginTop: 4,
  },
  closeButton: {
    alignItems: "center",
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  content: {
    padding: 20,
  },
  label: {
    color: "#333333",
    fontSize: 15,
    fontWeight: "700",
    marginTop: 4,
  },
  hint: {
    color: "#7A7880",
    fontSize: 12,
    marginTop: 4,
  },
  ageRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    marginBottom: 22,
    marginTop: 10,
  },
  ageInput: {
    borderColor: "#DDDEE5",
    borderRadius: 12,
    borderWidth: 1,
    color: "#25232A",
    fontSize: 17,
    paddingHorizontal: 14,
    paddingVertical: 10,
    textAlign: "center",
    width: 82,
  },
  ageSeparator: {
    color: "#6E6E76",
  },
  options: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 22,
    marginTop: 10,
  },
  option: {
    borderColor: "#DDDEE5",
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  selectedOption: {
    backgroundColor: "#FF5B67",
    borderColor: "#FF5B67",
  },
  optionText: {
    color: "#55535C",
  },
  selectedOptionText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  errorText: {
    color: "#C43F4A",
    lineHeight: 19,
    marginBottom: 4,
  },
  saveButton: {
    alignItems: "center",
    backgroundColor: "#FF5B67",
    margin: 20,
    marginTop: 0,
    borderRadius: 22,
    paddingVertical: 13,
  },
  disabledButton: {
    opacity: 0.55,
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontWeight: "800",
  },
});

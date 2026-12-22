import { Platform, StyleSheet } from "react-native";

export const palette = {
  canvas: "#F2E2CB",
  paper: "#FFF8EB",
  field: "#FFFCF5",
  ink: "#322722",
  muted: "#665047",
  line: "#B69A82",
  outline: "#8E7160",
  red: "#963D32",
  redWash: "#F4D9CB",
  blue: "#314A61",
  blueWash: "#DCE6E8",
  mustard: "#E9C681",
  shadow: "#63402A",
};

export const editorial = Platform.select({
  ios: "Georgia",
  android: "serif",
  web: "Georgia, serif",
  default: "serif",
});

export const paperStyles = StyleSheet.create({
  sheet: {
    backgroundColor: palette.paper,
    borderColor: palette.line,
    borderRadius: 4,
    borderWidth: 1,
    boxShadow: "2px 3px 0px #63402a22",
  },
  heading: {
    color: palette.ink,
    fontFamily: editorial,
    fontSize: 36,
  },
  label: {
    color: palette.ink,
    fontSize: 14,
    fontWeight: "700",
  },
  input: {
    backgroundColor: palette.field,
    borderColor: palette.outline,
    borderRadius: 4,
    borderWidth: 1,
    color: palette.ink,
    fontSize: 16,
    minHeight: 46,
    paddingHorizontal: 10,
  },
  tape: {
    backgroundColor: palette.mustard,
    height: 23,
    opacity: 0.88,
    position: "absolute",
    top: -9,
    transform: [{ rotate: "-6deg" }],
    width: 82,
    zIndex: 1,
  },
});

import { Platform, useWindowDimensions } from "react-native";

export function useDesktopBoard() {
  const { width } = useWindowDimensions();

  return Platform.OS === "web" && width >= 1024;
}

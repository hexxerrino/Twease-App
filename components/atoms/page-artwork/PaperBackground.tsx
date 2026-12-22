import { Image } from "expo-image";
import { StyleSheet } from "react-native";

const paper = require("@/assets/images/page-paper.webp");

export function PaperBackground() {
  return (
    <Image
      accessible={false}
      pointerEvents="none"
      source={paper}
      cachePolicy="memory"
      contentFit="cover"
      style={StyleSheet.absoluteFill}
    />
  );
}

import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";

import { styles } from "./styles";

export function EmptyProfileDeck() {
  return (
    <View style={styles.container}>
      <Ionicons name="sparkles-outline" size={44} color="#FF6B6B" />
      <Text style={styles.title}>You&apos;re all caught up</Text>
      <Text style={styles.text}>You&apos;ve seen everyone available right now.</Text>
    </View>
  );
}

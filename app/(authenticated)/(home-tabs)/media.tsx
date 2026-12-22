import { Ionicons } from "@expo/vector-icons";
import { Text, TouchableOpacity, View } from "react-native";

import { TabScene } from "@/components/atoms/tab-scene/TabScene";

export default function MediaRoute() {
  return (
    <TabScene artwork="marbled">
      <View>
        <Text>Media!</Text>
        <TouchableOpacity>
          <Ionicons name="settings-outline" size={24} color="#333" />
        </TouchableOpacity>
      </View>
    </TabScene>
  );
}

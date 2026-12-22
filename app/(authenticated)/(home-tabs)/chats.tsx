import { TabScene } from "@/components/atoms/tab-scene/TabScene";
import ChatsScreen from "@/components/pages/chats/ChatsScreen";

export default function ChatsRoute() {
  return (
    <TabScene artwork="marbled">
      <ChatsScreen />
    </TabScene>
  );
}

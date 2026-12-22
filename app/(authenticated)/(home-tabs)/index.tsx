import { TabScene } from "@/components/atoms/tab-scene/TabScene";
import DiscoverScreen from "@/components/pages/discovery/DiscoveryScreen";

export default function DiscoverRoute() {
  return (
    <TabScene artwork="risograph">
      <DiscoverScreen />
    </TabScene>
  );
}

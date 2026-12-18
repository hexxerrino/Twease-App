import { createContext, type ReactNode, useContext } from "react";

import type { ConnectionStatus } from "@/helpers/realtime";
import { useRealtimeConnection } from "@/hooks/useRealtimeConnection";

const RealtimeContext = createContext<ConnectionStatus>("disconnected");

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const status = useRealtimeConnection();

  return <RealtimeContext.Provider value={status}>{children}</RealtimeContext.Provider>;
}

export function useRealtimeStatus(): ConnectionStatus {
  return useContext(RealtimeContext);
}

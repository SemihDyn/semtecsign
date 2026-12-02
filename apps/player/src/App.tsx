import { useState } from "react";
import { deviceStore } from "./lib/device";
import { PairingScreen } from "./components/PairingScreen";
import { PlayerView } from "./components/PlayerView";

export default function App() {
  const [deviceToken, setDeviceToken] = useState<string | null>(deviceStore.get());

  if (!deviceToken) {
    return (
      <PairingScreen
        onPaired={(token) => {
          deviceStore.set(token);
          setDeviceToken(token);
        }}
      />
    );
  }

  return (
    <PlayerView
      deviceToken={deviceToken}
      onUnauthorized={() => {
        deviceStore.clear();
        setDeviceToken(null);
      }}
    />
  );
}

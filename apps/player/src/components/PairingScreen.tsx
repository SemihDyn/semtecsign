import { useEffect, useRef, useState } from "react";
import { api } from "../lib/api";

export function PairingScreen({ onPaired }: { onPaired: (deviceToken: string) => void }) {
  const [code, setCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const { data } = await api.post("/player/pairing-code");
        if (cancelled) return;
        setCode(data.pairingCode);
        poll(data.pairingCode);
      } catch {
        if (!cancelled) setError("Sunucuya bağlanılamadı, yeniden deneniyor…");
        setTimeout(init, 5000);
      }
    }

    async function poll(pairingCode: string) {
      try {
        const { data } = await api.get(`/player/pairing-status/${pairingCode}`);
        if (cancelled) return;
        if (data.claimed && data.deviceToken) {
          onPaired(data.deviceToken);
          return;
        }
        if (data.expired) {
          init();
          return;
        }
        pollRef.current = setTimeout(() => poll(pairingCode), 3000);
      } catch {
        pollRef.current = setTimeout(() => poll(pairingCode), 5000);
      }
    }

    init();
    return () => {
      cancelled = true;
      if (pollRef.current) clearTimeout(pollRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="pairing-screen">
      <div className="pairing-logo">S</div>
      <div>semtecsign player</div>
      <div className="pairing-code">{code ?? "······"}</div>
      <div className="pairing-hint">
        {error ?? "Bu ekranı yönetim panelinde eşleştirmek için \"Ekranlar\" sayfasından \"Ekran Eşleştir\" seçip yukarıdaki kodu girin."}
      </div>
    </div>
  );
}

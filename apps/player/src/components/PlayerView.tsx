import { useEffect, useState } from "react";
import { NowPlayingResponse } from "@semtecsign/shared";
import { api } from "../lib/api";

export function PlayerView({ deviceToken, onUnauthorized }: { deviceToken: string; onUnauthorized: () => void }) {
  const [nowPlaying, setNowPlaying] = useState<NowPlayingResponse | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [, forceResizeTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    async function cycle() {
      try {
        await api.post("/player/heartbeat", {}, { headers: { Authorization: `Bearer ${deviceToken}` } });
        const { data } = await api.get<NowPlayingResponse>("/player/now-playing", {
          headers: { Authorization: `Bearer ${deviceToken}` },
        });
        if (cancelled) return;
        setNowPlaying(data);
        timer = setTimeout(cycle, Math.max(5, data.pollIntervalSeconds) * 1000);
      } catch (err: any) {
        if (err?.response?.status === 401) {
          onUnauthorized();
          return;
        }
        timer = setTimeout(cycle, 10000);
      }
    }

    cycle();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deviceToken]);

  const playlistId = nowPlaying?.playlist?.id ?? null;
  useEffect(() => {
    setCurrentIndex(0);
  }, [playlistId]);

  const items = nowPlaying?.playlist?.items ?? [];
  useEffect(() => {
    if (items.length === 0) return;
    const current = items[currentIndex % items.length];
    const timer = setTimeout(() => setCurrentIndex((i) => i + 1), Math.max(2, current.durationSeconds) * 1000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, playlistId, items.length]);

  useEffect(() => {
    const onResize = () => forceResizeTick((t) => t + 1);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  if (!nowPlaying) {
    return (
      <div className="idle-screen">
        <span>semtecsign · bağlanıyor…</span>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="idle-screen">
        <span>{nowPlaying.fallbackMessage ?? "Gösterilecek içerik yok"}</span>
      </div>
    );
  }

  const cell = nowPlaying.videoWallCell;
  const viewportW = window.innerWidth;
  const viewportH = window.innerHeight;

  let canvasW: number;
  let canvasH: number;
  let offsetX = 0;
  let offsetY = 0;

  if (cell) {
    const cellW = cell.canvasWidth / cell.cols;
    const cellH = cell.canvasHeight / cell.rows;
    const scale = viewportW / cellW;
    canvasW = cell.canvasWidth * scale;
    canvasH = cell.canvasHeight * scale;
    offsetX = -cell.col * cellW * scale;
    offsetY = -cell.row * cellH * scale;
  } else {
    canvasW = viewportW;
    canvasH = viewportH;
  }

  return (
    <div className="player-viewport">
      <div
        className="player-canvas"
        style={{ width: canvasW, height: canvasH, transform: `translate(${offsetX}px, ${offsetY}px)` }}
      >
        {items.map((item, index) => (
          <div key={item.id} className={`player-media-layer ${index === currentIndex % items.length ? "visible" : ""}`}>
            {index === currentIndex % items.length && <MediaContent url={item.media.url} type={item.media.type} />}
          </div>
        ))}
      </div>
    </div>
  );
}

function MediaContent({ url, type }: { url: string; type: string }) {
  if (type === "VIDEO") return <video src={url} autoPlay muted loop playsInline />;
  if (type === "IMAGE") return <img src={url} alt="" />;
  return <iframe src={url} title="content" />;
}

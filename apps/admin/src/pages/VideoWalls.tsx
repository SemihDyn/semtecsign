import { FormEvent, useEffect, useState } from "react";
import { api } from "../lib/api";
import { errorMessage } from "../lib/errors";
import { Button, Card, EmptyState, ErrorText, Field, Input, Label, Modal, PageHeader, Select } from "../components/ui";

interface Screen {
  id: string;
  name: string;
  ipAddress: string | null;
  status: string;
  videoWallCell: { videoWallId: string } | null;
}

interface VideoWallCell {
  id: string;
  row: number;
  col: number;
  screen: Screen;
}

interface VideoWall {
  id: string;
  name: string;
  rows: number;
  cols: number;
  canvasWidth: number;
  canvasHeight: number;
  cells: VideoWallCell[];
}

export function VideoWallsPage() {
  const [walls, setWalls] = useState<VideoWall[]>([]);
  const [screens, setScreens] = useState<Screen[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState<VideoWall | null>(null);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    try {
      const [w, s] = await Promise.all([api.get("/video-walls"), api.get("/screens")]);
      setWalls(w.data);
      setScreens(s.data);
      if (editing) {
        const fresh = w.data.find((x: VideoWall) => x.id === editing.id);
        setEditing(fresh ?? null);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function removeWall(id: string) {
    if (!confirm("Bu video wall silinsin mi? Ekranlar grup/duvardan çıkarılır.")) return;
    await api.delete(`/video-walls/${id}`);
    load();
  }

  return (
    <div>
      <PageHeader
        title="Video Wall"
        description="Birden fazla ekranı IP/cihaz bazında tek bir büyük kanvasa birleştirin (örn. 3 ekranı yan yana dizip tek görüntü oynatın)."
        actions={<Button onClick={() => setShowCreate(true)}>+ Video Wall Oluştur</Button>}
      />
      <ErrorText>{error}</ErrorText>

      {loading ? (
        <p className="text-sm text-slate-500">Yükleniyor…</p>
      ) : walls.length === 0 ? (
        <EmptyState message="Henüz bir video wall yok. Önce 'Ekranlar' sayfasından ekranlarınızı eşleştirin, sonra buradan birleştirin." />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {walls.map((wall) => (
            <Card key={wall.id} className="p-4">
              <div className="mb-3 flex items-start justify-between">
                <div>
                  <h3 className="font-medium text-slate-900">{wall.name}</h3>
                  <p className="text-xs text-slate-500">
                    {wall.rows}×{wall.cols} grid · {wall.canvasWidth}×{wall.canvasHeight}px
                  </p>
                </div>
              </div>
              <WallGridPreview wall={wall} />
              <div className="mt-3 flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setEditing(wall)}>
                  Ekranları Ata
                </Button>
                <Button variant="ghost" onClick={() => removeWall(wall.id)}>
                  Sil
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {showCreate && <CreateWallModal onClose={() => setShowCreate(false)} onDone={load} />}
      {editing && <AssignCellsModal wall={editing} screens={screens} onClose={() => setEditing(null)} onChange={load} />}
    </div>
  );
}

function WallGridPreview({ wall }: { wall: VideoWall }) {
  const cellByPos = new Map(wall.cells.map((c) => [`${c.row}-${c.col}`, c]));
  return (
    <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${wall.cols}, 1fr)` }}>
      {Array.from({ length: wall.rows }).map((_, row) =>
        Array.from({ length: wall.cols }).map((_, col) => {
          const cell = cellByPos.get(`${row}-${col}`);
          return (
            <div
              key={`${row}-${col}`}
              className={`flex aspect-video items-center justify-center rounded border text-center text-[11px] leading-tight ${
                cell ? "border-brand-300 bg-brand-50 text-brand-700" : "border-dashed border-slate-300 text-slate-400"
              }`}
            >
              {cell ? cell.screen.name : "boş"}
            </div>
          );
        }),
      )}
    </div>
  );
}

function CreateWallModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [name, setName] = useState("");
  const [rows, setRows] = useState(1);
  const [cols, setCols] = useState(3);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/video-walls", { name, rows, cols });
      onDone();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal title="Video Wall Oluştur" onClose={onClose}>
      <ErrorText>{error}</ErrorText>
      <form onSubmit={onSubmit}>
        <Field>
          <Label>Ad</Label>
          <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Vitrin Duvarı" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field>
            <Label>Satır sayısı</Label>
            <Input type="number" min={1} max={10} required value={rows} onChange={(e) => setRows(Number(e.target.value))} />
          </Field>
          <Field>
            <Label>Sütun sayısı</Label>
            <Input type="number" min={1} max={10} required value={cols} onChange={(e) => setCols(Number(e.target.value))} />
          </Field>
        </div>
        <p className="mb-3 text-xs text-slate-500">
          Örn: 3 ekranı yan yana birleştirmek için 1 satır × 3 sütun seçin.
        </p>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Oluşturuluyor…" : "Oluştur"}
        </Button>
      </form>
    </Modal>
  );
}

function AssignCellsModal({
  wall,
  screens,
  onClose,
  onChange,
}: {
  wall: VideoWall;
  screens: Screen[];
  onClose: () => void;
  onChange: () => void;
}) {
  const [error, setError] = useState("");
  const cellByPos = new Map(wall.cells.map((c) => [`${c.row}-${c.col}`, c]));

  async function assign(row: number, col: number, screenId: string) {
    setError("");
    try {
      if (!screenId) {
        const existing = cellByPos.get(`${row}-${col}`);
        if (existing) await api.delete(`/video-walls/${wall.id}/cells/${existing.screen.id}`);
      } else {
        await api.post(`/video-walls/${wall.id}/cells`, { screenId, row, col });
      }
      onChange();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <Modal title={`"${wall.name}" için ekranları ata`} onClose={onClose}>
      <ErrorText>{error}</ErrorText>
      <p className="mb-3 text-xs text-slate-500">
        Her hücreye hangi fiziksel ekranın (IP ile eşleştirilmiş) o pozisyonu göstereceğini seçin.
      </p>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${wall.cols}, 1fr)` }}>
        {Array.from({ length: wall.rows }).map((_, row) =>
          Array.from({ length: wall.cols }).map((_, col) => {
            const current = cellByPos.get(`${row}-${col}`);
            return (
              <div key={`${row}-${col}`} className="rounded border border-slate-200 p-2">
                <div className="mb-1 text-[10px] text-slate-400">
                  satır {row + 1}, sütun {col + 1}
                </div>
                <Select value={current?.screen.id ?? ""} onChange={(e) => assign(row, col, e.target.value)}>
                  <option value="">— boş —</option>
                  {screens.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.ipAddress ? `(${s.ipAddress})` : ""}
                      {s.videoWallCell && s.videoWallCell.videoWallId !== wall.id ? " · başka duvarda" : ""}
                    </option>
                  ))}
                </Select>
              </div>
            );
          }),
        )}
      </div>
    </Modal>
  );
}

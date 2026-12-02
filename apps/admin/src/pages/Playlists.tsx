import { FormEvent, useEffect, useState } from "react";
import { api } from "../lib/api";
import { errorMessage } from "../lib/errors";
import { Button, Card, EmptyState, ErrorText, Field, Input, Label, Modal, PageHeader, Select } from "../components/ui";

interface Media {
  id: string;
  name: string;
  type: string;
}

interface PlaylistItem {
  id: string;
  order: number;
  durationSeconds: number;
  transition: string;
  media: Media;
}

interface Playlist {
  id: string;
  name: string;
  items: PlaylistItem[];
}

export function PlaylistsPage() {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [media, setMedia] = useState<Media[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  async function load(keepSelection = true) {
    setLoading(true);
    try {
      const [p, m] = await Promise.all([api.get("/playlists"), api.get("/media")]);
      setPlaylists(p.data);
      setMedia(m.data);
      if (!keepSelection || !selectedId) {
        setSelectedId(p.data[0]?.id ?? null);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(false);
  }, []);

  const selected = playlists.find((p) => p.id === selectedId) ?? null;

  async function removePlaylist(id: string) {
    if (!confirm("Playlist silinsin mi?")) return;
    await api.delete(`/playlists/${id}`);
    setSelectedId(null);
    load(false);
  }

  return (
    <div>
      <PageHeader
        title="Playlistler"
        description="Medyaları sıraya koyup ekranlarda hangi sırayla, kaç saniye oynatılacağını belirleyin."
        actions={<Button onClick={() => setShowCreate(true)}>+ Playlist Oluştur</Button>}
      />
      <ErrorText>{error}</ErrorText>

      {loading ? (
        <p className="text-sm text-slate-500">Yükleniyor…</p>
      ) : playlists.length === 0 ? (
        <EmptyState message="Henüz playlist yok." />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[260px_1fr]">
          <Card className="p-2">
            {playlists.map((p) => (
              <button
                key={p.id}
                onClick={() => setSelectedId(p.id)}
                className={`block w-full rounded-lg px-3 py-2 text-left text-sm ${
                  p.id === selectedId ? "bg-brand-50 font-medium text-brand-700" : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                {p.name}
                <span className="ml-1 text-xs text-slate-400">({p.items.length})</span>
              </button>
            ))}
          </Card>

          {selected ? (
            <PlaylistEditor key={selected.id} playlist={selected} media={media} onChange={() => load(true)} onRemove={() => removePlaylist(selected.id)} />
          ) : (
            <EmptyState message="Düzenlemek için soldan bir playlist seçin." />
          )}
        </div>
      )}

      {showCreate && (
        <CreatePlaylistModal
          onClose={() => setShowCreate(false)}
          onDone={(id) => {
            load(false);
            setSelectedId(id);
          }}
        />
      )}
    </div>
  );
}

function CreatePlaylistModal({ onClose, onDone }: { onClose: () => void; onDone: (id: string) => void }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      const { data } = await api.post("/playlists", { name });
      onDone(data.id);
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <Modal title="Playlist Oluştur" onClose={onClose}>
      <ErrorText>{error}</ErrorText>
      <form onSubmit={onSubmit}>
        <Field>
          <Label>Ad</Label>
          <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Vitrin Playlist" />
        </Field>
        <Button type="submit" className="w-full">
          Oluştur
        </Button>
      </form>
    </Modal>
  );
}

function PlaylistEditor({
  playlist,
  media,
  onChange,
  onRemove,
}: {
  playlist: Playlist;
  media: Media[];
  onChange: () => void;
  onRemove: () => void;
}) {
  const [mediaId, setMediaId] = useState(media[0]?.id ?? "");
  const [duration, setDuration] = useState(10);
  const [error, setError] = useState("");
  const items = [...playlist.items].sort((a, b) => a.order - b.order);

  async function addItem(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!mediaId) return;
    try {
      await api.post(`/playlists/${playlist.id}/items`, { mediaId, durationSeconds: duration });
      onChange();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function removeItem(itemId: string) {
    await api.delete(`/playlists/${playlist.id}/items/${itemId}`);
    onChange();
  }

  async function move(index: number, dir: -1 | 1) {
    const next = [...items];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    await api.put(`/playlists/${playlist.id}/items/reorder`, { itemIds: next.map((i) => i.id) });
    onChange();
  }

  async function updateDuration(itemId: string, durationSeconds: number) {
    await api.patch(`/playlists/${playlist.id}/items/${itemId}`, { durationSeconds });
    onChange();
  }

  return (
    <Card className="p-4">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-medium text-slate-900">{playlist.name}</h3>
        <Button variant="ghost" onClick={onRemove}>
          Playlisti sil
        </Button>
      </div>
      <ErrorText>{error}</ErrorText>

      {items.length === 0 ? (
        <p className="mb-4 text-sm text-slate-500">Henüz içerik eklenmedi.</p>
      ) : (
        <ul className="mb-4 divide-y divide-slate-100">
          {items.map((item, index) => (
            <li key={item.id} className="flex items-center gap-3 py-2">
              <span className="w-5 text-xs text-slate-400">{index + 1}</span>
              <span className="flex-1 truncate text-sm text-slate-800">{item.media.name}</span>
              <Input
                type="number"
                min={1}
                value={item.durationSeconds}
                onChange={(e) => updateDuration(item.id, Number(e.target.value))}
                className="w-20"
              />
              <span className="text-xs text-slate-400">sn</span>
              <div className="flex gap-1">
                <Button variant="ghost" onClick={() => move(index, -1)} disabled={index === 0}>
                  ↑
                </Button>
                <Button variant="ghost" onClick={() => move(index, 1)} disabled={index === items.length - 1}>
                  ↓
                </Button>
                <Button variant="ghost" onClick={() => removeItem(item.id)}>
                  Kaldır
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={addItem} className="flex items-end gap-2 border-t border-slate-100 pt-4">
        <div className="flex-1">
          <Label>Medya ekle</Label>
          <Select value={mediaId} onChange={(e) => setMediaId(e.target.value)}>
            {media.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="w-24">
          <Label>Süre (sn)</Label>
          <Input type="number" min={1} value={duration} onChange={(e) => setDuration(Number(e.target.value))} />
        </div>
        <Button type="submit">Ekle</Button>
      </form>
    </Card>
  );
}

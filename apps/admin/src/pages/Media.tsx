import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
import { errorMessage } from "../lib/errors";
import { Badge, Button, Card, EmptyState, ErrorText, Field, Input, Label, Modal, PageHeader, Select } from "../components/ui";

interface Media {
  id: string;
  name: string;
  type: "IMAGE" | "VIDEO" | "HTML" | "URL";
  url: string;
  createdAt: string;
}

export function MediaPage() {
  const [items, setItems] = useState<Media[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showLink, setShowLink] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get("/media");
      setItems(data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function onFilesSelected(e: ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setError("");
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const form = new FormData();
        form.append("file", file);
        form.append("name", file.name);
        await api.post("/media/upload", form);
      }
      load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function removeMedia(id: string) {
    if (!confirm("Bu medya silinsin mi? Kullanıldığı playlistlerden de kaldırılır.")) return;
    await api.delete(`/media/${id}`);
    load();
  }

  return (
    <div>
      <PageHeader
        title="Medya Kütüphanesi"
        description="Görsel, video, web sayfası (URL) veya özel HTML içerik yükleyin."
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setShowLink(true)}>
              + URL / HTML Ekle
            </Button>
            <Button onClick={() => fileInput.current?.click()} disabled={uploading}>
              {uploading ? "Yükleniyor…" : "+ Dosya Yükle"}
            </Button>
            <input ref={fileInput} type="file" accept="image/*,video/*" multiple hidden onChange={onFilesSelected} />
          </div>
        }
      />
      <ErrorText>{error}</ErrorText>

      {loading ? (
        <p className="text-sm text-slate-500">Yükleniyor…</p>
      ) : items.length === 0 ? (
        <EmptyState message="Henüz medya eklenmedi." />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((m) => (
            <Card key={m.id} className="overflow-hidden">
              <div className="flex aspect-video items-center justify-center bg-slate-100">
                {m.type === "IMAGE" ? (
                  <img src={m.url} alt={m.name} className="h-full w-full object-cover" />
                ) : m.type === "VIDEO" ? (
                  <video src={m.url} className="h-full w-full object-cover" muted />
                ) : (
                  <span className="text-3xl">{m.type === "HTML" ? "📄" : "🔗"}</span>
                )}
              </div>
              <div className="p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-medium text-slate-900">{m.name}</p>
                  <Badge tone="blue">{m.type}</Badge>
                </div>
                <Button variant="ghost" className="mt-2 w-full" onClick={() => removeMedia(m.id)}>
                  Sil
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {showLink && <LinkMediaModal onClose={() => setShowLink(false)} onDone={load} />}
    </div>
  );
}

function LinkMediaModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [name, setName] = useState("");
  const [type, setType] = useState<"URL" | "HTML">("URL");
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/media/link", { name, type, content });
      onDone();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal title="URL / HTML Ekle" onClose={onClose}>
      <ErrorText>{error}</ErrorText>
      <form onSubmit={onSubmit}>
        <Field>
          <Label>Ad</Label>
          <Input required value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field>
          <Label>Tür</Label>
          <Select value={type} onChange={(e) => setType(e.target.value as "URL" | "HTML")}>
            <option value="URL">Web sayfası (URL)</option>
            <option value="HTML">Özel HTML</option>
          </Select>
        </Field>
        <Field>
          <Label>{type === "URL" ? "Adres" : "HTML içerik"}</Label>
          {type === "URL" ? (
            <Input required value={content} onChange={(e) => setContent(e.target.value)} placeholder="https://example.com" />
          ) : (
            <textarea
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={6}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
              placeholder="<h1>Merhaba</h1>"
            />
          )}
        </Field>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Kaydediliyor…" : "Kaydet"}
        </Button>
      </form>
    </Modal>
  );
}

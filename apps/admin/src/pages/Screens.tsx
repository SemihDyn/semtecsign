import { FormEvent, useEffect, useState } from "react";
import { api } from "../lib/api";
import { errorMessage } from "../lib/errors";
import { Badge, Button, Card, EmptyState, ErrorText, Field, Input, Label, Modal, PageHeader, Select } from "../components/ui";

interface ScreenGroup {
  id: string;
  name: string;
}

interface Screen {
  id: string;
  name: string;
  location: string | null;
  ipAddress: string | null;
  resolutionW: number;
  resolutionH: number;
  status: "ONLINE" | "OFFLINE" | "PAIRING";
  groupId: string | null;
  group: ScreenGroup | null;
  videoWallCell: { videoWall: { name: string }; row: number; col: number } | null;
}

export function ScreensPage() {
  const [screens, setScreens] = useState<Screen[]>([]);
  const [groups, setGroups] = useState<ScreenGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [showClaim, setShowClaim] = useState(false);
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    try {
      const [s, g] = await Promise.all([api.get("/screens"), api.get("/screen-groups")]);
      setScreens(s.data);
      setGroups(g.data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    const interval = setInterval(load, 15000);
    return () => clearInterval(interval);
  }, []);

  async function updateGroup(screenId: string, groupId: string) {
    await api.patch(`/screens/${screenId}`, { groupId: groupId || null });
    load();
  }

  async function removeScreen(id: string) {
    if (!confirm("Bu ekranı silmek istediğinize emin misiniz?")) return;
    await api.delete(`/screens/${id}`);
    load();
  }

  async function regenerateToken(id: string) {
    if (!confirm("Bu ekranın eşleştirmesi sıfırlanacak ve yeniden eşleştirme kodu girmeniz gerekecek. Devam edilsin mi?")) return;
    await api.post(`/screens/${id}/regenerate-token`);
    load();
  }

  return (
    <div>
      <PageHeader
        title="Ekranlar"
        description="Mağaza/ofis ekranlarınızı eşleştirin, konumlarını ve gruplarını yönetin."
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setShowGroupModal(true)}>
              Grup Yönet
            </Button>
            <Button onClick={() => setShowClaim(true)}>+ Ekran Eşleştir</Button>
          </div>
        }
      />
      <ErrorText>{error}</ErrorText>

      {loading ? (
        <p className="text-sm text-slate-500">Yükleniyor…</p>
      ) : screens.length === 0 ? (
        <EmptyState message="Henüz eşleştirilmiş ekran yok. Player uygulamasını açıp çıkan kodu 'Ekran Eşleştir' ile girin." />
      ) : (
        <Card className="overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Ekran</th>
                <th className="px-4 py-3">Konum</th>
                <th className="px-4 py-3">IP</th>
                <th className="px-4 py-3">Çözünürlük</th>
                <th className="px-4 py-3">Durum</th>
                <th className="px-4 py-3">Grup</th>
                <th className="px-4 py-3">Video Wall</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {screens.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-medium text-slate-900">{s.name}</td>
                  <td className="px-4 py-3 text-slate-600">{s.location ?? "—"}</td>
                  <td className="px-4 py-3 text-slate-600">{s.ipAddress ?? "—"}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {s.resolutionW}×{s.resolutionH}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={s.status === "ONLINE" ? "green" : s.status === "PAIRING" ? "amber" : "red"}>
                      {s.status === "ONLINE" ? "Çevrimiçi" : s.status === "PAIRING" ? "Eşleştiriliyor" : "Çevrimdışı"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Select value={s.groupId ?? ""} onChange={(e) => updateGroup(s.id, e.target.value)} className="min-w-[140px]">
                      <option value="">Grupsuz</option>
                      {groups.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </Select>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {s.videoWallCell ? `${s.videoWallCell.videoWall.name} (${s.videoWallCell.row},${s.videoWallCell.col})` : "—"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" onClick={() => regenerateToken(s.id)}>
                        Yeniden eşleştir
                      </Button>
                      <Button variant="ghost" onClick={() => removeScreen(s.id)}>
                        Sil
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {showClaim && <ClaimScreenModal onClose={() => setShowClaim(false)} onDone={load} />}
      {showGroupModal && <GroupsModal groups={groups} onClose={() => setShowGroupModal(false)} onChange={load} />}
    </div>
  );
}

function ClaimScreenModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [pairingCode, setPairingCode] = useState("");
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/screens/claim", { pairingCode: pairingCode.trim().toUpperCase(), name, location: location || undefined });
      onDone();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal title="Ekran Eşleştir" onClose={onClose}>
      <p className="mb-3 text-sm text-slate-500">
        Player uygulamasını ekranda açın, orada görünen 6 karakterli kodu buraya girin.
      </p>
      <ErrorText>{error}</ErrorText>
      <form onSubmit={onSubmit}>
        <Field>
          <Label>Eşleştirme Kodu</Label>
          <Input required value={pairingCode} onChange={(e) => setPairingCode(e.target.value)} placeholder="ABC123" className="uppercase tracking-widest" />
        </Field>
        <Field>
          <Label>Ekran Adı</Label>
          <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Vitrin Ekranı" />
        </Field>
        <Field>
          <Label>Konum (opsiyonel)</Label>
          <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Giriş Katı" />
        </Field>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Eşleştiriliyor…" : "Eşleştir"}
        </Button>
      </form>
    </Modal>
  );
}

function GroupsModal({ groups, onClose, onChange }: { groups: ScreenGroup[]; onClose: () => void; onChange: () => void }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  async function addGroup(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/screen-groups", { name });
      setName("");
      onChange();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function removeGroup(id: string) {
    if (!confirm("Grup silinsin mi?")) return;
    await api.delete(`/screen-groups/${id}`);
    onChange();
  }

  return (
    <Modal title="Ekran Grupları" onClose={onClose}>
      <ErrorText>{error}</ErrorText>
      <form onSubmit={addGroup} className="mb-4 flex gap-2">
        <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Yeni grup adı" />
        <Button type="submit">Ekle</Button>
      </form>
      {groups.length === 0 ? (
        <p className="text-sm text-slate-500">Henüz grup yok.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {groups.map((g) => (
            <li key={g.id} className="flex items-center justify-between py-2 text-sm">
              {g.name}
              <Button variant="ghost" onClick={() => removeGroup(g.id)}>
                Sil
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

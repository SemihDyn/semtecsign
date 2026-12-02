import { FormEvent, useEffect, useState } from "react";
import { api } from "../lib/api";
import { errorMessage } from "../lib/errors";
import { Badge, Button, Card, EmptyState, ErrorText, Field, Input, Label, Modal, PageHeader, Select } from "../components/ui";

const DAY_OPTIONS = [
  { bit: 1, label: "Pzt" },
  { bit: 2, label: "Sal" },
  { bit: 4, label: "Çar" },
  { bit: 8, label: "Per" },
  { bit: 16, label: "Cum" },
  { bit: 32, label: "Cmt" },
  { bit: 64, label: "Paz" },
];

type TargetType = "SCREEN" | "SCREEN_GROUP" | "VIDEO_WALL";

interface Option {
  id: string;
  name: string;
}

interface Schedule {
  id: string;
  name: string;
  targetType: TargetType;
  screen: Option | null;
  screenGroup: Option | null;
  videoWall: Option | null;
  playlist: Option;
  startDate: string;
  endDate: string | null;
  daysOfWeek: number;
  startTime: string;
  endTime: string;
  priority: number;
}

export function SchedulesPage() {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [screens, setScreens] = useState<Option[]>([]);
  const [groups, setGroups] = useState<Option[]>([]);
  const [walls, setWalls] = useState<Option[]>([]);
  const [playlists, setPlaylists] = useState<Option[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [sch, scr, grp, wal, pl] = await Promise.all([
        api.get("/schedules"),
        api.get("/screens"),
        api.get("/screen-groups"),
        api.get("/video-walls"),
        api.get("/playlists"),
      ]);
      setSchedules(sch.data);
      setScreens(scr.data);
      setGroups(grp.data);
      setWalls(wal.data);
      setPlaylists(pl.data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function removeSchedule(id: string) {
    if (!confirm("Bu zamanlama silinsin mi?")) return;
    await api.delete(`/schedules/${id}`);
    load();
  }

  function targetLabel(s: Schedule): string {
    if (s.targetType === "SCREEN") return `Ekran: ${s.screen?.name ?? "—"}`;
    if (s.targetType === "SCREEN_GROUP") return `Grup: ${s.screenGroup?.name ?? "—"}`;
    return `Video Wall: ${s.videoWall?.name ?? "—"}`;
  }

  function daysLabel(mask: number): string {
    if (mask === 127) return "Her gün";
    return DAY_OPTIONS.filter((d) => (mask & d.bit) !== 0)
      .map((d) => d.label)
      .join(", ");
  }

  return (
    <div>
      <PageHeader
        title="Zamanlama"
        description="Hangi playlistin, hangi ekran/grup/video-wall'da, ne zaman oynayacağını belirleyin."
        actions={<Button onClick={() => setShowCreate(true)}>+ Zamanlama Oluştur</Button>}
      />
      <ErrorText>{error}</ErrorText>

      {loading ? (
        <p className="text-sm text-slate-500">Yükleniyor…</p>
      ) : schedules.length === 0 ? (
        <EmptyState message="Henüz zamanlama yok." />
      ) : (
        <Card className="overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Ad</th>
                <th className="px-4 py-3">Hedef</th>
                <th className="px-4 py-3">Playlist</th>
                <th className="px-4 py-3">Günler</th>
                <th className="px-4 py-3">Saat</th>
                <th className="px-4 py-3">Öncelik</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {schedules.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-medium text-slate-900">{s.name}</td>
                  <td className="px-4 py-3 text-slate-600">{targetLabel(s)}</td>
                  <td className="px-4 py-3 text-slate-600">{s.playlist.name}</td>
                  <td className="px-4 py-3 text-slate-600">{daysLabel(s.daysOfWeek)}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {s.startTime}–{s.endTime}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone="slate">{s.priority}</Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button variant="ghost" onClick={() => removeSchedule(s.id)}>
                      Sil
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {showCreate && (
        <CreateScheduleModal
          screens={screens}
          groups={groups}
          walls={walls}
          playlists={playlists}
          onClose={() => setShowCreate(false)}
          onDone={load}
        />
      )}
    </div>
  );
}

function CreateScheduleModal({
  screens,
  groups,
  walls,
  playlists,
  onClose,
  onDone,
}: {
  screens: Option[];
  groups: Option[];
  walls: Option[];
  playlists: Option[];
  onClose: () => void;
  onDone: () => void;
}) {
  const [name, setName] = useState("");
  const [targetType, setTargetType] = useState<TargetType>("SCREEN");
  const [targetId, setTargetId] = useState("");
  const [playlistId, setPlaylistId] = useState(playlists[0]?.id ?? "");
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState("");
  const [days, setDays] = useState<number>(127);
  const [startTime, setStartTime] = useState("00:00");
  const [endTime, setEndTime] = useState("23:59");
  const [priority, setPriority] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const targetOptions = targetType === "SCREEN" ? screens : targetType === "SCREEN_GROUP" ? groups : walls;

  function toggleDay(bit: number) {
    setDays((d) => (d & bit ? d & ~bit : d | bit));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!targetId) {
      setError("Hedef seçin");
      return;
    }
    setLoading(true);
    try {
      await api.post("/schedules", {
        name,
        targetType,
        screenId: targetType === "SCREEN" ? targetId : undefined,
        screenGroupId: targetType === "SCREEN_GROUP" ? targetId : undefined,
        videoWallId: targetType === "VIDEO_WALL" ? targetId : undefined,
        playlistId,
        startDate,
        endDate: endDate || undefined,
        daysOfWeek: days,
        startTime,
        endTime,
        priority,
      });
      onDone();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal title="Zamanlama Oluştur" onClose={onClose}>
      <ErrorText>{error}</ErrorText>
      <form onSubmit={onSubmit}>
        <Field>
          <Label>Ad</Label>
          <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Vitrin - Hafta içi" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field>
            <Label>Hedef türü</Label>
            <Select
              value={targetType}
              onChange={(e) => {
                setTargetType(e.target.value as TargetType);
                setTargetId("");
              }}
            >
              <option value="SCREEN">Tek ekran</option>
              <option value="SCREEN_GROUP">Ekran grubu</option>
              <option value="VIDEO_WALL">Video Wall</option>
            </Select>
          </Field>
          <Field>
            <Label>Hedef</Label>
            <Select required value={targetId} onChange={(e) => setTargetId(e.target.value)}>
              <option value="">Seçin</option>
              {targetOptions.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field>
          <Label>Playlist</Label>
          <Select required value={playlistId} onChange={(e) => setPlaylistId(e.target.value)}>
            <option value="">Seçin</option>
            {playlists.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field>
            <Label>Başlangıç tarihi</Label>
            <Input type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </Field>
          <Field>
            <Label>Bitiş tarihi (opsiyonel)</Label>
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </Field>
        </div>
        <Field>
          <Label>Günler</Label>
          <div className="flex gap-1">
            {DAY_OPTIONS.map((d) => (
              <button
                key={d.bit}
                type="button"
                onClick={() => toggleDay(d.bit)}
                className={`rounded-md px-2 py-1 text-xs font-medium ${
                  days & d.bit ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-500"
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field>
            <Label>Başlangıç saati</Label>
            <Input type="time" required value={startTime} onChange={(e) => setStartTime(e.target.value)} />
          </Field>
          <Field>
            <Label>Bitiş saati</Label>
            <Input type="time" required value={endTime} onChange={(e) => setEndTime(e.target.value)} />
          </Field>
        </div>
        <Field>
          <Label>Öncelik (çakışmada yüksek olan kazanır)</Label>
          <Input type="number" value={priority} onChange={(e) => setPriority(Number(e.target.value))} />
        </Field>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Kaydediliyor…" : "Kaydet"}
        </Button>
      </form>
    </Modal>
  );
}

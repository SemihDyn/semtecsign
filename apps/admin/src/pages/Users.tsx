import { FormEvent, useEffect, useState } from "react";
import { Role } from "@semtecsign/shared";
import { api } from "../lib/api";
import { errorMessage } from "../lib/errors";
import { useAuth } from "../lib/auth";
import { Badge, Button, Card, ErrorText, Field, Input, Label, Modal, PageHeader, Select } from "../components/ui";

interface OrgUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

const ROLE_LABEL: Record<Role, string> = {
  OWNER: "Sahip",
  ADMIN: "Yönetici",
  EDITOR: "Editör",
  VIEWER: "İzleyici",
};

export function UsersPage() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState<OrgUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showInvite, setShowInvite] = useState(false);

  const canManage = me?.role === "OWNER" || me?.role === "ADMIN";

  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get("/users");
      setUsers(data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function updateRole(id: string, role: Role) {
    await api.patch(`/users/${id}`, { role });
    load();
  }

  async function removeUser(id: string) {
    if (!confirm("Bu kullanıcı silinsin mi?")) return;
    await api.delete(`/users/${id}`);
    load();
  }

  return (
    <div>
      <PageHeader
        title="Kullanıcılar"
        description="Organizasyonunuza üye ekleyin ve rollerini yönetin."
        actions={canManage ? <Button onClick={() => setShowInvite(true)}>+ Kullanıcı Ekle</Button> : undefined}
      />
      <ErrorText>{error}</ErrorText>

      {loading ? (
        <p className="text-sm text-slate-500">Yükleniyor…</p>
      ) : (
        <Card className="overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Ad</th>
                <th className="px-4 py-3">E-posta</th>
                <th className="px-4 py-3">Rol</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-medium text-slate-900">{u.name}</td>
                  <td className="px-4 py-3 text-slate-600">{u.email}</td>
                  <td className="px-4 py-3">
                    {canManage && u.role !== "OWNER" ? (
                      <Select value={u.role} onChange={(e) => updateRole(u.id, e.target.value as Role)} className="w-36">
                        <option value="ADMIN">Yönetici</option>
                        <option value="EDITOR">Editör</option>
                        <option value="VIEWER">İzleyici</option>
                      </Select>
                    ) : (
                      <Badge tone="blue">{ROLE_LABEL[u.role]}</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {canManage && u.id !== me?.id && u.role !== "OWNER" && (
                      <Button variant="ghost" onClick={() => removeUser(u.id)}>
                        Sil
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {showInvite && <InviteModal onClose={() => setShowInvite(false)} onDone={load} />}
    </div>
  );
}

function InviteModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("EDITOR");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/users", { name, email, password, role });
      onDone();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal title="Kullanıcı Ekle" onClose={onClose}>
      <ErrorText>{error}</ErrorText>
      <form onSubmit={onSubmit}>
        <Field>
          <Label>Ad</Label>
          <Input required value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field>
          <Label>E-posta</Label>
          <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field>
          <Label>Geçici şifre</Label>
          <Input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <Field>
          <Label>Rol</Label>
          <Select value={role} onChange={(e) => setRole(e.target.value as Role)}>
            <option value="ADMIN">Yönetici</option>
            <option value="EDITOR">Editör</option>
            <option value="VIEWER">İzleyici</option>
          </Select>
        </Field>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Ekleniyor…" : "Ekle"}
        </Button>
      </form>
    </Modal>
  );
}

import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { errorMessage } from "../lib/errors";
import { Button, ErrorText, Field, Input, Label } from "../components/ui";

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [organizationName, setOrganizationName] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await register(organizationName, name, email, password);
      navigate("/screens");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50">
      <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold text-white">S</div>
          <span className="text-lg font-semibold">semtecsign</span>
        </div>
        <h1 className="mb-1 text-lg font-semibold text-slate-900">Hesap oluştur</h1>
        <p className="mb-5 text-sm text-slate-500">Organizasyonunuzu ve yönetici hesabınızı oluşturun.</p>
        <ErrorText>{error}</ErrorText>
        <form onSubmit={onSubmit}>
          <Field>
            <Label>Organizasyon adı</Label>
            <Input required value={organizationName} onChange={(e) => setOrganizationName(e.target.value)} placeholder="Semtec Reklam" />
          </Field>
          <Field>
            <Label>Adınız</Label>
            <Input required value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field>
            <Label>E-posta</Label>
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field>
            <Label>Şifre</Label>
            <Input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Oluşturuluyor…" : "Hesap oluştur"}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-slate-500">
          Zaten hesabınız var mı?{" "}
          <Link to="/login" className="font-medium text-brand-600 hover:underline">
            Giriş yapın
          </Link>
        </p>
      </div>
    </div>
  );
}

import { AxiosError } from "axios";

export function errorMessage(err: unknown): string {
  if (err instanceof AxiosError) {
    const data = err.response?.data as { message?: string | string[] } | undefined;
    if (Array.isArray(data?.message)) return data.message.join(", ");
    if (typeof data?.message === "string") return data.message;
    return err.message;
  }
  return err instanceof Error ? err.message : "Beklenmeyen bir hata oluştu";
}

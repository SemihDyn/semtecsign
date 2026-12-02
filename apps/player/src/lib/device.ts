const DEVICE_TOKEN_KEY = "semtecsign_device_token";

export const deviceStore = {
  get(): string | null {
    return localStorage.getItem(DEVICE_TOKEN_KEY);
  },
  set(token: string) {
    localStorage.setItem(DEVICE_TOKEN_KEY, token);
  },
  clear() {
    localStorage.removeItem(DEVICE_TOKEN_KEY);
  },
};

import { createApiClient } from "@hify/shared";
import { useAuthStore } from "../store/auth";

export const api = createApiClient({
  baseUrl: "http://127.0.0.1:3011", // Admin port
  getToken: () => useAuthStore.getState().token,
});

import { createApiClient } from "@hify/shared";

export const api = createApiClient({
  baseUrl: "http://127.0.0.1:3001", // Admin port
});

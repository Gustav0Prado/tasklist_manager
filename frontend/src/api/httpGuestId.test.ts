import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { InternalAxiosRequestConfig } from "axios";

const UUID_PATTERN =
   /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function createStorage() {
   const values = new Map<string, string>();

   return {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => {
         values.set(key, value);
      },
      removeItem: (key: string) => {
         values.delete(key);
      },
      clear: () => {
         values.clear();
      },
      key: (index: number) => [...values.keys()][index] ?? null,
      get length() {
         return values.size;
      },
   };
}

describe("http guest id", () => {
   let storage: ReturnType<typeof createStorage>;

   beforeEach(() => {
      vi.resetModules();
      storage = createStorage();
      vi.stubGlobal("localStorage", storage);
   });

   afterEach(() => {
      vi.unstubAllGlobals();
   });

   it("envia X-Guest-Id em todas as requisições e persiste o header retornado", async () => {
      const existing = "11111111-1111-4111-8111-111111111111";
      const returned = "22222222-2222-4222-8222-222222222222";
      storage.setItem("tasklist:guest-id", existing);

      const { http } = await import("./http");

      let sentGuestId: string | undefined;
      const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
         sentGuestId = config.headers.get("X-Guest-Id") as string | undefined;

         return {
            data: {},
            status: 200,
            statusText: "OK",
            headers: { "x-guest-id": returned },
            config,
         };
      });

      await http.get("/api/test", { adapter });

      expect(sentGuestId).toBe(existing);
      expect(storage.getItem("tasklist:guest-id")).toBe(returned);
   });

   it("gera um UUID quando ainda não existe guest_id salvo", async () => {
      const { http } = await import("./http");

      let sentGuestId: string | undefined;
      const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
         sentGuestId = config.headers.get("X-Guest-Id") as string | undefined;

         return {
            data: {},
            status: 200,
            statusText: "OK",
            headers: { "x-guest-id": sentGuestId ?? "" },
            config,
         };
      });

      await http.get("/api/test", { adapter });

      expect(sentGuestId).toMatch(UUID_PATTERN);
      expect(storage.getItem("tasklist:guest-id")).toBe(sentGuestId);
   });
});

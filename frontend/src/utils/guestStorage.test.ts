import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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

describe("guestStorage", () => {
   let storage: ReturnType<typeof createStorage>;

   beforeEach(() => {
      vi.resetModules();
      storage = createStorage();
      vi.stubGlobal("localStorage", storage);
   });

   afterEach(() => {
      vi.unstubAllGlobals();
   });

   it("gera e persiste um UUID estável", async () => {
      const { GUEST_ID_STORAGE_KEY, ensureGuestId } =
         await import("./guestStorage");

      const guestId = ensureGuestId();

      expect(guestId).toMatch(UUID_PATTERN);
      expect(storage.getItem(GUEST_ID_STORAGE_KEY)).toBe(guestId);
      expect(ensureGuestId()).toBe(guestId);
   });

   it("reutiliza o UUID já salvo no localStorage", async () => {
      const existing = "11111111-1111-4111-8111-111111111111";
      storage.setItem("tasklist:guest-id", existing);

      const { ensureGuestId, loadGuestId } = await import("./guestStorage");

      expect(loadGuestId()).toBe(existing);
      expect(ensureGuestId()).toBe(existing);
   });

   it("ignora valor inválido salvo e gera um novo UUID", async () => {
      storage.setItem("tasklist:guest-id", "invalido");

      const { ensureGuestId, loadGuestId } = await import("./guestStorage");

      expect(loadGuestId()).toBeNull();

      const guestId = ensureGuestId();

      expect(guestId).toMatch(UUID_PATTERN);
      expect(guestId).not.toBe("invalido");
      expect(storage.getItem("tasklist:guest-id")).toBe(guestId);
   });

   it("salva apenas UUIDs válidos", async () => {
      const { GUEST_ID_STORAGE_KEY, loadGuestId, saveGuestId } =
         await import("./guestStorage");

      saveGuestId("invalido");
      expect(loadGuestId()).toBeNull();

      const valid = "22222222-2222-4222-8222-222222222222";
      saveGuestId(valid);

      expect(loadGuestId()).toBe(valid);
      expect(storage.getItem(GUEST_ID_STORAGE_KEY)).toBe(valid);
   });
});

export const GUEST_ID_STORAGE_KEY = "tasklist:guest-id";

const UUID_PATTERN =
   /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

let memoryGuestId: string | null = null;

function isUuid(value: string): boolean {
   return UUID_PATTERN.test(value);
}

function createUuid(): string | null {
   if (typeof crypto === "undefined") return null;

   if (typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
   }

   if (typeof crypto.getRandomValues === "function") {
      const bytes = new Uint8Array(16);
      crypto.getRandomValues(bytes);
      bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
      bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;

      const hex = Array.from(bytes, (byte) =>
         byte.toString(16).padStart(2, "0"),
      ).join("");

      return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
   }

   return null;
}

function readStoredGuestId(): string | null {
   if (typeof localStorage === "undefined") return null;

   try {
      const value = localStorage.getItem(GUEST_ID_STORAGE_KEY);
      return value && isUuid(value) ? value : null;
   } catch {
      return null;
   }
}

function writeStoredGuestId(guestId: string): void {
   if (typeof localStorage === "undefined") return;

   try {
      localStorage.setItem(GUEST_ID_STORAGE_KEY, guestId);
   } catch {
      // Armazenamento indisponível: a identidade continua em memória na aba.
   }
}

export function loadGuestId(): string | null {
   if (memoryGuestId) return memoryGuestId;

   const stored = readStoredGuestId();
   if (stored) memoryGuestId = stored;

   return stored;
}

export function ensureGuestId(): string | null {
   const existing = loadGuestId();
   if (existing) return existing;

   const created = createUuid();
   if (!created) return null;

   saveGuestId(created);
   return created;
}

export function saveGuestId(guestId: string): void {
   if (!isUuid(guestId)) return;

   memoryGuestId = guestId;
   writeStoredGuestId(guestId);
}

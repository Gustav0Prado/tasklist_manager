export const PRIMARY_COLOR_STORAGE_KEY = "tasklist:primary-color";

export function loadPrimaryColor(): string | null {
   if (typeof localStorage === "undefined") return null;

   try {
      return localStorage.getItem(PRIMARY_COLOR_STORAGE_KEY);
   } catch {
      return null;
   }
}

export function savePrimaryColor(color: string) {
   if (typeof localStorage === "undefined") return;

   try {
      localStorage.setItem(PRIMARY_COLOR_STORAGE_KEY, color);
   } catch {
      // Armazenamento indisponível: a cor continua aplicada só na sessão.
   }
}

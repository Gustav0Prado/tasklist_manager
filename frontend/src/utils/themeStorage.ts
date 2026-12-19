export const PRIMARY_COLOR_STORAGE_KEY = "tasklist:primary-color";

export const DEFAULT_PRIMARY_COLORS = {
   light: "#4b5bd6",
   dark: "#8c98ff",
} as const;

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

export function clearPrimaryColor() {
   if (typeof localStorage === "undefined") return;

   try {
      localStorage.removeItem(PRIMARY_COLOR_STORAGE_KEY);
   } catch {
      // Armazenamento indisponível: não há o que limpar.
   }
}

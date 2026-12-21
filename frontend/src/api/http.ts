import axios from "axios";

export const http = axios.create({
   baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:8000",
   withCredentials: true,
   headers: { Accept: "application/json" },
});

function isRecord(value: unknown): value is Record<string, unknown> {
   return typeof value === "object" && value !== null;
}

function validationMessages(errors: unknown): string[] {
   if (!isRecord(errors)) return [];

   const messages = Object.values(errors).flatMap((value) => {
      if (Array.isArray(value)) {
         return value.filter(
            (message): message is string =>
               typeof message === "string" && message.trim() !== "",
         );
      }

      return typeof value === "string" && value.trim() !== "" ? [value] : [];
   });

   return [...new Set(messages)];
}

export function apiError(e: unknown): string {
   if (!axios.isAxiosError(e)) {
      return "Erro inesperado.";
   }

   const data: unknown = e.response?.data;

   if (typeof data === "string" && data.trim() !== "") {
      return data;
   }

   if (isRecord(data)) {
      const messages = validationMessages(data.errors);

      if (messages.length > 0) {
         return messages.join(" · ");
      }

      if (typeof data.message === "string" && data.message.trim() !== "") {
         return data.message;
      }
   }

   return "Não foi possível falar com o servidor.";
}

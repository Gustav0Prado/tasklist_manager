import axios from "axios";

export const http = axios.create({
   baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:8000",
   headers: { Accept: "application/json" },
});

export function apiError(e: unknown): string {
   if (axios.isAxiosError(e)) {
      return (
         e.response?.data?.message ?? "Não foi possível falar com o servidor."
      );
   }
   return "Erro inesperado.";
}

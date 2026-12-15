import { describe, it, expect } from "vitest";
import { apiError } from "./http";

function axiosError(data?: unknown) {
   return {
      isAxiosError: true,
      response: data === undefined ? undefined : { data },
   };
}

describe("apiError", () => {
   it("deve retornar os erros de validação da API", () => {
      const error = axiosError({
         message: "The given data was invalid.",
         errors: {
            title: ["The title field is required."],
            date: ["The date field is required."],
         },
      });

      expect(apiError(error)).toBe(
         "The title field is required. · The date field is required.",
      );
   });

   it("deve remover mensagens de validação duplicadas", () => {
      const error = axiosError({
         errors: {
            title: ["Título obrigatório.", "Título obrigatório."],
            date: ["Data obrigatória."],
         },
      });

      expect(apiError(error)).toBe("Título obrigatório. · Data obrigatória.");
   });

   it("deve aceitar erros de validação como texto", () => {
      const error = axiosError({
         errors: {
            title: "Título obrigatório.",
         },
      });

      expect(apiError(error)).toBe("Título obrigatório.");
   });

   it("deve usar a mensagem da API quando não há erros por campo", () => {
      const error = axiosError({ message: "Categoria não encontrada." });

      expect(apiError(error)).toBe("Categoria não encontrada.");
   });

   it("deve usar a resposta em texto", () => {
      expect(apiError(axiosError("Erro direto da API."))).toBe(
         "Erro direto da API.",
      );
   });

   it("deve retornar o fallback para erro de rede", () => {
      expect(apiError(axiosError())).toBe(
         "Não foi possível falar com o servidor.",
      );
   });

   it("deve retornar erro inesperado para valores desconhecidos", () => {
      expect(apiError(new Error("falha"))).toBe("Erro inesperado.");
   });
});

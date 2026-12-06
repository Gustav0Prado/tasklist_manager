import { describe, it, expect, beforeEach, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { useCategoriesStore } from "./categories";
import { categoriesApi } from "@/api/categories";
import type { Category, CategoryPayload } from "@/types";
import type { AxiosResponse } from "axios";

vi.mock("@/api/categories", () => ({
   categoriesApi: {
      index: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      destroy: vi.fn(),
   },
}));

const makeCategory = (overrides: Partial<Category> = {}): Category => ({
   id: 1,
   name: "Teste",
   color: "#ffffff",
   is_protected: false,
   ...overrides,
});

const makePayload = (
   overrides: Partial<CategoryPayload> = {},
): CategoryPayload => ({
   name: "Teste",
   color: "#ffffff",
   ...overrides,
});

describe("Categories Store", () => {
   beforeEach(() => {
      setActivePinia(createPinia());
      vi.clearAllMocks();
   });

   it("inicia carregando e sem falha", () => {
      const categoriesStore = useCategoriesStore();

      expect(categoriesStore.loading).toBe(true);
      expect(categoriesStore.hasFailed).toBe(false);
      expect(categoriesStore.items).toEqual([]);
   });

   it("carrega e armazena categorias com sucesso", async () => {
      const categoriesStore = useCategoriesStore();
      const category = makeCategory();

      vi.mocked(categoriesApi.index).mockResolvedValue([category]);

      await categoriesStore.storeFetch();

      expect(categoriesStore.items).toEqual([category]);
      expect(categoriesStore.loading).toBe(false);
      expect(categoriesStore.hasFailed).toBe(false);
   });

   it("limpa a lista e marca falha quando o storeFetch falha", async () => {
      const categoriesStore = useCategoriesStore();
      categoriesStore.items = [makeCategory()];

      vi.mocked(categoriesApi.index).mockRejectedValue(new Error("falha"));

      await categoriesStore.storeFetch();

      expect(categoriesStore.items).toEqual([]);
      expect(categoriesStore.hasFailed).toBe(true);
      expect(categoriesStore.loading).toBe(false);
   });

   it("volta hasFailed para false após uma busca bem-sucedida", async () => {
      const categoriesStore = useCategoriesStore();
      const category = makeCategory();

      vi.mocked(categoriesApi.index)
         .mockRejectedValueOnce(new Error("falha"))
         .mockResolvedValueOnce([category]);

      await categoriesStore.storeFetch();
      expect(categoriesStore.hasFailed).toBe(true);

      await categoriesStore.storeFetch();

      expect(categoriesStore.hasFailed).toBe(false);
      expect(categoriesStore.items).toEqual([category]);
   });

   it("cria uma categoria e recarrega a lista", async () => {
      const categoriesStore = useCategoriesStore();
      const category = makeCategory();
      const payload = makePayload();

      vi.mocked(categoriesApi.create).mockResolvedValue(category);
      vi.mocked(categoriesApi.index).mockResolvedValue([category]);

      const saved = await categoriesStore.save(payload);

      expect(saved).toBe(true);
      expect(categoriesApi.create).toHaveBeenCalledWith(payload);
      expect(categoriesApi.index).toHaveBeenCalledTimes(1);
      expect(categoriesStore.items).toEqual([category]);
   });

   it("atualiza uma categoria existente quando recebe id", async () => {
      const categoriesStore = useCategoriesStore();
      const category = makeCategory();
      const payload = makePayload();

      vi.mocked(categoriesApi.update).mockResolvedValue(category);
      vi.mocked(categoriesApi.index).mockResolvedValue([category]);

      const saved = await categoriesStore.save(payload, 1);

      expect(saved).toBe(true);
      expect(categoriesApi.update).toHaveBeenCalledWith(1, payload);
   });

   it("retorna false e não altera a lista quando o save falha", async () => {
      const categoriesStore = useCategoriesStore();
      const currentCategory = makeCategory();
      categoriesStore.items = [currentCategory];

      vi.mocked(categoriesApi.create).mockRejectedValue(new Error("falha"));

      const saved = await categoriesStore.save(makePayload());

      expect(saved).toBe(false);
      expect(categoriesStore.items).toEqual([currentCategory]);
      expect(categoriesStore.hasFailed).toBe(false);
   });

   it("retorna true quando salva, mesmo se o storeFetch falhar", async () => {
      const categoriesStore = useCategoriesStore();
      const category = makeCategory();

      vi.mocked(categoriesApi.create).mockResolvedValue(category);
      vi.mocked(categoriesApi.index).mockRejectedValue(new Error("falha"));

      const saved = await categoriesStore.save(makePayload());

      expect(saved).toBe(true);
      expect(categoriesStore.hasFailed).toBe(true);
      expect(categoriesStore.items).toEqual([]);
   });

   it("remove a categoria localmente sem recarregar a lista", async () => {
      const categoriesStore = useCategoriesStore();
      const category = makeCategory();
      categoriesStore.items = [category];

      vi.mocked(categoriesApi.destroy).mockResolvedValue({} as AxiosResponse);

      await categoriesStore.remove(category.id);

      expect(categoriesApi.destroy).toHaveBeenCalledWith(category.id);
      expect(categoriesApi.index).not.toHaveBeenCalled();
      expect(categoriesStore.items).toEqual([]);
   });

   it("mantém a lista quando o remove falha", async () => {
      const categoriesStore = useCategoriesStore();
      const category = makeCategory();
      categoriesStore.items = [category];

      vi.mocked(categoriesApi.destroy).mockRejectedValue(new Error("falha"));

      await categoriesStore.remove(category.id);

      expect(categoriesStore.items).toEqual([category]);
   });
});

import { describe, it, expect, vi, beforeEach } from "vitest";
import { http } from "./http";
import { categoriesApi } from "./categories";
import type { Category, CategoryPayload, Task } from "../types";
import type { AxiosResponse } from "axios";

vi.mock("./http", () => ({
   http: {
      get: vi.fn(),
      post: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
   },
}));

describe("categoriesApi", () => {
   beforeEach(() => {
      vi.clearAllMocks();
   });

   const mockCategory: Category = {
      id: 1,
      name: "Teste",
      color: "#FFFFFF",
      is_protected: false,
   };

   const mockPayload: CategoryPayload = {
      name: "Teste",
      color: "#FFFFFF",
   };

   const mockCategories = Array.from({ length: 20 }, (_, index) => ({
      id: index + 1,
      name: `Category ${index + 1}`,
      color: "#ffffff",
   })) as Category[];

   const mockTasks = Array.from({ length: 20 }, (_, index) => ({
      id: index + 1,
      title: `Task ${index + 1}`,
   })) as Task[];

   it("index: deve buscar categorias", async () => {
      vi.mocked(http.get).mockResolvedValue({
         data: [mockCategory],
      } as AxiosResponse<Category[]>);

      const result = await categoriesApi.index();

      expect(http.get).toHaveBeenCalledWith("/api/categories");

      expect(result).toEqual([mockCategory]);
   });

   it("show: deve buscar uma categoria pelo ID", async () => {
      vi.mocked(http.get).mockResolvedValue({
         data: mockCategory,
      } as AxiosResponse<Category>);

      const result = await categoriesApi.show(1);

      expect(http.get).toHaveBeenCalledWith("/api/categories/1");

      expect(result).toEqual(mockCategory);
   });

   it("create: deve criar uma categoria", async () => {
      vi.mocked(http.post).mockResolvedValue({
         data: {
            message: "Categoria criada com sucesso",
            category: mockCategory,
         },
      } as AxiosResponse<{ message: string; category: Category }>);

      const result = await categoriesApi.create(mockPayload);

      expect(http.post).toHaveBeenCalledWith("/api/categories", mockPayload);

      expect(result).toEqual(mockCategory);
   });

   it("update: deve atualizar uma categoria", async () => {
      vi.mocked(http.put).mockResolvedValue({
         data: {
            message: "Categoria atualizada com sucesso",
            category: mockCategory,
         },
      } as AxiosResponse<{ message: string; category: Category }>);

      const result = await categoriesApi.update(1, mockPayload);

      expect(http.put).toHaveBeenCalledWith("/api/categories/1", mockPayload);
      expect(result).toEqual(mockCategory);
   });

   it("destroy: deve excluir uma categoria", async () => {
      vi.mocked(http.delete).mockResolvedValue({
         data: {
            mockTasks,
         },
      } as AxiosResponse);

      await categoriesApi.destroy(1);

      expect(http.delete).toHaveBeenCalledWith("/api/categories/1");
   });

   it("tasks: deve retornar todas as tasks de uma categoria", async () => {
      vi.mocked(http.get).mockResolvedValue({
         data: mockTasks,
      } as AxiosResponse<Task[]>);

      const result = await categoriesApi.tasks(1);

      expect(http.get).toHaveBeenCalledWith("/api/categories/1/tasks");
      expect(result).toEqual(mockTasks);
   });
});

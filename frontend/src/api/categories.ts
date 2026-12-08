import { http } from "./http";
import type { Category, CategoryPayload } from "@/types";

type CategoryResponse = {
   message: string;
   category: Category;
};

export const categoriesApi = {
   // GET
   index: () => http.get<Category[]>("/api/categories").then((r) => r.data),
   show: (id: number) =>
      http.get<Category>(`/api/categories/${id}`).then((r) => r.data),
   tasks: (id: number) =>
      http.get(`/api/categories/${id}/tasks`).then((r) => r.data),

   // POST
   create: (category: CategoryPayload) =>
      http
         .post<CategoryResponse>("/api/categories", category)
         .then((r) => r.data.category),

   // PUT
   update: (id: number, category: Partial<CategoryPayload>) =>
      http
         .put<CategoryResponse>(`/api/categories/${id}`, category)
         .then((r) => r.data.category),

   // DELETE
   destroy: (id: number) => http.delete<void>(`/api/categories/${id}`),
};

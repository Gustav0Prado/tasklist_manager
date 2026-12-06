import { http } from "./http";
import type { Category, CategoryPayload } from "@/types";

export const categoriesApi = {
  // GET
  index: () => http.get<Category>('/api/categories').then((r) => r.data),
  show: (id: number) => http.get<Category>(`/api/categories/${id}`).then((r) => r.data),

  // POST
  create: (category: CategoryPayload) => http.post('/api/categories', category).then((r) => r.data),

  // PUT
  update: (id: number, category: Partial<CategoryPayload>) => http.put(`/api/categories/${id}`, category).then((r) => r.data),

  // DELETE
  destroy: (id: number) => http.delete(`/api/categories/${id}`),
}

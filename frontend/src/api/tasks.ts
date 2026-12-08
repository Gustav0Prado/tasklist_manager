import { http } from "./http";
import type { Task, TaskPayload } from "../types";

type TaskResponse = {
   message: string;
   task: Task;
};

export const tasksApi = {
   // GET
   index: (date?: string, category_id?: number) =>
      http
         .get<Task[]>("/api/tasks", { params: { date, category_id } })
         .then((r) => r.data),
   show: (id: number) => http.get<Task>(`/api/tasks/${id}`).then((r) => r.data),
   upcoming: () => http.get<Task[]>("/api/tasks/upcoming").then((r) => r.data),
   recurring: () =>
      http.get<Task[]>("/api/tasks/recurring").then((r) => r.data),
   all: () => http.get<Task[]>("/api/tasks/all").then((r) => r.data),

   // POST
   create: (task: TaskPayload) =>
      http.post<TaskResponse>("/api/tasks", task).then((r) => r.data.task),
   toggle: (id: number, date: string) =>
      http.post<Task>(`/api/tasks/${id}/toggle`, { date }).then((r) => r.data),

   // PUT
   update: (id: number, task: Partial<TaskPayload>) =>
      http.put<TaskResponse>(`/api/tasks/${id}`, task).then((r) => r.data.task),

   // DELETE
   destroy: (id: number) => http.delete<void>(`/api/tasks/${id}`),
};

import { describe, it, expect, vi, beforeEach } from "vitest";
import { http } from "./http";
import { tasksApi } from "./tasks";
import type { Task } from "../types";
import type { AxiosResponse } from "axios";

vi.mock("./http", () => ({
   http: {
      get: vi.fn(),
      post: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
   },
}));

describe("tasksApi", () => {
   beforeEach(() => {
      vi.clearAllMocks();
   });

   const mockTask = {
      id: 1,
      title: "Teste",
   } as Task;

   const mockTasks = Array.from({ length: 20 }, (_, index) => ({
      id: index + 1,
      title: `Task ${index + 1}`,
   })) as Task[];

   it("index: deve buscar tarefas", async () => {
      vi.mocked(http.get).mockResolvedValue({
         data: [mockTask],
      } as AxiosResponse<Task[]>);

      const result = await tasksApi.index("2026-12-05", 2);

      expect(http.get).toHaveBeenCalledWith("/api/tasks", {
         params: {
            date: "2026-12-05",
            category_id: 2,
         },
      });

      expect(result).toEqual([mockTask]);
   });

   it("show: deve buscar uma tarefa pelo ID", async () => {
      vi.mocked(http.get).mockResolvedValue({
         data: mockTask,
      } as AxiosResponse<Task>);

      const result = await tasksApi.show(1);

      expect(http.get).toHaveBeenCalledWith("/api/tasks/1");
      expect(result).toEqual(mockTask);
   });

   it("create: deve criar uma tarefa", async () => {
      vi.mocked(http.post).mockResolvedValue({
         data: { message: "Task criada com sucesso", task: mockTask },
      } as AxiosResponse<{ message: string; task: Task }>);

      const result = await tasksApi.create(mockTask);

      expect(http.post).toHaveBeenCalledWith("/api/tasks", mockTask);

      expect(result).toEqual(mockTask);
   });

   it("update: deve atualizar uma tarefa", async () => {
      vi.mocked(http.put).mockResolvedValue({
         data: { message: "Task atualizada com sucesso", task: mockTask },
      } as AxiosResponse<{ message: string; task: Task }>);

      const result = await tasksApi.update(1, mockTask);

      expect(http.put).toHaveBeenCalledWith("/api/tasks/1", mockTask);

      expect(result).toEqual(mockTask);
   });

   it("upcoming: deve buscar as próximas tarefas", async () => {
      vi.mocked(http.get).mockResolvedValue({
         data: [mockTask],
      } as AxiosResponse<Task[]>);

      const result = await tasksApi.upcoming();

      expect(http.get).toHaveBeenCalledWith("/api/tasks/upcoming");
      expect(result).toEqual([mockTask]);
   });

   it("recurring: deve buscar as tarefas recorrentes", async () => {
      vi.mocked(http.get).mockResolvedValue({
         data: [mockTask],
      } as AxiosResponse<Task[]>);

      const result = await tasksApi.recurring();

      expect(http.get).toHaveBeenCalledWith("/api/tasks/recurring");
      expect(result).toEqual([mockTask]);
   });

   it("toggle: deve alternar a conclusão da tarefa", async () => {
      vi.mocked(http.post).mockResolvedValue({
         data: mockTask,
      } as AxiosResponse<Task>);

      const result = await tasksApi.toggle(1, "2026-12-05");

      expect(http.post).toHaveBeenCalledWith("/api/tasks/1/toggle", {
         date: "2026-12-05",
      });
      expect(result).toEqual(mockTask);
   });

   it("remove: deve excluir uma tarefa", async () => {
      vi.mocked(http.delete).mockResolvedValue({
         data: null,
      });

      await tasksApi.destroy(1);

      expect(http.delete).toHaveBeenCalledWith("/api/tasks/1");
   });

   it("all: retorna todas as tarefas", async () => {
      vi.mocked(http.get).mockResolvedValue({
         data: mockTasks,
      });

      const result = await tasksApi.all();

      expect(http.get).toHaveBeenCalledWith("/api/tasks/all");
      expect(result).toEqual(mockTasks);
   });
});

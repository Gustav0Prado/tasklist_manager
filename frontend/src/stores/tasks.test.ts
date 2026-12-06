import { describe, it, expect, beforeEach } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { useTasksStore } from "./tasks";
import { vi } from "vitest";
import { tasksApi } from "@/api/tasks";
import type { RecurrenceType, Task, TaskPayload } from "@/types";
import type { AxiosResponse } from "axios";

vi.mock("@/api/tasks", () => ({
   tasksApi: {
      index: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      destroy: vi.fn(),
      toggle: vi.fn(),
   },
}));

describe("Task Store", () => {
   beforeEach(() => {
      setActivePinia(createPinia());
   });

   it("carrega e armazena tarefas com sucesso", async () => {
      const tasksStore = useTasksStore();

      vi.mocked(tasksApi.index).mockResolvedValue([
         {
            id: 1,
            title: "teste",
            recurrence_type: "none",
         } as Task,
      ]);

      await tasksStore.storeFetch();

      expect(tasksStore.tasks).toHaveLength(1);
      expect(tasksStore.loading).toBe(false);
   });

   it("salva e atualiza tarefas com sucesso", async () => {
      const tasksStore = useTasksStore();

      const fakeTask: Task = {
         id: 1,
         title: "Teste",
         notes: null,
         category_id: null,
         category: null,
         date: "2026-12-06",
         time: "14:00",
         recurrence_type: "none",
         recurrence_days: null,
         done: false,
         occurrence_date: null,
      };

      const fakeTasks = [fakeTask];

      vi.mocked(tasksApi.index).mockResolvedValue(fakeTasks);
      vi.mocked(tasksApi.create).mockResolvedValue(fakeTask);

      await tasksStore.save(fakeTask);

      expect(tasksStore.tasks).toHaveLength(1);
      expect(tasksStore.loading).toBe(false);
   });

   it("remove tarefa com sucesso", async () => {
      const tasksStore = useTasksStore();

      const fakeTask: Task = {
         id: 1,
         title: "Teste",
         notes: null,
         category_id: null,
         category: null,
         date: "2026-12-06",
         time: "14:00",
         recurrence_type: "none",
         recurrence_days: null,
         done: false,
         occurrence_date: null,
      };

      const fakeTasks = [fakeTask];

      vi.mocked(tasksApi.index).mockResolvedValue([]);
      vi.mocked(tasksApi.create).mockResolvedValue(fakeTask);
      vi.mocked(tasksApi.destroy).mockResolvedValue({
         data: [],
         status: 200,
         statusText: "OK",
         headers: {},
         config: {
            headers: {} as AxiosResponse["config"]["headers"],
         },
      });

      await tasksStore.save(fakeTask);
      await tasksStore.remove(fakeTask.id);

      expect(tasksStore.tasks).toHaveLength(0);
      expect(tasksStore.loading).toBe(false);
   });
});

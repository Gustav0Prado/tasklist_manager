import { describe, it, expect, beforeEach, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { nextTick } from "vue";
import { useTasksStore } from "./tasks";
import { tasksApi } from "@/api/tasks";
import type { Task, TaskPayload } from "@/types";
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

const makeTask = (overrides: Partial<Task> = {}): Task => ({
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
   ...overrides,
});

const makePayload = (overrides: Partial<TaskPayload> = {}): TaskPayload => ({
   title: "Teste",
   notes: null,
   category_id: null,
   date: "2026-12-06",
   time: "14:00",
   recurrence_type: "none",
   recurrence_days: null,
   ...overrides,
});

describe("Tasks Store", () => {
   beforeEach(() => {
      setActivePinia(createPinia());
      vi.clearAllMocks();
   });

   it("inicia carregando e sem falha", () => {
      const tasksStore = useTasksStore();

      expect(tasksStore.loading).toBe(true);
      expect(tasksStore.hasFailed).toBe(false);
      expect(tasksStore.tasks).toEqual([]);
   });

   it("carrega e armazena tarefas com sucesso", async () => {
      const tasksStore = useTasksStore();
      const task = makeTask();

      vi.mocked(tasksApi.index).mockResolvedValue([task]);

      await tasksStore.storeFetch();

      expect(tasksStore.tasks).toEqual([task]);
      expect(tasksStore.loading).toBe(false);
      expect(tasksStore.hasFailed).toBe(false);
   });

   it("limpa a lista e marca falha quando o storeFetch falha", async () => {
      const tasksStore = useTasksStore();
      tasksStore.tasks = [makeTask()];

      vi.mocked(tasksApi.index).mockRejectedValue(new Error("falha"));

      await tasksStore.storeFetch();

      expect(tasksStore.tasks).toEqual([]);
      expect(tasksStore.hasFailed).toBe(true);
      expect(tasksStore.loading).toBe(false);
   });

   it("volta hasFailed para false após uma busca bem-sucedida", async () => {
      const tasksStore = useTasksStore();
      const task = makeTask();

      vi.mocked(tasksApi.index)
         .mockRejectedValueOnce(new Error("falha"))
         .mockResolvedValueOnce([task]);

      await tasksStore.storeFetch();
      expect(tasksStore.hasFailed).toBe(true);

      await tasksStore.storeFetch();

      expect(tasksStore.hasFailed).toBe(false);
      expect(tasksStore.tasks).toEqual([task]);
   });

   it("limpa a lista ao trocar a data ou a categoria", async () => {
      const tasksStore = useTasksStore();

      // A data inicial da store vem de `new Date()`; normaliza antes de trocar
      // para o teste não depender do dia/timezone de quem roda a suíte.
      tasksStore.date = "2020-01-01";
      await nextTick();

      tasksStore.tasks = [makeTask()];
      tasksStore.date = "2026-12-07";
      await nextTick();

      expect(tasksStore.tasks).toEqual([]);

      tasksStore.tasks = [makeTask()];
      tasksStore.categoryId = 2;
      await nextTick();

      expect(tasksStore.tasks).toEqual([]);
   });

   it("salva uma tarefa nova e recarrega a lista", async () => {
      const tasksStore = useTasksStore();
      const task = makeTask();
      const payload = makePayload();

      vi.mocked(tasksApi.create).mockResolvedValue(task);
      vi.mocked(tasksApi.index).mockResolvedValue([task]);

      const saved = await tasksStore.save(payload);

      expect(saved).toBe(true);
      expect(tasksApi.create).toHaveBeenCalledWith(payload);
      expect(tasksApi.index).toHaveBeenCalledTimes(1);
      expect(tasksStore.tasks).toEqual([task]);
   });

   it("atualiza uma tarefa existente quando recebe id", async () => {
      const tasksStore = useTasksStore();
      const task = makeTask();
      const payload = makePayload();

      vi.mocked(tasksApi.update).mockResolvedValue(task);
      vi.mocked(tasksApi.index).mockResolvedValue([task]);

      const saved = await tasksStore.save(payload, 1);

      expect(saved).toBe(true);
      expect(tasksApi.update).toHaveBeenCalledWith(1, payload);
   });

   it("retorna false e não altera a lista quando o save falha", async () => {
      const tasksStore = useTasksStore();
      const currentTask = makeTask();
      tasksStore.tasks = [currentTask];

      vi.mocked(tasksApi.create).mockRejectedValue(new Error("falha"));

      const saved = await tasksStore.save(makePayload());

      expect(saved).toBe(false);
      expect(tasksStore.tasks).toEqual([currentTask]);
      expect(tasksStore.hasFailed).toBe(false);
   });

   it("retorna true quando salva, mesmo se o storeFetch falhar", async () => {
      const tasksStore = useTasksStore();
      const task = makeTask();

      vi.mocked(tasksApi.create).mockResolvedValue(task);
      vi.mocked(tasksApi.index).mockRejectedValue(new Error("falha"));

      const saved = await tasksStore.save(makePayload());

      expect(saved).toBe(true);
      expect(tasksStore.hasFailed).toBe(true);
      expect(tasksStore.tasks).toEqual([]);
   });

   it("remove a tarefa localmente sem recarregar a lista", async () => {
      const tasksStore = useTasksStore();
      const task = makeTask();
      tasksStore.tasks = [task];

      vi.mocked(tasksApi.destroy).mockResolvedValue({} as AxiosResponse);

      await tasksStore.remove(task.id);

      expect(tasksApi.destroy).toHaveBeenCalledWith(task.id);
      expect(tasksApi.index).not.toHaveBeenCalled();
      expect(tasksStore.tasks).toEqual([]);
   });

   it("mantém a lista quando o remove falha", async () => {
      const tasksStore = useTasksStore();
      const task = makeTask();
      tasksStore.tasks = [task];

      vi.mocked(tasksApi.destroy).mockRejectedValue(new Error("falha"));

      await tasksStore.remove(task.id);

      expect(tasksStore.tasks).toEqual([task]);
   });

   it("inverte done de forma otimista e desfaz em caso de erro", async () => {
      const tasksStore = useTasksStore();
      const task = makeTask();

      vi.mocked(tasksApi.toggle).mockRejectedValue(new Error("falha"));

      await tasksStore.toggle(task);

      expect(tasksApi.toggle).toHaveBeenCalledWith(
         task.id,
         task.occurrence_date ?? tasksStore.date,
      );
      expect(task.done).toBe(false);
   });
});

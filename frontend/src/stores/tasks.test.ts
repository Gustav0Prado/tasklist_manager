import { describe, it, expect, beforeEach, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { nextTick } from "vue";
import { useTasksStore } from "./tasks";
import { tasksApi } from "@/api/tasks";
import { categoriesApi } from "@/api/categories";
import type { Task, TaskPayload } from "@/types";
import type { AxiosResponse } from "axios";

vi.mock("@/api/tasks", () => ({
   tasksApi: {
      index: vi.fn(),
      all: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      destroy: vi.fn(),
      toggle: vi.fn(),
   },
}));

vi.mock("@/api/categories", () => ({
   categoriesApi: {
      tasks: vi.fn(),
   },
}));

const { notifyMock } = vi.hoisted(() => ({
   notifyMock: vi.fn(),
}));

vi.mock("./ui", () => ({
   useUiStore: () => ({
      notify: notifyMock,
   }),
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

const mockTasks = [
   makeTask({ id: 1 }),
   makeTask({ id: 2, title: "Teste 2" }),
   makeTask({ id: 3, title: "Teste 3" }),
];

describe("Tasks Store", () => {
   let tasksStore: ReturnType<typeof useTasksStore>;

   beforeEach(() => {
      setActivePinia(createPinia());
      vi.clearAllMocks();

      tasksStore = useTasksStore();

      vi.mocked(tasksApi.index).mockResolvedValue(mockTasks);
      vi.mocked(tasksApi.all).mockResolvedValue(mockTasks);
      vi.mocked(categoriesApi.tasks).mockResolvedValue(mockTasks);

      vi.mocked(tasksApi.create).mockResolvedValue({} as Task);
      vi.mocked(tasksApi.update).mockResolvedValue({} as Task);
      vi.mocked(tasksApi.destroy).mockResolvedValue({} as AxiosResponse);
   });

   it("inicia carregando e sem falha", () => {
      expect(tasksStore.loading).toBe(true);
      expect(tasksStore.hasFailed).toBe(false);
      expect(tasksStore.tasks).toEqual([]);
   });

   describe("storeFetch", () => {
      it("carrega e armazena tarefas com sucesso", async () => {
         const task = makeTask();
         vi.mocked(tasksApi.index).mockResolvedValue([task]);

         await tasksStore.storeFetch();

         expect(tasksStore.tasks).toEqual([task]);
         expect(tasksStore.loading).toBe(false);
         expect(tasksStore.hasFailed).toBe(false);
      });

      it("limpa a lista e marca falha quando a busca falha", async () => {
         tasksStore.tasks = [makeTask()];
         vi.mocked(tasksApi.index).mockRejectedValue(new Error("falha"));

         await tasksStore.storeFetch();

         expect(tasksStore.tasks).toEqual([]);
         expect(tasksStore.hasFailed).toBe(true);
         expect(tasksStore.loading).toBe(false);
         expect(notifyMock).toHaveBeenCalledWith(expect.any(String), "error");
      });

      it("volta hasFailed para false após uma busca bem-sucedida", async () => {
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
   });

   describe("storeFetchCategory", () => {
      it("carrega tarefas da categoria e atualiza os estados", async () => {
         const task = makeTask();

         vi.mocked(categoriesApi.tasks).mockResolvedValue([task]);

         await tasksStore.storeFetchCategory(10);

         expect(categoriesApi.tasks).toHaveBeenCalledWith(10);
         expect(tasksStore.tasks).toEqual([task]);
         expect(tasksStore.categoryId).toBe(10);
         expect(tasksStore.mode).toBe("category");
         expect(tasksStore.hasFailed).toBe(false);
         expect(tasksStore.loading).toBe(false);
      });

      it("limpa a lista, marca falha e notifica quando ocorre erro", async () => {
         tasksStore.tasks = mockTasks;
         vi.mocked(categoriesApi.tasks).mockRejectedValue(new Error("falha"));

         await tasksStore.storeFetchCategory(10);

         expect(tasksStore.tasks).toEqual([]);
         expect(tasksStore.hasFailed).toBe(true);
         expect(tasksStore.loading).toBe(false);
         expect(notifyMock).toHaveBeenCalledWith(expect.any(String), "error");
      });
   });

   describe("storeFetchAll", () => {
      it("carrega todas as tarefas e atualiza os estados", async () => {
         const task = makeTask();

         vi.mocked(tasksApi.all).mockResolvedValue([task]);

         await tasksStore.storeFetchAll();

         expect(tasksApi.all).toHaveBeenCalledOnce();
         expect(tasksStore.tasks).toEqual([task]);
         expect(tasksStore.categoryId).toBeNull();
         expect(tasksStore.mode).toBe("all");
         expect(tasksStore.hasFailed).toBe(false);
         expect(tasksStore.loading).toBe(false);
      });

      it("limpa a lista, marca falha e notifica quando ocorre erro", async () => {
         tasksStore.tasks = mockTasks;
         vi.mocked(tasksApi.all).mockRejectedValue(new Error("falha"));

         await tasksStore.storeFetchAll();

         expect(tasksStore.tasks).toEqual([]);
         expect(tasksStore.hasFailed).toBe(true);
         expect(tasksStore.loading).toBe(false);
         expect(notifyMock).toHaveBeenCalledWith(expect.any(String), "error");
      });
   });

   describe("retry", () => {
      it("em modo all chama storeFetchAll", async () => {
         await tasksStore.storeFetchAll();
         vi.mocked(tasksApi.all).mockClear();

         await tasksStore.retry();

         expect(tasksApi.all).toHaveBeenCalledOnce();
      });

      it("em modo category chama storeFetchCategory com o ID atual", async () => {
         await tasksStore.storeFetchCategory(10);
         vi.mocked(categoriesApi.tasks).mockClear();

         await tasksStore.retry();

         expect(categoriesApi.tasks).toHaveBeenCalledWith(10);
      });

      it("em modo day chama storeFetch", async () => {
         await tasksStore.storeFetch();
         vi.mocked(tasksApi.index).mockClear();

         await tasksStore.retry();

         expect(tasksApi.index).toHaveBeenCalledOnce();
      });
   });

   describe("save", () => {
      it("salva uma tarefa nova e recarrega a lista", async () => {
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
         const task = makeTask();
         const payload = makePayload();

         vi.mocked(tasksApi.update).mockResolvedValue(task);
         vi.mocked(tasksApi.index).mockResolvedValue([task]);

         const saved = await tasksStore.save(payload, 1);

         expect(saved).toBe(true);
         expect(tasksApi.update).toHaveBeenCalledWith(1, payload);
      });

      it("recarrega todas as tarefas quando está no modo all", async () => {
         await tasksStore.storeFetchAll();
         vi.mocked(tasksApi.all).mockClear();

         await tasksStore.save(makePayload());

         expect(tasksApi.all).toHaveBeenCalledOnce();
         expect(tasksApi.index).not.toHaveBeenCalled();
      });

      it("recarrega a categoria atual quando está no modo category", async () => {
         await tasksStore.storeFetchCategory(10);
         vi.mocked(categoriesApi.tasks).mockClear();

         await tasksStore.save(makePayload());

         expect(categoriesApi.tasks).toHaveBeenCalledWith(10);
         expect(tasksApi.index).not.toHaveBeenCalled();
      });

      it("recarrega o dia atual quando está no modo day", async () => {
         await tasksStore.storeFetch();
         vi.mocked(tasksApi.index).mockClear();

         await tasksStore.save(makePayload());

         expect(tasksApi.index).toHaveBeenCalledOnce();
      });

      it("retorna false e não altera a lista quando o save falha", async () => {
         const currentTask = makeTask();
         tasksStore.tasks = [currentTask];

         vi.mocked(tasksApi.create).mockRejectedValue(new Error("falha"));

         const saved = await tasksStore.save(makePayload());

         expect(saved).toBe(false);
         expect(tasksStore.tasks).toEqual([currentTask]);
         expect(tasksStore.hasFailed).toBe(false);
      });

      it("retorna true quando salva, mesmo se o storeFetch falhar", async () => {
         const task = makeTask();

         vi.mocked(tasksApi.create).mockResolvedValue(task);
         vi.mocked(tasksApi.index).mockRejectedValue(new Error("falha"));

         const saved = await tasksStore.save(makePayload());

         expect(saved).toBe(true);
         expect(tasksStore.hasFailed).toBe(true);
         expect(tasksStore.tasks).toEqual([]);
      });
   });

   describe("remove", () => {
      it.each(["all", "category", "day"] as const)(
         "remove a tarefa localmente no modo %s",
         async (mode) => {
            tasksStore.mode = mode;
            tasksStore.tasks = mockTasks;

            await tasksStore.remove(2);

            expect(tasksApi.destroy).toHaveBeenCalledWith(2);
            expect(tasksStore.tasks).toEqual([mockTasks[0], mockTasks[2]]);
         },
      );

      it("mantém a lista quando o remove falha", async () => {
         const task = makeTask();
         tasksStore.tasks = [task];

         vi.mocked(tasksApi.destroy).mockRejectedValue(new Error("falha"));

         await tasksStore.remove(task.id);

         expect(tasksStore.tasks).toEqual([task]);
      });
   });

   describe("troca de modo", () => {
      it("limpa a lista anterior antes de buscar uma categoria", async () => {
         tasksStore.tasks = mockTasks;

         vi.mocked(categoriesApi.tasks).mockImplementation(async () => {
            expect(tasksStore.tasks).toEqual([]);
            return mockTasks;
         });

         await tasksStore.storeFetchCategory(10);
      });

      it("limpa a lista anterior antes de buscar todas as tarefas", async () => {
         tasksStore.tasks = mockTasks;

         vi.mocked(tasksApi.all).mockImplementation(async () => {
            expect(tasksStore.tasks).toEqual([]);
            return mockTasks;
         });

         await tasksStore.storeFetchAll();
      });

      it("limpa a lista anterior antes de buscar o dia", async () => {
         await tasksStore.storeFetchAll();
         tasksStore.tasks = mockTasks;

         vi.mocked(tasksApi.index).mockImplementation(async () => {
            expect(tasksStore.tasks).toEqual([]);
            return mockTasks;
         });

         await tasksStore.storeFetch();
      });
   });

   it("limpa a lista ao trocar a data ou a categoria", async () => {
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

   describe("applyFilters", () => {
      it("busca todas as tarefas e filtra por categoria e recorrência", async () => {
         const matching = makeTask({
            id: 10,
            category_id: 1,
            recurrence_type: "daily",
         });
         const wrongCategory = makeTask({
            id: 11,
            category_id: 2,
            recurrence_type: "daily",
         });
         const wrongRecurrence = makeTask({
            id: 12,
            category_id: 1,
            recurrence_type: "weekly",
         });

         vi.mocked(tasksApi.all).mockResolvedValue([
            matching,
            wrongCategory,
            wrongRecurrence,
         ]);

         await tasksStore.applyFilters({
            date: null,
            categoryId: 1,
            recurrenceType: "daily",
         });

         expect(tasksApi.all).toHaveBeenCalledOnce();
         expect(tasksStore.tasks).toEqual([matching]);
         expect(tasksStore.mode).toBe("filtered");
         expect(tasksStore.filterActive).toBe(true);
         expect(tasksStore.hasFailed).toBe(false);
         expect(tasksStore.loading).toBe(false);
      });

      it("filtra sem categoria e sem repetição", async () => {
         const matching = makeTask({
            id: 13,
            category_id: null,
            recurrence_type: "none",
         });
         const categorized = makeTask({
            id: 14,
            category_id: 1,
            recurrence_type: "none",
         });

         vi.mocked(tasksApi.all).mockResolvedValue([matching, categorized]);

         await tasksStore.applyFilters({
            date: null,
            categoryId: "none",
            recurrenceType: "none",
         });

         expect(tasksStore.tasks).toEqual([matching]);
      });

      it("busca pela data informada ao filtrar por dia", async () => {
         await tasksStore.applyFilters({
            date: "2026-12-19",
            categoryId: "all",
            recurrenceType: "all",
         });

         expect(tasksApi.index).toHaveBeenCalledWith("2026-12-19");
         expect(tasksApi.all).not.toHaveBeenCalled();
      });

      it("reaplica os filtros no refresh e marca falha quando a busca falha", async () => {
         await tasksStore.applyFilters({
            date: "2026-12-19",
            categoryId: "all",
            recurrenceType: "all",
         });
         vi.mocked(tasksApi.index).mockClear();

         await tasksStore.refresh();

         expect(tasksApi.index).toHaveBeenCalledWith("2026-12-19");

         vi.mocked(tasksApi.index).mockRejectedValue(new Error("falha"));

         await tasksStore.refresh();

         expect(tasksStore.tasks).toEqual([]);
         expect(tasksStore.hasFailed).toBe(true);
         expect(notifyMock).toHaveBeenCalledWith(expect.any(String), "error");
      });
   });

   describe("resetFilters", () => {
      it("restaura a lista original, o modo e limpa o estado de filtro", async () => {
         const original = [
            makeTask({ id: 1, category_id: null }),
            makeTask({ id: 2, category_id: 1 }),
         ];
         vi.mocked(tasksApi.index).mockResolvedValue(original);
         await tasksStore.storeFetch();

         vi.mocked(tasksApi.all).mockResolvedValue(original);
         await tasksStore.applyFilters({
            date: null,
            categoryId: "none",
            recurrenceType: "all",
         });

         expect(tasksStore.tasks).toEqual([original[0]]);
         expect(tasksStore.mode).toBe("filtered");

         tasksStore.resetFilters();

         expect(tasksStore.tasks).toEqual(original);
         expect(tasksStore.mode).toBe("day");
         expect(tasksStore.filterActive).toBe(false);
         expect(tasksStore.tasks_no_filter).toEqual([]);
      });

      it("não restaura snapshot antigo ao resetar depois de trocar de modo", async () => {
         const dayTasks = [makeTask({ id: 1 })];
         const allTasks = [makeTask({ id: 2, title: "Outra" })];

         vi.mocked(tasksApi.index).mockResolvedValue(dayTasks);
         await tasksStore.storeFetch();

         vi.mocked(tasksApi.all).mockResolvedValue(dayTasks);
         await tasksStore.applyFilters({
            date: null,
            categoryId: "all",
            recurrenceType: "all",
         });

         vi.mocked(tasksApi.all).mockResolvedValue(allTasks);
         await tasksStore.storeFetchAll();

         tasksStore.resetFilters();

         expect(tasksStore.tasks).toEqual(allTasks);
         expect(tasksStore.mode).toBe("all");
      });
   });

   it("inverte done de forma otimista e desfaz em caso de erro", async () => {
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

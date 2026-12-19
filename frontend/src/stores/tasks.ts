import { defineStore } from "pinia";
import { ref, watch } from "vue";
import { format } from "date-fns";
import { tasksApi } from "@/api/tasks";
import { apiError } from "@/api/http";
import { useUiStore } from "./ui";
import { nextTick } from "vue";

import { type RecurrenceType, type Task, type TaskPayload } from "@/types";
import { categoriesApi } from "@/api/categories";

export type CategoryFilter = "all" | "none" | number;
export type RecurrenceFilter = "all" | RecurrenceType;

export type TaskFilters = {
   date: string | null;
   categoryId: CategoryFilter;
   recurrenceType: RecurrenceFilter;
};

export const useTasksStore = defineStore("tasks", () => {
   type FetchMode =
      "day" | "category" | "all" | "upcoming" | "recurring" | "filtered";

   const ui = useUiStore();
   const tasks = ref<Task[]>([]);
   const tasks_no_filter = ref<Task[]>([]);
   const loading = ref<boolean>(true);
   const hasFailed = ref<boolean>(false);
   const date = ref<string>(format(new Date(), "yyyy-MM-dd"));
   const categoryId = ref<number | null>(null);
   const toggling = ref(new Set<string>());
   const mode = ref<FetchMode>("day");
   const filters = ref<TaskFilters>({
      date: null,
      categoryId: "all",
      recurrenceType: "all",
   });
   const filterActive = ref(false);
   let modeBeforeFilter: FetchMode = "day";

   function cloneTasks(list: Task[]): Task[] {
      return list.map((task) => ({
         ...task,
         category: task.category ? { ...task.category } : null,
         recurrence_days: task.recurrence_days
            ? [...task.recurrence_days]
            : null,
      }));
   }

   watch([date, categoryId], () => {
      tasks.value = [];
   });

   async function storeFetch() {
      tasks.value = [];
      mode.value = "day";
      filterActive.value = false;
      tasks_no_filter.value = [];
      categoryId.value = null;
      loading.value = true;

      try {
         tasks.value = await tasksApi.index();
         hasFailed.value = false;
      } catch (e) {
         tasks.value = [];
         hasFailed.value = true;
         ui.notify(apiError(e), "error");
      } finally {
         loading.value = false;
      }
   }

   async function storeFetchCategory(id: number) {
      mode.value = "category";
      filterActive.value = false;
      tasks_no_filter.value = [];
      categoryId.value = id;

      await nextTick();
      tasks.value = [];
      loading.value = true;

      try {
         tasks.value = await categoriesApi.tasks(id);
         hasFailed.value = false;
      } catch (e) {
         tasks.value = [];
         hasFailed.value = true;
         ui.notify(apiError(e), "error");
      } finally {
         loading.value = false;
      }
   }

   async function storeFetchAll() {
      mode.value = "all";
      filterActive.value = false;
      tasks_no_filter.value = [];
      categoryId.value = null;

      await nextTick();
      tasks.value = [];
      loading.value = true;

      try {
         tasks.value = await tasksApi.all();
         hasFailed.value = false;
      } catch (e) {
         tasks.value = [];
         hasFailed.value = true;
         ui.notify(apiError(e), "error");
      } finally {
         loading.value = false;
      }
   }

   async function storeFetchUpcoming() {
      mode.value = "upcoming";
      filterActive.value = false;
      tasks_no_filter.value = [];
      categoryId.value = null;

      await nextTick();
      tasks.value = [];
      loading.value = true;

      try {
         tasks.value = await tasksApi.upcoming();
         hasFailed.value = false;
      } catch (e) {
         tasks.value = [];
         hasFailed.value = true;
         ui.notify(apiError(e), "error");
      } finally {
         loading.value = false;
      }
   }

   async function storeFetchRecurring() {
      mode.value = "recurring";
      filterActive.value = false;
      tasks_no_filter.value = [];
      categoryId.value = null;

      await nextTick();
      tasks.value = [];
      loading.value = true;

      try {
         tasks.value = await tasksApi.recurring();
         hasFailed.value = false;
      } catch (e) {
         tasks.value = [];
         hasFailed.value = true;
         ui.notify(apiError(e), "error");
      } finally {
         loading.value = false;
      }
   }

   async function applyFilters(next: TaskFilters) {
      if (!filterActive.value) {
         modeBeforeFilter = mode.value;
         tasks_no_filter.value = cloneTasks(tasks.value);
      }

      mode.value = "filtered";
      filterActive.value = true;
      filters.value = { ...next };

      await nextTick();
      tasks.value = [];
      loading.value = true;

      try {
         const base = next.date
            ? await tasksApi.index(next.date)
            : await tasksApi.all();

         tasks.value = base.filter((task) => {
            const matchesCategory =
               next.categoryId === "all" ||
               (next.categoryId === "none"
                  ? task.category_id === null
                  : task.category_id === next.categoryId);

            const matchesRecurrence =
               next.recurrenceType === "all" ||
               task.recurrence_type === next.recurrenceType;

            return matchesCategory && matchesRecurrence;
         });

         hasFailed.value = false;
      } catch (e) {
         tasks.value = [];
         hasFailed.value = true;
         ui.notify(apiError(e), "error");
      } finally {
         loading.value = false;
      }
   }

   function resetFilters() {
      if (!filterActive.value) return;

      tasks.value = cloneTasks(tasks_no_filter.value);
      tasks_no_filter.value = [];
      filters.value = {
         date: null,
         categoryId: "all",
         recurrenceType: "all",
      };
      filterActive.value = false;
      mode.value = modeBeforeFilter;
   }

   async function refresh() {
      if (mode.value === "filtered") {
         return applyFilters(filters.value);
      }

      if (mode.value === "all") {
         return storeFetchAll();
      }

      if (mode.value === "upcoming") {
         return storeFetchUpcoming();
      }

      if (mode.value === "recurring") {
         return storeFetchRecurring();
      }

      if (mode.value === "category" && categoryId.value != null) {
         return storeFetchCategory(categoryId.value);
      }

      return storeFetch();
   }

   async function retry() {
      await refresh();
   }

   async function save(task: TaskPayload, id?: number): Promise<boolean> {
      try {
         if (id != null) {
            await tasksApi.update(id, task);
         } else {
            await tasksApi.create(task);
         }

         ui.notify("Tarefa salva com sucesso!", "success");
         await refresh();

         return true;
      } catch (e) {
         ui.notify(apiError(e), "error");
         return false;
      }
   }

   async function remove(id: number) {
      try {
         await tasksApi.destroy(id);
         ui.notify("Tarefa removida com sucesso!", "success");

         tasks.value = tasks.value.filter((task) => task.id !== id);
      } catch (e) {
         ui.notify(apiError(e), "error");
      }
   }

   function isToggling(task: Task): boolean {
      return toggling.value.has(
         `${task.id}:${task.occurrence_date ?? date.value}`,
      );
   }

   async function toggle(currentTask: Task) {
      const day = currentTask.occurrence_date ?? date.value;
      const key = `${currentTask.id}:${day}`;

      if (toggling.value.has(key)) return;

      toggling.value.add(key);
      currentTask.done = !currentTask.done;

      try {
         await tasksApi.toggle(currentTask.id, day);
      } catch (e) {
         currentTask.done = !currentTask.done;
         ui.notify(apiError(e), "error");
      } finally {
         toggling.value.delete(key);
      }
   }

   return {
      tasks,
      tasks_no_filter,
      loading,
      hasFailed,
      date,
      categoryId,

      mode,
      filters,
      filterActive,
      refresh,
      retry,

      storeFetch,
      storeFetchCategory,
      storeFetchAll,
      storeFetchUpcoming,
      storeFetchRecurring,
      applyFilters,
      resetFilters,
      save,
      remove,
      isToggling,
      toggle,
   };
});

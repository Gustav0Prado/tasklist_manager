import { defineStore } from "pinia";
import { ref, watch } from "vue";
import { format } from "date-fns";
import { type Task, type TaskPayload } from "@/types";
import { tasksApi } from "@/api/tasks";
import { apiError } from "@/api/http";
import { useUiStore } from "./ui";

export const useTasksStore = defineStore("tasks", () => {
   const ui = useUiStore();

   const tasks = ref<Task[]>([]);
   const loading = ref<boolean>(true);
   const hasFailed = ref<boolean>(false);
   const date = ref<string>(format(new Date(), "yyyy-MM-dd"));
   const categoryId = ref<number | null>(null);
   const toggling = ref(new Set<string>());

   watch([date, categoryId], () => {
      tasks.value = [];
   });

   async function storeFetch() {
      loading.value = true;

      try {
         tasks.value = await tasksApi.index(
            date.value,
            categoryId.value ?? undefined,
         );
         hasFailed.value = false;
      } catch (e) {
         tasks.value = [];
         hasFailed.value = true;
         ui.notify(apiError(e), "error");
      } finally {
         loading.value = false;
      }
   }

   async function save(task: TaskPayload, id?: number): Promise<boolean> {
      try {
         if (id != null) {
            await tasksApi.update(id, task);
         } else {
            await tasksApi.create(task);
         }

         ui.notify("Tarefa salva com sucesso!", "success");
         await storeFetch();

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
      loading,
      hasFailed,
      date,
      categoryId,

      storeFetch,
      save,
      remove,
      isToggling,
      toggle,
   };
});

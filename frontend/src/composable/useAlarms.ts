import { apiError } from "@/api/http";
import { tasksApi } from "@/api/tasks";
import { useAlarmsStore } from "@/stores/alarms";
import { useUiStore } from "@/stores/ui";
import type { Task } from "@/types";
import { format } from "date-fns/format";
import { onMounted, onUnmounted } from "vue";

export function useAlarms() {
   let intervalId = 0;

   const uiStore = useUiStore();
   const alarmsStore = useAlarmsStore();

   async function checkAlarms() {
      const now = new Date();
      const today = format(now, "yyyy-MM-dd");

      let tasks: Task[];

      try {
         tasks = await tasksApi.index(today);
      } catch {
         return;
      }

      const eligibleTasks = tasks.filter((task) => {
         if (task.done || !task.time || task.occurrence_date !== today) {
            return false;
         }

         return alarmsStore.claim(task, today, now);
      });

      const notificationsAvailable = typeof Notification !== "undefined";

      for (const task of eligibleTasks) {
         uiStore.showAlarm(task);

         if (notificationsAvailable && Notification.permission === "granted") {
            try {
               new Notification("Lembrete de tarefa", {
                  body: task.title,
               });
            } catch (e) {
               uiStore.notify(apiError(e), "error");
            }
         }
      }
   }

   onMounted(() => {
      checkAlarms();
      intervalId = setInterval(checkAlarms, 30000);
   });

   onUnmounted(() => {
      clearInterval(intervalId);
   });
}

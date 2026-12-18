import { defineStore } from "pinia";
import { ref } from "vue";
import { format } from "date-fns";
import type { Task } from "@/types";

const ALARM_WINDOW_MS = 2 * 60 * 1000;
const SNOOZE_DURATION_MS = 10 * 60 * 1000;

function triggeredKey(task: Task, date: string): string {
   return `${task.id}:${date}:${task.time}`;
}

function snoozeKey(taskId: number, date: string): string {
   return `${taskId}:${date}`;
}

export const useAlarmsStore = defineStore("alarms", () => {
   const triggered = ref(new Set<string>());
   const snoozedUntil = ref(new Map<string, number>());

   function snooze(task: Task, now = new Date()) {
      const date = format(now, "yyyy-MM-dd");

      snoozedUntil.value.set(
         snoozeKey(task.id, date),
         now.getTime() + SNOOZE_DURATION_MS,
      );
   }

   function claim(task: Task, date: string, now = new Date()): boolean {
      if (!task.time) return false;

      const key = triggeredKey(task, date);
      const taskSnoozeKey = snoozeKey(task.id, date);
      const snoozeUntil = snoozedUntil.value.get(taskSnoozeKey);

      if (snoozeUntil !== undefined) {
         if (now.getTime() < snoozeUntil) return false;

         snoozedUntil.value.delete(taskSnoozeKey);
         triggered.value.delete(key);
      } else {
         const scheduled = new Date(`${date}T${task.time}:00`);
         const difference = now.getTime() - scheduled.getTime();

         if (difference < 0 || difference > ALARM_WINDOW_MS) return false;
      }

      if (triggered.value.has(key)) return false;

      triggered.value.add(key);
      return true;
   }

   return {
      triggered,
      snoozedUntil,
      snooze,
      claim,
   };
});

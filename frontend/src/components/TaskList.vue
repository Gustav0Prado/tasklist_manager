<template>
   <v-container class="flex flex-col gap-2">
      <div
         v-for="(tasks, group) in groupedTasks"
         :key="group"
         class="flex flex-col gap-2"
      >
         <h2 v-if="group != 'Todas'">{{ formatGroup(group) }}</h2>
         <TaskItem
            v-for="task in tasks"
            :key="task.id"
            :item="task"
            :hideDate="hideDate"
            :hideCheck="hideCheck"
         />
      </div>

      <v-container class="text-center px-30 pt-10"
         >Nenhuma tarefa para mais tarde. Use o botão + para
         adicionar.</v-container
      >
   </v-container>
</template>

<script setup lang="ts">
import { type groupOption, type Task } from "@/types";
import TaskItem from "./TaskItem.vue";
import { computed } from "vue";
import { formatDate, parse, getYear } from "date-fns";
import { ptBR } from "date-fns/locale";

const props = withDefaults(
   defineProps<{
      items: Task[];
      hideDate?: boolean;
      hideCheck?: boolean;
      groupBy?: groupOption;
   }>(),
   {
      hideDate: false,
      hideCheck: false,
      groupBy: "none",
   },
);

const groupedTasks = computed(() => {
   if (props.groupBy === "none") {
      return { Todas: [...props.items] };
   }

   const groups: Record<string, Task[]> = {
      Nenhuma: [],
   };

   for (const task of props.items) {
      const key =
         props.groupBy === "category"
            ? (task.category?.name ?? "Nenhuma")
            : (task[props.groupBy] ?? "Nenhuma");

      (groups[key] ??= []).push(task);
   }

   return Object.fromEntries(
      Object.entries(groups)
         .filter(([key, tasks]) => key !== "Nenhuma" || tasks.length > 0)
         .sort(([a], [b]) => a.localeCompare(b)),
   );
});

function formatGroup(group: string): string {
   if (props.groupBy === "category") return group;

   if (group === "Nenhuma" || group === "Todas") return group;

   const currentYear = getYear(new Date());
   const dateYear = parse(group, "yyyy-MM-dd", new Date()).getFullYear();

   return dateYear === currentYear
      ? formatDate(group, "d 'de' MMM.", { locale: ptBR })
      : formatDate(group, "d 'de' MMM. yyyy", { locale: ptBR });
}
</script>

<template>
   <v-container class="flex flex-col gap-2">
      <TaskItem v-for="item in items" :key="item.title" :item="item" hideDate />
      <v-container class="text-center px-30 pt-10"
         >Nenhuma tarefa para mais tarde. Use o botão + para
         adicionar.</v-container
      >
   </v-container>
</template>

<script setup lang="ts">
import { type Task } from "@/types";
import TaskItem from "./TaskItem.vue";

withDefaults(
   defineProps<{
      items: Task[] | null;
      hideDate?: boolean;
   }>(),
   {
      items: null,
      hideDate: true,
   },
);
</script>

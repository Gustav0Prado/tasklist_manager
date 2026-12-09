<template>
   <v-container>
      <h1 class="px-5">Hoje</h1>
      <v-skeleton-loader v-if="taskStore.loading" type="list-item-two-line@4" />
      <TaskList :items="taskList" hideDate />
   </v-container>
</template>

<script setup lang="ts">
import TaskList from "@/components/TaskList.vue";
import { useTasksStore } from "@/stores/tasks";
import { computed, onMounted } from "vue";
import { type Task } from "@/types";

const taskStore = useTasksStore();
const taskList = computed<Task[]>(() => taskStore.tasks);

onMounted(async () => {
   await taskStore.storeFetch();
});
</script>

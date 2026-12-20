<template>
   <TaskView
      title="Todas"
      :loading="loading"
      :taskList="taskList"
      empty-message="Nenhuma tarefa cadastrada. Use o botão + para adicionar."
   />
</template>

<script setup lang="ts">
import { useTasksStore } from "@/stores/tasks";
import { computed, onMounted } from "vue";
import { type Task } from "@/types";
import TaskView from "@/components/TaskView.vue";

const taskStore = useTasksStore();
const taskList = computed<Task[]>(() => taskStore.tasks);
const loading = computed<boolean>(() => taskStore.loading);

onMounted(async () => {
   await taskStore.storeFetchAll();
});
</script>

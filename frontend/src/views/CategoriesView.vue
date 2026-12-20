<template>
   <TaskView
      title="Tarefas por categoria"
      :loading="loading"
      :taskList="taskList"
      groupBy="category"
      empty-message="Nenhuma tarefa cadastrada. Use o botão + para adicionar."
   />
</template>

<script setup lang="ts">
import TaskView from "@/components/TaskView.vue";
import { useTasksStore } from "@/stores/tasks";
import { type Task } from "@/types";
import { computed, onMounted } from "vue";

const tasksStore = useTasksStore();
const taskList = computed<Task[]>(() => tasksStore.tasks);
const loading = computed<boolean>(() => tasksStore.loading);

onMounted(async () => {
   await tasksStore.storeFetchAll();
});
</script>

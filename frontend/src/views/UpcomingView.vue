<template>
   <TaskView
      title="Próximas"
      :loading="loading"
      :taskList="taskList"
      groupBy="occurrence_date"
      empty-message="Nenhuma tarefa para mais tarde. Use o botão + para adicionar."
   />
</template>

<script setup lang="ts">
import { useTasksStore } from "@/stores/tasks";
import { computed, onMounted } from "vue";
import TaskView from "@/components/TaskView.vue";
import { type Task } from "@/types";

const taskStore = useTasksStore();
const taskList = computed<Task[]>(() => taskStore.tasks);
const loading = computed<boolean>(() => taskStore.loading);

onMounted(async () => {
   await taskStore.storeFetchUpcoming();
});
</script>

<template>
   <TaskView
      title="Hoje"
      :loading="showLoading"
      :hideDate="true"
      :taskList="taskList"
      empty-message="Nenhuma tarefa para hoje. Use o botão + para adicionar."
   />
</template>

<script setup lang="ts">
import { useTasksStore } from "@/stores/tasks";
import { computed, onMounted, ref } from "vue";
import TaskView from "@/components/TaskView.vue";
import { type Task } from "@/types";

const taskStore = useTasksStore();
const taskList = computed<Task[]>(() => taskStore.tasks);
const hasLoaded = ref(false);
const showLoading = computed(() => taskStore.loading && !hasLoaded.value);

onMounted(async () => {
   await taskStore.storeFetch();
   hasLoaded.value = true;
});
</script>

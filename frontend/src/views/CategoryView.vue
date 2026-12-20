<template>
   <TaskView
      title=""
      :loading="loading"
      :taskList="taskList"
      empty-message="Nenhuma tarefa nesta categoria. Use o botão + para adicionar."
   />
</template>

<script setup lang="ts">
import TaskView from "@/components/TaskView.vue";
import { useTasksStore } from "@/stores/tasks";
import { type Task } from "@/types";
import { computed, watch } from "vue";

const props = defineProps<{
   id: string;
}>();

const tasksStore = useTasksStore();
const taskList = computed<Task[]>(() => tasksStore.tasks);
const loading = computed<boolean>(() => tasksStore.loading);

watch(
   () => props.id,
   (id) => tasksStore.storeFetchCategory(Number(id)),
   { immediate: true },
);
</script>

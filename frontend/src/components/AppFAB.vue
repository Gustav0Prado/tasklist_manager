<template>
   <v-btn
      v-if="!hasFailed"
      :icon="icon"
      variant="flat"
      class="fixed bottom-6 z-9999 bg-primary/30 text-primary hover:bg-primary/40"
      :style="{ right: `${pos * 4}px` }"
   />

   <v-btn
      v-else
      icon="mdi-autorenew"
      variant="flat"
      class="fixed bottom-6 z-9999 bg-primary/30 text-primary hover:bg-primary/40"
      :style="{ right: `${pos * 4}px` }"
      @click="tasksStore.retry()"
   />
</template>

<script setup lang="ts">
import { useTasksStore } from "@/stores/tasks";
import { computed } from "vue";

withDefaults(
   defineProps<{
      icon?: string;
      pos?: number;
   }>(),
   {
      icon: "mdi-plus",
      pos: 6,
   },
);

const tasksStore = useTasksStore();
const hasFailed = computed<boolean>(() => tasksStore.hasFailed);
</script>

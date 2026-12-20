<template>
   <v-btn
      v-if="!hasFailed"
      :icon="icon"
      :aria-label="label"
      variant="flat"
      size="large"
      class="fixed bottom-6 z-9999 bg-primary/30 text-primary hover:bg-primary/40"
      :style="{ right: `${pos * 4}px` }"
   />

   <v-btn
      v-else
      icon="mdi-autorenew"
      aria-label="Tentar novamente"
      variant="flat"
      size="large"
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
      label?: string;
   }>(),
   {
      icon: "mdi-plus",
      pos: 6,
      label: "Adicionar",
   },
);

const tasksStore = useTasksStore();
const hasFailed = computed<boolean>(() => tasksStore.hasFailed);
</script>

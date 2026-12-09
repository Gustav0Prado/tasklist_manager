<template>
   <v-container>
      <h1 class="px-5">{{ title }}</h1>
      <v-skeleton-loader v-if="showSkeleton" type="list-item-two-line@4" />
      <TaskList
         v-else
         :items="taskList"
         :hideDate="hideDate"
         :hideCheck="hideCheck"
         :groupBy="groupBy"
      />
   </v-container>
</template>

<script setup lang="ts">
import TaskList from "./TaskList.vue";
import type { groupOption, Task } from "@/types";
import { ref, watch } from "vue";

const props = withDefaults(
   defineProps<{
      title: string;
      loading: boolean;
      hideDate?: boolean;
      hideCheck?: boolean;
      groupBy?: groupOption;
      taskList: Task[];
   }>(),
   {
      hideDate: false,
      hideCheck: false,
      groupBy: "none",
   },
);

const showSkeleton = ref(props.loading);

watch(
   () => props.loading,
   (loading) => {
      if (loading) {
         showSkeleton.value = true;
      } else {
         setTimeout(() => {
            showSkeleton.value = false;
         }, 300);
      }
   },
);
</script>

<template>
   <v-navigation-drawer
      permanent
      v-model:rail="rail"
      color="surface"
      @transitionend="onDrawerTransitionEnd"
      class="duration-75"
   >
      <TaskLinks :compact-rail="compactRail" @toggle="toggleRail" />

      <v-divider color="white" class="mx-4 opacity-40" />

      <CategoriesLinks
         :compact-rail="compactRail"
         @open-category-dialog="$emit('openCategoryDialog')"
      />
   </v-navigation-drawer>
</template>

<script setup lang="ts">
import { useRail } from "@/composable/useRail";
import TaskLinks from "@/components/TaskLinks.vue";
import CategoriesLinks from "@/components/CategoriesLinks.vue";

const { rail, compactRail, onDrawerTransitionEnd, toggleRail } = useRail();
</script>

<style lang="css"></style>

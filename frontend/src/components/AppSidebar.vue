<template>
   <v-navigation-drawer
      v-model="drawer"
      :permanent="!mobile"
      color="surface"
      @transitionend="onDrawerTransitionEnd"
      class="duration-75"
   >
      <TaskLinks
         :compact-rail="compactRail"
         :mobile="mobile"
         @toggle="onToggle"
      />

      <v-divider color="white" class="mx-4 opacity-40" />

      <CategoriesLinks :compact-rail="compactRail" />
   </v-navigation-drawer>
</template>

<script setup lang="ts">
import { watch } from "vue";
import { useRoute } from "vue-router";
import { useDisplay } from "vuetify";
import { useRail } from "@/composable/useRail";
import TaskLinks from "@/components/TaskLinks.vue";
import CategoriesLinks from "@/components/CategoriesLinks.vue";
import { useUiStore } from "@/stores/ui";

const drawer = defineModel<boolean>({ default: false });
const route = useRoute();
const uiStore = useUiStore();
const { mobile } = useDisplay({ mobileBreakpoint: "md" });
const { rail, compactRail, onDrawerTransitionEnd, toggleRail } = useRail();

function onToggle(event: MouseEvent) {
   if (mobile.value) {
      drawer.value = false;
      return;
   }

   toggleRail(event);
}

watch(
   mobile,
   (isMobile) => {
      drawer.value = !isMobile;

      if (!isMobile) return;

      rail.value = false;
      compactRail.value = false;
   },
   { immediate: true },
);

watch(
   () => route.fullPath,
   () => {
      if (mobile.value) drawer.value = false;
   },
);

watch(
   [() => uiStore.categoryDialog, () => uiStore.deleteCategoryDialog],
   ([categoryOpen, deleteOpen]) => {
      if (mobile.value && (categoryOpen || deleteOpen)) drawer.value = false;
   },
);
</script>

<style lang="css"></style>

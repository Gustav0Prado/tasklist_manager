<template>
   <v-app>
      <!-- App Bar -->
      <AppSidebar @open-category-dialog="uiStore.openCategory()" />

      <!-- Rotas -->
      <v-main>
         <div class="relative min-h-full">
            <router-view />
            <errorOverlay v-if="tasksStore.hasFailed" />
         </div>
      </v-main>

      <!-- Botões FAB -->
      <AppFAB
         v-if="route.path != '/configuracoes' && showButtons"
         @click="openTask()"
      />

      <AppFAB
         v-if="
            route.path != '/configuracoes' &&
            !tasksStore.hasFailed &&
            showButtons
         "
         @click="uiStore.openFilter()"
         icon="mdi-magnify"
         :pos="20"
      />

      <!-- Diálogos globais -->
      <AlarmDialog />
      <CategoryFormDialog
         :model-value="uiStore.categoryDialog"
         @update:model-value="onCategoryDialogUpdate"
      />
      <TaskDialog
         :model-value="uiStore.taskDialog"
         @update:model-value="onTaskDialogUpdate"
         :lists="[categoriesStore.items]"
      />

      <!-- Snackbar -->
      <v-snackbar
         v-model="uiStore.snackbar.show"
         :text="uiStore.snackbar.text"
         :color="uiStore.snackbar.type"
         :prepend-icon="snackbarConfig[uiStore.snackbar.type].icon"
         rounded="lg"
         variant="tonal"
         timer="bottom"
         :timer-color="uiStore.snackbar.type"
      >
         <template v-slot:actions>
            <v-btn
               icon="mdi-close-circle-outline"
               aria-label="Fechar"
               :color="uiStore.snackbar.type"
               @click="uiStore.closeSnackbar()"
            />
         </template>
      </v-snackbar>
   </v-app>
</template>

<script setup lang="ts">
import { computed, onMounted } from "vue";
import { useRoute } from "vue-router";
import AlarmDialog from "./components/AlarmDialog.vue";
import AppFAB from "./components/AppFAB.vue";
import AppSidebar from "./components/AppSidebar.vue";
import CategoryFormDialog from "./components/CategoryFormDialog.vue";
import TaskDialog from "./components/TaskDialog.vue";
import ErrorOverlay from "./components/ErrorOverlay.vue";

import { useCategoriesStore } from "./stores/categories";
import { useUiStore } from "./stores/ui";
import { useTasksStore } from "./stores/tasks";

const route = useRoute();

const snackbarConfig = {
   success: {
      title: "Sucesso",
      icon: "$success",
   },
   error: {
      title: "Erro",
      icon: "mdi-cancel",
   },
   warning: {
      title: "Atenção!!",
      icon: "mdi-alert",
   },
   info: {
      title: "Atenção",
      icon: "mdi-exclamation-thick",
   },
};

// const alarms = useAlarms();
const uiStore = useUiStore();
const categoriesStore = useCategoriesStore();
const tasksStore = useTasksStore();

const showButtons = computed(
   () =>
      !uiStore.taskDialog && !uiStore.categoryDialog && !uiStore.filterDialog,
);

function openTask() {
   const defaults: {
      date?: string;
      categoryId?: number;
      recurrenceType?: "daily";
   } = {};

   if (route.name === "today") {
      defaults.date = tasksStore.date;
   } else if (route.name === "recurring") {
      defaults.recurrenceType = "daily";
   } else if (route.name === "category") {
      defaults.categoryId = Number(route.params.id);
   }

   uiStore.openTask(undefined, defaults);
}

function onTaskDialogUpdate(value: boolean) {
   if (!value) uiStore.closeTask();
}

function onCategoryDialogUpdate(value: boolean) {
   if (!value) uiStore.closeCategory();
}

onMounted(() => {
   categoriesStore.storeFetch();

   const loading = document.getElementById("app-loading");
   if (loading) {
      loading.classList.add("hidden");
      setTimeout(() => loading.remove(), 300);
   }
});
</script>

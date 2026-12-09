<template>
   <v-app>
      <!-- App Bar -->
      <AppSidebar @open-category-dialog="showCategoryDialog = true" />

      <!-- Rotas -->
      <v-main>
         <div class="relative min-h-full">
            <router-view />
            <errorOverlay v-if="tasksStore.hasFailed" />
         </div>
      </v-main>

      <!-- Botões FAB -->
      <AppFAB
         v-if="route.path != '/configuracoes'"
         @click="showTaskDialog = true"
      />

      <AppFAB
         v-if="route.path != '/configuracoes' && !tasksStore.hasFailed"
         @click="showFilterDialog = true"
         icon="mdi-magnify"
         :pos="20"
      />

      <!-- Diálogos globais -->
      <AlarmDialog />

      <CategoryFormDialog v-model="showCategoryDialog" />
      <TaskDialog v-model="showTaskDialog" />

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
import { ref, onMounted } from "vue";
import AlarmDialog from "./components/AlarmDialog.vue";
import AppFAB from "./components/AppFAB.vue";
import AppSidebar from "./components/AppSidebar.vue";
import CategoryFormDialog from "./components/CategoryFormDialog.vue";
import TaskDialog from "./components/TaskDialog.vue";
import ErrorOverlay from "./components/ErrorOverlay.vue";
import { useRoute } from "vue-router";

import { useCategoriesStore } from "./stores/categories";
import { useUiStore } from "./stores/ui";
import { useTasksStore } from "./stores/tasks";

const route = useRoute();
const showTaskDialog = ref(false);
const showCategoryDialog = ref(false);
const showFilterDialog = ref(false);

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

onMounted(() => {
   categoriesStore.storeFetch();

   const loading = document.getElementById("app-loading");
   if (loading) {
      loading.classList.add("hidden");
      setTimeout(() => loading.remove(), 300);
   }
});
</script>

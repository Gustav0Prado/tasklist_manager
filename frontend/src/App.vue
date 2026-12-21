<template>
   <v-app>
      <!-- App Bar (mobile) -->
      <v-app-bar
         v-if="mobile"
         flat
         color="surface"
         density="comfortable"
         class="border-b border-line"
      >
         <v-app-bar-nav-icon
            :aria-label="drawer ? 'Fechar menu' : 'Abrir menu'"
            @click="drawer = !drawer"
         />

         <v-app-bar-title class="text-base font-semibold">
            {{ pageTitle }}
         </v-app-bar-title>

         <template #append>
            <v-btn
               v-if="
                  route.path != '/configuracoes' &&
                  !tasksStore.hasFailed &&
                  showButtons
               "
               icon="mdi-magnify"
               variant="text"
               aria-label="Filtrar tarefas"
               @click="
                  drawer = false;
                  uiStore.openFilter();
               "
            />
         </template>
      </v-app-bar>

      <!-- Sidebar -->
      <AppSidebar v-model="drawer" />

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
         label="Nova tarefa"
         @click="openTask()"
      />

      <AppFAB
         v-if="
            !mobile &&
            route.path != '/configuracoes' &&
            !tasksStore.hasFailed &&
            showButtons
         "
         @click="uiStore.openFilter()"
         icon="mdi-magnify"
         label="Filtrar tarefas"
         :pos="22"
      />

      <!-- Diálogos globais -->
      <ExperimentalNoticeDialog v-model="experimentalNotice" />
      <AlarmDialog />
      <FilterDialog />
      <CategoryFormDialog
         :model-value="uiStore.categoryDialog"
         @update:model-value="onCategoryDialogUpdate"
      />
      <ConfirmDialog
         :model-value="uiStore.deleteTaskDialog"
         :loading="deletingTaskLoading"
         title="Excluir tarefa"
         :message="deleteTaskMessage"
         confirm-text="Excluir"
         cancel-text="Cancelar"
         confirm-color="error"
         @update:model-value="onDeleteTaskDialogUpdate"
         @confirm="confirmDeleteTask"
      />
      <ConfirmDialog
         :model-value="uiStore.deleteCategoryDialog"
         :loading="deletingCategoryLoading"
         title="Excluir categoria"
         :message="deleteCategoryMessage"
         confirm-text="Excluir"
         cancel-text="Cancelar"
         confirm-color="error"
         @update:model-value="onDeleteCategoryDialogUpdate"
         @confirm="confirmDeleteCategory"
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
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useDisplay } from "vuetify";
import AlarmDialog from "./components/AlarmDialog.vue";
import AppFAB from "./components/AppFAB.vue";
import AppSidebar from "./components/AppSidebar.vue";
import CategoryFormDialog from "./components/CategoryFormDialog.vue";
import ConfirmDialog from "./components/ConfirmDialog.vue";
import ExperimentalNoticeDialog from "./components/ExperimentalNoticeDialog.vue";
import TaskDialog from "./components/TaskDialog.vue";
import ErrorOverlay from "./components/ErrorOverlay.vue";

import { useCategoriesStore } from "./stores/categories";
import { useUiStore } from "./stores/ui";
import { useTasksStore } from "./stores/tasks";
import { useAlarms } from "./composable/useAlarms";
import FilterDialog from "./components/FilterDialog.vue";

const route = useRoute();
const router = useRouter();
const { mobile } = useDisplay({ mobileBreakpoint: "md" });
const drawer = ref(!mobile.value);
const experimentalNotice = ref(true);
const deletingTaskLoading = ref(false);
const deletingCategoryLoading = ref(false);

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

useAlarms();
const uiStore = useUiStore();
const categoriesStore = useCategoriesStore();
const tasksStore = useTasksStore();

const routeTitles: Record<string, string> = {
   all: "Todas",
   today: "Hoje",
   upcoming: "Próximas",
   recurring: "Recorrentes",
   categorias: "Categorias",
   settings: "Configurações",
};

const pageTitle = computed(() => {
   if (route.name === "category") {
      const category = categoriesStore.items.find(
         (item) => item.id === Number(route.params.id),
      );

      return category?.name ?? "Categoria";
   }

   return routeTitles[String(route.name)] ?? "Minhas tarefas";
});

const showButtons = computed(
   () =>
      !experimentalNotice.value &&
      !uiStore.taskDialog &&
      !uiStore.categoryDialog &&
      !uiStore.deleteTaskDialog &&
      !uiStore.deleteCategoryDialog &&
      !uiStore.filterDialog,
);

const deleteTaskMessage = computed(() => {
   const task = uiStore.deletingTask;

   return task
      ? `Tem certeza de que deseja excluir a tarefa "${task.title}"?`
      : "";
});

const deleteCategoryMessage = computed(() => {
   const category = uiStore.deletingCategory;

   return category
      ? `Tem certeza de que deseja excluir a categoria "${category.name}"? As tarefas vinculadas ficarão sem categoria.`
      : "";
});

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

function onDeleteTaskDialogUpdate(value: boolean) {
   if (!value) uiStore.closeDeleteTask();
}

function onDeleteCategoryDialogUpdate(value: boolean) {
   if (!value) uiStore.closeDeleteCategory();
}

async function confirmDeleteTask() {
   const task = uiStore.deletingTask;
   if (!task || deletingTaskLoading.value) return;

   deletingTaskLoading.value = true;

   try {
      await tasksStore.remove(task.id);
      uiStore.closeDeleteTask();
   } finally {
      deletingTaskLoading.value = false;
   }
}

async function confirmDeleteCategory() {
   const category = uiStore.deletingCategory;
   if (!category || deletingCategoryLoading.value) return;

   deletingCategoryLoading.value = true;

   try {
      await categoriesStore.remove(category.id);
      uiStore.closeDeleteCategory();

      if (
         route.name === "category" &&
         Number(route.params.id) === category.id
      ) {
         await router.replace({ name: "categorias" });
      }
   } finally {
      deletingCategoryLoading.value = false;
   }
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

<template>
   <v-dialog
      :model-value="uiStore.filterDialog === true"
      :persistent="searching"
      width="90%"
      max-width="480"
      scrollable
      @update:model-value="onDialogUpdate"
   >
      <v-card class="p-4">
         <v-card-title class="px-0"> Filtros </v-card-title>

         <v-card-text class="pa-0">
            <v-container class="flex flex-col gap-3 pa-0">
               <!-- Filtragem por data -->
               <div class="rounded-2xl border border-line py-3">
                  <v-label class="pl-5 text-md"> Quando </v-label>
                  <DatePickerField
                     v-model:task-date="taskDate"
                     class="w-full"
                     :disabled="searching || lockedDate !== null"
                  />
               </div>

               <ListPicker
                  v-model:selected="categoryId"
                  :list="categoriesList"
                  fieldTitle="Categoria"
                  :disabled="searching || lockedCategoryId !== null"
               />

               <ListPicker
                  v-model:selected="recurrenceType"
                  :list="recurrenceList"
                  fieldTitle="Recorrência"
                  :disabled="searching"
               />
            </v-container>
         </v-card-text>

         <v-card-actions class="flex flex-wrap pt-4">
            <v-btn
               variant="tonal"
               color="error"
               rounded="xl"
               prependIcon="mdi-window-close"
               :disabled="searching"
               @click="uiStore.closeFilter"
            >
               Cancelar
            </v-btn>
            <v-btn
               variant="tonal"
               color="info"
               rounded="xl"
               prependIcon="mdi-restore"
               :disabled="searching"
               @click="reset"
            >
               Resetar filtros
            </v-btn>
            <v-btn
               variant="tonal"
               color="primary"
               rounded="xl"
               prependIcon="mdi-magnify"
               :loading="searching"
               @click="search"
            >
               Pesquisar
            </v-btn>
         </v-card-actions>
      </v-card>
   </v-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { format } from "date-fns";
import { useUiStore } from "@/stores/ui";
import { useTasksStore } from "@/stores/tasks";
import type { CategoryFilter, RecurrenceFilter } from "@/stores/tasks";
import { useCategoriesStore } from "@/stores/categories";
import type { ListItem } from "@/types";
import DatePickerField from "./DatePickerField.vue";
import ListPicker from "./ListPicker.vue";
import { useRoute } from "vue-router";

const uiStore = useUiStore();
const tasksStore = useTasksStore();
const categoriesStore = useCategoriesStore();

const taskDate = ref<Date | null>(null);
const categoryId = ref<CategoryFilter>("all");
const recurrenceType = ref<RecurrenceFilter>("all");
const searching = ref(false);

const route = useRoute();
const lockedDate = computed(() =>
   route.name === "today" ? tasksStore.date : null,
);
const lockedCategoryId = computed(() =>
   route.name === "category" ? Number(route.params.id) : null,
);

watch(
   [lockedDate, lockedCategoryId],
   () => {
      if (lockedDate.value) {
         taskDate.value = new Date(`${lockedDate.value}T00:00:00`);
      }
      if (lockedCategoryId.value !== null) {
         categoryId.value = lockedCategoryId.value;
      }
   },
   { immediate: true },
);

const categoriesList = computed<ListItem[]>(() => [
   { id: "all", name: "Todas" },
   { id: "none", name: "Sem categoria" },
   ...categoriesStore.items.map((category) => ({
      id: category.id,
      name: category.name,
   })),
]);

const recurrenceList: ListItem[] = [
   { id: "all", name: "Todas" },
   { id: "none", name: "Sem repetição" },
   { id: "daily", name: "Todo dia" },
   { id: "weekly", name: "Dia da semana" },
   { id: "monthly", name: "Dia do mês" },
];

function onDialogUpdate(value: boolean) {
   if (!value) uiStore.closeFilter();
}

function reset() {
   taskDate.value = lockedDate.value
      ? new Date(`${lockedDate.value}T00:00:00`)
      : null;
   categoryId.value = lockedCategoryId.value ?? "all";
   recurrenceType.value = "all";

   tasksStore.resetFilters();
   uiStore.closeFilter();
}

async function search() {
   if (searching.value) return;

   searching.value = true;

   try {
      await tasksStore.applyFilters({
         date:
            lockedDate.value ??
            (taskDate.value ? format(taskDate.value, "yyyy-MM-dd") : null),
         categoryId: lockedCategoryId.value ?? categoryId.value,
         recurrenceType: recurrenceType.value,
      });
      uiStore.closeFilter();
   } finally {
      searching.value = false;
   }
}
</script>

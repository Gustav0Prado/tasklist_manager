<template>
   <v-dialog
      v-model="showDialog"
      :persistent="saving"
      opacity="80%"
      width="90%"
      max-width="720"
      scrollable
   >
      <v-card class="p-5 rounded-3xl">
         <!-- Título do card -->
         <v-card-title v-if="uiStore.editingTask === null" class="pa-2">
            Nova tarefa
         </v-card-title>

         <v-card-title v-else class="pa-2"> Editar tarefa </v-card-title>
         <v-card-subtitle v-if="defaultsLabel" class="pa-2 text-wrap">
            {{ defaultsLabel }}
         </v-card-subtitle>

         <!-- Elementos do card para selecionar tarefa -->
         <v-card-text class="pa-0">
            <div class="flex flex-col gap-3 px-2">
               <TextPicker
                  v-model:title="draft.title"
                  placeholder="Ex.: Pagar a conta de luz"
               />

               <NotesField v-model="draft.notes" />

               <ListPicker
                  v-model:selected="categoryId"
                  fieldTitle="Categoria"
                  :list="categoriesList"
               />

               <div class="rounded-2xl border border-line px-5 py-3">
                  <v-label class="pa-0 pb-1 text-sm"> Quando </v-label>
                  <div
                     class="flex flex-col sm:flex-row items-stretch justify-center gap-3"
                  >
                     <div class="min-w-0 flex-1">
                        <DatePickerField
                           v-model:taskDate="taskDate"
                           class="w-full min-w-0"
                        />
                     </div>

                     <div
                        class="h-px w-full shrink-0 bg-line sm:h-auto sm:w-px sm:self-stretch"
                     ></div>

                     <div class="min-w-0 flex-1">
                        <TimePickerField
                           v-model="draft.time"
                           class="w-full min-w-0"
                        />
                     </div>
                  </div>
               </div>

               <ListPicker
                  v-model:selected="draft.recurrence_type"
                  fieldTitle="Repetir"
                  :list="recurrenceList"
               />

               <DayPicker
                  v-if="draft.recurrence_type === 'weekly'"
                  v-model:recurrentDays="draft.recurrence_days"
               />
            </div>
         </v-card-text>

         <!-- Botões do card -->
         <v-card-actions class="pt-5">
            <v-btn
               @click="uiStore.closeTask()"
               :disabled="saving"
               variant="outlined"
               class="border-line"
               rounded="lg"
               size="large"
               >Descartar</v-btn
            >

            <v-btn
               @click="saveTask()"
               :loading="saving"
               variant="tonal"
               color="primary"
               rounded="lg"
               size="large"
               >Salvar tarefa</v-btn
            >
         </v-card-actions>
      </v-card>
   </v-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { format, isToday } from "date-fns";
import DatePickerField from "./DatePickerField.vue";
import ListPicker from "./ListPicker.vue";
import TextPicker from "./TextPicker.vue";
import TimePickerField from "./TimePickerField.vue";

import { useUiStore } from "@/stores/ui";
import { useTasksStore } from "@/stores/tasks";
import { useCategoriesStore } from "@/stores/categories";
import type { TaskPayload } from "@/types";
import type { ListItem } from "@/types";
import DayPicker from "./DayPicker.vue";
import NotesField from "./NotesField.vue";

const emptyTask: TaskPayload = {
   title: "",
   notes: null,
   category_id: null,
   date: null,
   time: null,
   recurrence_type: "none",
   recurrence_days: null,
};

const uiStore = useUiStore();
const tasksStore = useTasksStore();
const categoriesStore = useCategoriesStore();

const showDialog = defineModel<boolean>({ default: false });

const categoriesList = computed<ListItem[]>(() => [
   { id: null, name: "Sem categoria" },
   ...categoriesStore.items.map((category) => ({
      id: category.id,
      name: category.name,
   })),
]);
const recurrenceList: ListItem[] = [
   {
      id: "none",
      name: "Não repetir",
   },
   {
      id: "daily",
      name: "Todo dia",
   },
   {
      id: "weekly",
      name: "Dia da semana",
   },
   {
      id: "monthly",
      name: "Dia do mês",
   },
];

const defaultsLabel = computed(() => {
   if (uiStore.editingTask) return "";

   const defaults = uiStore.taskDefaults;
   const parts: string[] = [];

   if (defaults.date) {
      const date = new Date(`${defaults.date}T00:00:00`);
      parts.push(`Data: ${isToday(date) ? "hoje" : format(date, "dd/MM")}`);
   }

   if (defaults.categoryId !== null) {
      const category = categoriesStore.items.find(
         (item) => item.id === defaults.categoryId,
      );

      if (category) parts.push(`Categoria: ${category.name}`);
   }

   if (defaults.recurrenceType !== "none") {
      const recurrence = recurrenceList.find(
         (item) => item.id === defaults.recurrenceType,
      );

      if (recurrence) parts.push(`Recorrência: ${recurrence.name}`);
   }

   return parts.length ? `Configuração da tela · ${parts.join(" · ")}` : "";
});

const categoryId = computed<number | null>({
   get: () => draft.value.category_id,
   set: (value) => {
      draft.value.category_id = value === null ? null : Number(value);
   },
});
const taskDate = computed<Date | null>({
   get: () =>
      draft.value.date ? new Date(draft.value.date + "T00:00:00") : null,
   set: (value) => {
      draft.value.date = value
         ? [
              value.getFullYear(),
              String(value.getMonth() + 1).padStart(2, "0"),
              String(value.getDate()).padStart(2, "0"),
           ].join("-")
         : null;
   },
});

const draft = ref<TaskPayload>({ ...emptyTask });
const saving = ref(false);

watch(showDialog, (open) => {
   if (!open) return;

   const task = uiStore.editingTask;

   draft.value = task
      ? {
           title: task.title,
           notes: task.notes,
           category_id: task.category_id,
           date: task.date,
           time: task.time,
           recurrence_type: task.recurrence_type,
           recurrence_days: task.recurrence_days,
        }
      : {
           ...emptyTask,
           title: uiStore.taskDefaults.title,
           category_id: uiStore.taskDefaults.categoryId,
           date: uiStore.taskDefaults.date,
           recurrence_type: uiStore.taskDefaults.recurrenceType,
        };
});

async function saveTask() {
   if (saving.value) return;

   saving.value = true;

   try {
      const saved = await tasksStore.save(draft.value, uiStore.editingTask?.id);
      if (saved) uiStore.closeTask();
   } finally {
      saving.value = false;
   }
}
</script>

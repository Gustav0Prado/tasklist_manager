<template>
   <v-dialog v-model="showDialog" opacity="80%" width="70%">
      <v-card class="p-5 rounded-3xl">
         <v-card-title v-if="uiStore.editingTask === null" class="pa-2">
            Nova tarefa
         </v-card-title>
         <v-card-title v-else class="pa-2"> Editar tarefa </v-card-title>
         <v-card-subtitle class="pa-2">
            Configuração da tela - Data: hoje · Categoria: nenhuma
         </v-card-subtitle>

         <!-- Elementos do card para selecionar tarefa -->
         <div class="flex flex-col px-2">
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

            <v-label class="pa-0 text-sm"> Quando </v-label>
            <div class="flex items-start -mb-30">
               <div class="shrink-0">
                  <DatePickerField
                     v-model:taskDate="taskDate"
                     class="scale-[0.85] origin-top-left -ml-2 -mr-9"
                  />
               </div>

               <div class="mx-2 min-h-80 w-px shrink-0 bg-line"></div>

               <div class="shrink-0">
                  <TimePickerField
                     v-model="draft.time"
                     class="scale-[0.75] origin-top-left"
                  />
               </div>
            </div>

            <ListPicker
               v-model:selected="draft.recurrence_type"
               fieldTitle="Repetir"
               :list="recurrenceList"
            />
         </div>

         <DayPicker
            v-if="draft.recurrence_type === 'weekly'"
            v-model:recurrentDays="draft.recurrence_days"
         />

         <!-- Botões do card -->
         <v-card-actions>
            <v-btn
               @click="uiStore.closeTask()"
               variant="outlined"
               class="border-line"
               rounded="lg"
               size="large"
               >Descartar</v-btn
            >

            <v-btn
               @click="saveTask()"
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
   const saved = await tasksStore.save(draft.value, uiStore.editingTask?.id);
   if (saved) uiStore.closeTask();
}
</script>

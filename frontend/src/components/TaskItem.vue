<template>
   <div class="border border-line rounded-xl">
      <!-- Conteúdo do card -->
      <v-card
         :color="setColor(item)"
         :variant="setColor(item) ? 'tonal' : 'flat'"
      >
         <!-- Sempre aparece -->
         <template #prepend>
            <v-checkbox
               v-if="!hideCheck"
               :model-value="item.done"
               class="h-full"
               density="compact"
               color="primary"
               hide-details
               @click.stop
               @update:model-value="tasksStore.toggle(item)"
            />
         </template>

         <template #title>
            <div class="flex flex-wrap items-center gap-2 whitespace-normal">
               <span class="break-words" :class="{ 'line-through': item.done }">
                  {{ item.title }}
               </span>
               <v-chip
                  v-if="item.category"
                  size="x-small"
                  :color="item.category.color"
                  variant="flat"
               >
                  {{ item.category.name }}
               </v-chip>
            </div>
         </template>

         <template #subtitle>
            <span class="whitespace-normal">{{ subtitle }}</span>
         </template>

         <template #append>
            <v-chip
               v-if="recurrenceInterval"
               size="small"
               color="secondary"
               variant="tonal"
            >
               {{ recurrenceInterval }}
            </v-chip>
         </template>

         <!-- Expansão -->
         <v-expand-transition>
            <div v-if="cardExpanded">
               <!-- Detalhes da tarefa -->
               <div v-if="item.notes" class="bg-black p-4">
                  {{ item.notes }}
               </div>

               <!-- Botões de ação -->
               <div class="flex justify-center cursor-pointer">
                  <v-btn
                     variant="flat"
                     class="flex-1 bg-primary/20 text-primary hover:bg-primary/30"
                     prepend-icon="mdi-pencil"
                     @click.stop="uiStore.openTask(item)"
                  >
                     Editar
                  </v-btn>

                  <v-divider vertical />

                  <template v-if="isDev && item.time">
                     <v-btn
                        variant="flat"
                        class="flex-1 bg-warning/20 text-warning hover:bg-warning/30"
                        prepend-icon="mdi-bell-ring"
                        @click.stop="uiStore.showAlarm(item)"
                     >
                        Disparar
                     </v-btn>

                     <v-divider vertical />
                  </template>

                  <v-btn
                     variant="flat"
                     class="flex-1 bg-error/20 text-error hover:bg-error/30"
                     prepend-icon="mdi-trash-can"
                     @click.stop="uiStore.openDeleteTask(item)"
                  >
                     Remover
                  </v-btn>
               </div>
            </div>
         </v-expand-transition>

         <!-- Seta -->
         <div
            class="flex justify-center items-center cursor-pointer border-t py-2"
            @click.stop="cardExpanded = !cardExpanded"
         >
            <v-icon>
               {{ cardExpanded ? "mdi-chevron-up" : "mdi-chevron-down" }}
            </v-icon>
         </div>
      </v-card>
   </div>
</template>

<script setup lang="ts">
import { parseISO, format, isYesterday, isToday, isTomorrow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ref } from "vue";
import { useTasksStore } from "@/stores/tasks";
import { type Task } from "@/types";
import { useUiStore } from "@/stores/ui";

const uiStore = useUiStore();
const tasksStore = useTasksStore();

const props = withDefaults(
   defineProps<{
      item: Task;
      hideDate?: boolean;
      hideCheck?: boolean;
   }>(),
   {
      hideDate: false,
      hideCheck: false,
   },
);

const cardExpanded = ref(false);
const isDev = import.meta.env.DEV;

// Formatação dos elementos do card
const today = format(new Date(), "yyyy-MM-dd");
const taskDate = props.item.occurrence_date ?? props.item.date;
const subtitle = [
   props.hideDate ? null : formatDate(props.item.date),
   props.item.time,
]
   .filter(Boolean)
   .join(" · ");

const WEEK_DAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"];

const days = props.item.recurrence_days ?? [];
const recurrenceDays = days.map((day) => WEEK_DAYS[day]);

let recurrenceInterval: string | null;

switch (true) {
   case props.item.recurrence_type === "daily":
      recurrenceInterval = "Diária";
      break;

   case props.item.recurrence_type === "monthly":
      recurrenceInterval = "Mensal";
      break;

   case days.length > 0 &&
      days.every((day, index) => {
         const previous = days[index - 1];
         return index === 0 || (previous !== undefined && day === previous + 1);
      }):
      recurrenceInterval = `${recurrenceDays[0]} a ${recurrenceDays.at(-1)}`;
      break;

   case days.length > 0:
      recurrenceInterval = recurrenceDays.join(", ");
      break;

   default:
      recurrenceInterval = null;
}

// Funções do card
function formatDate(taskDate: string | null): string {
   if (taskDate) {
      const dateObj = parseISO(taskDate);

      if (isYesterday(dateObj)) return "Ontem";
      if (isToday(dateObj)) return "Hoje";
      if (isTomorrow(dateObj)) return "Amanhã";

      return format(dateObj, "dd/MM", { locale: ptBR });
   }

   return "Sem data";
}

function setColor(item: Task): "error" | "success" | undefined {
   if (taskDate && item.recurrence_type === "none") {
      if (taskDate < today && !item.done) return "error";
      if (item.done) return "success";
   }

   return undefined;
}
</script>

<style lang="css">
:deep(.v-card-item) {
   align-items: center;
}
</style>

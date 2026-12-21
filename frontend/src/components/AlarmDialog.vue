<template>
   <v-dialog
      :model-value="uiStore.alarmTask !== null"
      persistent
      width="90%"
      max-width="480"
      @update:model-value="onDialogUpdate"
      @after-enter="playAlarm"
      @after-leave="stopAlarm"
   >
      <v-card
         v-if="uiStore.alarmTask"
         class="p-5 rounded-3xl items-center alarm-pulse"
      >
         <v-card-title class="text-[16px]">Hora da tarefa</v-card-title>

         <span class="font-bold text-5xl"> {{ uiStore.alarmTask.time }} </span>
         <span class="pt-2 font-bold text-lg text-center">
            {{ uiStore.alarmTask.title }}
         </span>

         <v-card-actions class="flex flex-wrap justify-center gap-2 pt-4">
            <v-btn
               variant="outlined"
               :style="{ borderColor: 'rgb(var(--v-theme-line))' }"
               rounded="xl"
               size="large"
               :disabled="finishing"
               @click="snoozeCurrentAlarm"
            >
               Adiar 10 min
            </v-btn>
            <v-btn
               variant="flat"
               color="primary"
               rounded="xl"
               size="large"
               :loading="finishing"
               @click="finishTask()"
               >Concluir</v-btn
            >

            <v-btn
               variant="flat"
               color="error"
               rounded="xl"
               size="large"
               :disabled="finishing"
               @click="uiStore.closeAlarm()"
               >Ignorar</v-btn
            >
         </v-card-actions>
      </v-card>
   </v-dialog>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useUiStore } from "@/stores/ui";
import { useTasksStore } from "@/stores/tasks";
import { useAlarmsStore } from "@/stores/alarms";

const uiStore = useUiStore();
const tasksStore = useTasksStore();
const alarmsStore = useAlarmsStore();
const finishing = ref(false);

function snoozeCurrentAlarm() {
   const task = uiStore.alarmTask;
   if (!task) return;

   alarmsStore.snooze(task);
   uiStore.closeAlarm();
}

async function finishTask() {
   const task = uiStore.alarmTask;
   if (!task || finishing.value) return;

   finishing.value = true;

   try {
      await tasksStore.toggle(task);
      uiStore.closeAlarm();
      await tasksStore.refresh();
   } finally {
      finishing.value = false;
   }
}

function onDialogUpdate(value: boolean) {
   if (!value) uiStore.closeAlarm();
}

let alarmAudio: HTMLAudioElement | null = null;

function playAlarm() {
   alarmAudio = new Audio("/assets/sounds/alarm.mp3");
   alarmAudio.loop = true;
   alarmAudio.play();
}

function stopAlarm() {
   alarmAudio?.pause();
   alarmAudio = null;
}
</script>

<style scoped lang="css">
.alarm-pulse {
   animation: alarm-pulse 0.6s ease-in-out infinite;
}

@keyframes alarm-pulse {
   0%,
   100% {
      transform: scale(1);
   }
   50% {
      transform: scale(1.08);
   }
}
</style>

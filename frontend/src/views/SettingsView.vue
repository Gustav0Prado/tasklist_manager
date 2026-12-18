<template>
   <v-container>
      <v-switch
         label="Tema escuro"
         true-icon="mdi-check"
         false-icon="mdi-close"
         inset="material"
         :model-value="isDark"
         @update:model-value="toggleTheme"
      />

      <div class="flex items-center gap-10">
         <v-btn color="primary" @click="askNotificationPermission()">
            Permitir notificações
         </v-btn>

         <v-alert
            :type="notificationStatus.type"
            :icon="notificationStatus.icon"
            :title="notificationStatus.title"
            :text="notificationStatus.text"
            variant="tonal"
            rounded="lg"
         />
      </div>
   </v-container>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { useTheme } from "vuetify";

const theme = useTheme();

const isDark = computed(() => theme.global.current.value.dark);

const notificationPermission = ref<NotificationPermission | "unsupported">(
   typeof Notification === "undefined"
      ? "unsupported"
      : Notification.permission,
);

const notificationStatus = computed(() => {
   switch (notificationPermission.value) {
      case "granted":
         return {
            type: "success" as const,
            icon: "mdi-bell-check",
            title: "Notificações permitidas",
            text: "Você receberá notificações quando uma tarefa for disparada.",
         };
      case "denied":
         return {
            type: "error" as const,
            icon: "mdi-bell-off",
            title: "Notificações bloqueadas",
            text: "Permita notificações nas configurações do navegador.",
         };
      case "default":
         return {
            type: "warning" as const,
            icon: "mdi-bell-ring-outline",
            title: "Permissão não solicitada",
            text: "Solicite a permissão para receber as notificações.",
         };
      default:
         return {
            type: "info" as const,
            icon: "mdi-bell-alert",
            title: "Notificações indisponíveis",
            text: "Este navegador não suporta notificações.",
         };
   }
});

async function askNotificationPermission() {
   if (typeof Notification === "undefined") return;

   notificationPermission.value = await Notification.requestPermission();
}

function toggleTheme(value: boolean | null) {
   theme.change(value ? "dark" : "light");
}
</script>

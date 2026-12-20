<template>
   <v-container
      class="flex flex-col gap-4 px-4 sm:px-10 pt-5 max-w-3xl mx-auto"
   >
      <h1 class="hidden md:block text-2xl text-ink font-bold">Configurações</h1>

      <div class="flex flex-col sm:flex-row gap-5 items-center justify-between">
         <div class="flex items-center">
            <v-switch
               label="Tema escuro"
               true-icon="mdi-check"
               false-icon="mdi-close"
               inset="material"
               :model-value="isDark"
               @update:model-value="toggleTheme"
               hide-details
            />
         </div>

         <v-btn color="primary" @click="showThemePicker = true">
            Mudar cor de destaque
         </v-btn>
      </div>

      <div class="border-t border-stone-400 mx-[20%]" />

      <div class="flex flex-col sm:flex-row items-center gap-5 justify-between">
         <v-alert
            :type="notificationStatus.type"
            :icon="notificationStatus.icon"
            :title="notificationStatus.title"
            :text="notificationStatus.text"
            variant="tonal"
            rounded="lg"
            class="text-sm text-wrap [&_.v-alert-title]:text-sm [&_.v-alert-title]:font-bold"
         />

         <v-btn color="primary" @click="askNotificationPermission()">
            Permitir notificações
         </v-btn>
      </div>
   </v-container>

   <v-dialog
      :model-value="showThemePicker"
      persistent
      width="90%"
      max-width="480"
      scrollable
   >
      <v-card class="p-5">
         <v-card-title class="p-0 text-center whitespace-normal">
            Escolha uma cor para o novo destaque
         </v-card-title>

         <v-card-text class="pa-0 pt-4">
            <v-color-picker v-model="selectedColor" class="w-full" />
         </v-card-text>

         <v-card-actions class="flex flex-wrap pt-4">
            <v-btn
               variant="tonal"
               color="secondary"
               prepend-icon="mdi-restore"
               @click="resetPrimaryColor"
            >
               Restaurar padrão
            </v-btn>

            <v-btn
               variant="tonal"
               color="error"
               @click="showThemePicker = false"
            >
               Cancelar
            </v-btn>

            <v-btn
               variant="tonal"
               color="primary"
               @click="
                  showThemePicker = false;
                  changePrimaryColor(selectedColor);
               "
            >
               Aplicar
            </v-btn>
         </v-card-actions>
      </v-card>
   </v-dialog>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { useTheme } from "vuetify";
import {
   clearPrimaryColor,
   DEFAULT_PRIMARY_COLORS,
   savePrimaryColor,
} from "@/utils/themeStorage";

const theme = useTheme();

const isDark = computed(() => theme.global.current.value.dark);

function toggleTheme(value: boolean | null) {
   theme.change(value ? "dark" : "light");
}

function changePrimaryColor(color: string) {
   for (const themeName of Object.keys(theme.themes.value)) {
      if (theme.themes.value[themeName])
         theme.themes.value[themeName].colors.primary = color;
   }

   savePrimaryColor(color);
}

function resetPrimaryColor() {
   for (const themeName of Object.keys(theme.themes.value)) {
      const themeDefinition = theme.themes.value[themeName];

      if (!themeDefinition) continue;

      themeDefinition.colors.primary =
         themeName === "dark"
            ? DEFAULT_PRIMARY_COLORS.dark
            : DEFAULT_PRIMARY_COLORS.light;
   }

   clearPrimaryColor();

   selectedColor.value = isDark.value
      ? DEFAULT_PRIMARY_COLORS.dark
      : DEFAULT_PRIMARY_COLORS.light;

   showThemePicker.value = false;
}

const showThemePicker = ref<boolean>(false);
const selectedColor = ref<string>("#FF6F6F");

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
</script>

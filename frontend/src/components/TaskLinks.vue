<template>
   <!-- Cabeçalho -->
   <v-sheet
      color="background"
      class="flex items-center"
      :class="compactRail ? 'justify-center' : 'justify-between'"
   >
      <v-toolbar-title v-if="!compactRail" class="font-bold text-xl pt-4 pl-4">
         Minhas tarefas
      </v-toolbar-title>

      <v-btn
         variant="tonal"
         color="primary"
         rounded="lg"
         :icon="compactRail ? 'mdi-forwardburger' : 'mdi-backburger'"
         :ripple="false"
         class="w-10! h-10!"
         @click="emit('toggle', $event)"
      />
   </v-sheet>

   <!-- Links -->
   <v-list nav>
      <LinksText v-if="!compactRail" :items="navigationItems" />
      <LinksIcon v-else :items="navigationItems" />
   </v-list>
</template>

<script setup lang="ts">
import type { LinkItem } from "@/types";
import LinksText from "@/components/LinksText.vue";
import LinksIcon from "@/components/LinksIcon.vue";

defineProps<{ compactRail: boolean }>();

const emit = defineEmits<{ toggle: [event: MouseEvent] }>();

const navigationItems: LinkItem[] = [
   { title: "Todas", icon: "mdi-list-box-outline", to: "/tarefas" },
   { title: "Hoje", icon: "mdi-calendar-today", to: "/hoje" },
   { title: "Próximas", icon: "mdi-calendar-arrow-right", to: "/proximas" },
   { title: "Recorrentes", icon: "mdi-repeat", to: "/recorrentes" },
   { title: "Configurações", icon: "mdi-cog", to: "/configuracoes" },
];
</script>

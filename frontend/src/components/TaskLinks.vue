<template>
   <!-- Cabeçalho -->
   <v-sheet
      class="flex items-center px-4 pt-4"
      :class="compactRail ? 'justify-center' : 'justify-between'"
   >
      <v-toolbar-title v-if="!compactRail" class="font-bold text-xl">
         Minhas tarefas
      </v-toolbar-title>

      <v-btn
         variant="elevated"
         color="primary"
         rounded="lg"
         :icon="
            mobile
               ? 'mdi-close'
               : compactRail
                 ? 'mdi-forwardburger'
                 : 'mdi-backburger'
         "
         :ripple="false"
         class="w-10! h-10!"
         size="small"
         :aria-label="mobile ? 'Fechar menu' : 'Alternar menu lateral'"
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

defineProps<{ compactRail: boolean; mobile?: boolean }>();

const emit = defineEmits<{ toggle: [event: MouseEvent] }>();

const navigationItems: LinkItem[] = [
   { title: "Todas", icon: "mdi-list-box-outline", to: "/todas" },
   { title: "Hoje", icon: "mdi-calendar-today", to: "/hoje" },
   { title: "Próximas", icon: "mdi-calendar-arrow-right", to: "/proximas" },
   { title: "Recorrentes", icon: "mdi-repeat", to: "/recorrentes" },
   { title: "Configurações", icon: "mdi-cog", to: "/configuracoes" },
];
</script>

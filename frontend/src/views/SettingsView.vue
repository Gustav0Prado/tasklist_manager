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
   </v-container>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useTheme } from "vuetify";

const theme = useTheme();

const isDark = computed(() => theme.global.current.value.dark);

function toggleTheme(value: boolean | null) {
   theme.change(value ? "dark" : "light");
}
</script>

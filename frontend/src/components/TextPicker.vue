<template>
   <v-container class="pa-0 pb-1">
      <v-label class="text-sm">Título</v-label>
      <v-text-field
         v-model="title"
         bg-color="background"
         name="teste"
         variant="solo"
         :label="placeholder"
         rounded="xl"
         clearable
      />
   </v-container>
</template>

<script setup lang="ts">
const title = defineModel<string>("title", {
   default: "",
});

defineProps({
   placeholder: String,
});
</script>

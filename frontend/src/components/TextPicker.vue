<template>
   <v-container class="pa-0 pb-1">
      <v-label class="text-sm">Título</v-label>
      <v-text-field
         v-model="taskTitle"
         bg-color="background"
         name="teste"
         variant="solo"
         label="Ex.: Pagar a conta de luz"
         rounded="xl"
         clearable
      />
   </v-container>
</template>

<script setup lang="ts">
const taskTitle = defineModel<string>("taskTitle", {
   default: "",
});
</script>

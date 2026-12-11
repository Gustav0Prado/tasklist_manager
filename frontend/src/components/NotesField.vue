<template>
   <v-container class="pa-0 pb-2 -my-2">
      <v-label> Notas </v-label>
      <v-textarea v-model="note" autoGrow clearable counter />
   </v-container>
</template>

<script setup lang="ts">
const note = defineModel<string | null>({
   default: null,
});
</script>

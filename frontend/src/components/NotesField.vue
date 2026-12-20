<template>
   <div class="rounded-2xl border border-line px-5 pt-3">
      <v-container class="pa-0">
         <v-label class="pb-1"> Notas </v-label>
         <v-textarea v-model="note" auto-grow clearable counter rows="2" />
      </v-container>
   </div>
</template>

<script setup lang="ts">
const note = defineModel<string | null>({
   default: null,
});
</script>

<template>
   <div class="rounded-2xl border border-line px-5 pt-3">
      <v-container class="pa-0">
         <v-label class="text-sm pb-1">Título</v-label>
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
   </div>
</template>

<script setup lang="ts">
const title = defineModel<string>("title", {
   default: "",
});

defineProps({
   placeholder: String,
});
</script>

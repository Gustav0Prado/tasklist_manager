<template>
   <v-date-picker
      v-model="taskDate"
      hide-header
      hide-title
      show-adjacent-months
      color="primary"
      control-variant="modal"
   ></v-date-picker>
</template>

<script setup lang="ts">
const taskDate = defineModel<Date | null>("taskDate", {
   default: null,
});
</script>

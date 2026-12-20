<template>
   <v-date-picker
      v-model="taskDate"
      hide-header
      hide-title
      show-adjacent-months
      color="primary"
      control-variant="modal"
      :disabled="props.disabled"
      class="zoom-80 md:zoom-100"
   ></v-date-picker>
</template>

<script setup lang="ts">
const props = defineProps<{
   disabled?: boolean;
}>();
const taskDate = defineModel<Date | null>("taskDate", {
   default: null,
});
</script>

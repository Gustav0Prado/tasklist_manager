<template>
   <v-time-picker
      v-model="time"
      color="primary"
      format="24hr"
      class="[&_.v-time-picker-clock]:bg-background [&_.v-time-picker-clock__item]:cursor-pointer [&_.v-time-picker-clock__item:hover]:bg-primary/25"
   ></v-time-picker>
</template>

<script setup lang="ts">
const time = defineModel<string | null>({
   default: null,
});
</script>

<style lang="css" scoped>
:deep(.v-time-picker-clock__item > span) {
   font-size: 16px !important;
}
</style>

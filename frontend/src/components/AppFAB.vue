<template>
   <v-btn
      :icon="icon"
      color="primary"
      class="fixed z-50 bottom-6"
      :style="{ right: `${pos * 4}px` }"
   />
</template>

<script setup lang="ts">
withDefaults(
   defineProps<{
      icon?: string;
      pos?: number;
   }>(),
   {
      icon: "mdi-plus",
      pos: 6,
   },
);
</script>

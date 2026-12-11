<template>
   <v-label class="text-sm pb-1"> {{ fieldTitle }} </v-label>
   <v-select
      bg-color="background"
      item-title="name"
      item-value="name"
      variant="solo"
      rounded="xl"
      :items="list"
      :model-value="list.find((item) => item.id === selected)?.name ?? null"
      @update:model-value="selectItem"
   />
</template>

<script setup lang="ts">
import type { ListItem } from "@/types";
import { watch } from "vue";

const props = defineProps<{
   fieldTitle: string;
   list: ListItem[];
}>();

const selected = defineModel<string | number | null>("selected", {
   default: null,
});

function selectItem(name: string) {
   selected.value = props.list.find((item) => item.name === name)?.id ?? null;
}

watch(
   () => props.list,
   (list) => {
      if (selected.value === null && list.length > 0) {
         selected.value = list[0]?.id ?? null;
      }
   },
   { immediate: true },
);
</script>

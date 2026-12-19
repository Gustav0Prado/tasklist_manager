<template>
   <div class="rounded-2xl border border-line px-5 pt-3">
      <v-label class="text-sm pb-1"> {{ fieldTitle }} </v-label>
      <v-select
         bg-color="background"
         item-title="name"
         item-value="name"
         variant="solo"
         rounded="xl"
         :items="list"
         :disabled="props.disabled"
         :model-value="list.find((item) => item.id === selected)?.name ?? null"
         @update:model-value="selectItem"
      />
   </div>
</template>

<script setup lang="ts">
import type { ListItem } from "@/types";

const props = defineProps<{
   fieldTitle: string;
   list: ListItem[];
   disabled?: boolean;
}>();

const selected = defineModel<string | number | null>("selected", {
   default: null,
});

function selectItem(name: string) {
   selected.value = props.list.find((item) => item.name === name)?.id ?? null;
}
</script>

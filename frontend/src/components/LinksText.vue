<template>
   <v-list-item
      v-for="item in items"
      :key="item.to"
      :title="item.title"
      :prepend-icon="item.icon"
      :to="item.to"
      :color="item.tonal ? undefined : 'primary'"
      :base-color="item.tonal ? item.color : undefined"
      rounded="xl"
      :variant="item.tonal || isActive(item) ? 'tonal' : 'text'"
      density="compact"
      class="custom-compact-list [&_.v-list-item-title]:text-sm"
      :class="{
         'before:absolute before:inset-0 before:bg-black/50':
            dimInactive && !isActive(item),
         '[&_.v-list-item-title]:brightness-175': isActive(item),
      }"
   >
      <template v-if="item.color" #prepend>
         <span class="flex items-center justify-center w-6 h-6">
            <span
               class="w-3 h-3 rounded-full"
               :style="{ backgroundColor: item.color }"
            />
         </span>
      </template>

      <template #append>
         <v-menu v-if="showMenu && !item.is_protected" location="bottom end">
            <template #activator="{ props }">
               <v-btn
                  v-bind="props"
                  icon="mdi-dots-vertical"
                  variant="text"
                  density="compact"
                  size="small"
                  @click.prevent.stop
               />
            </template>

            <v-list density="compact">
               <v-list-item title="Mudar cor" prepend-icon="mdi-palette" />
               <v-list-item title="Renomear" prepend-icon="mdi-pencil" />
               <v-list-item title="Excluir" prepend-icon="mdi-delete" />
            </v-list>
         </v-menu>
      </template>
   </v-list-item>
</template>

<script setup lang="ts">
import { useRoute } from "vue-router";
import type { LinkItem } from "@/types";

defineProps<{ items: LinkItem[]; dimInactive?: boolean; showMenu?: boolean }>();

const route = useRoute();

function isActive(item: LinkItem) {
   return route.path === item.to;
}
</script>

<style lang="css">
.custom-compact-list .v-list-item__spacer {
   width: 8px !important;
}
</style>

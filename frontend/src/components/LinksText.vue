<template>
   <v-list-item
      v-for="item in items"
      :key="item.to"
      :title="item.title"
      :prepend-icon="item.icon"
      :to="item.to"
      :color="item.tonal ? undefined : 'primary'"
      rounded="xl"
      :variant="item.tonal ? 'text' : isActive(item) ? 'tonal' : 'text'"
      :style="
         item.tonal && item.color
            ? categoryStyle(item.color, isActive(item))
            : undefined
      "
      density="compact"
      class="custom-compact-list [&_.v-list-item-title]:text-sm"
      :class="{
         'opacity-75 hover:opacity-100': dimInactive && !isActive(item),
         '[&_.v-list-item-title]:brightness-175': isActive(item) && !item.tonal,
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
         <v-menu
            v-if="showMenu && item.id != null && !item.is_protected"
            location="bottom end"
         >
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
               <v-list-item
                  title="Editar"
                  prepend-icon="mdi-pencil"
                  class="hover:cursor-pointer"
                  @click.stop="emit('edit', item)"
               />
               <v-list-item
                  title="Excluir"
                  prepend-icon="mdi-delete"
                  class="hover:cursor-pointer"
                  @click.stop="emit('delete', item)"
               />
            </v-list>
         </v-menu>
      </template>
   </v-list-item>
</template>

<script setup lang="ts">
import { useRoute } from "vue-router";
import type { LinkItem } from "@/types";

defineProps<{ items: LinkItem[]; dimInactive?: boolean; showMenu?: boolean }>();

const emit = defineEmits<{
   edit: [item: LinkItem];
   delete: [item: LinkItem];
}>();

const route = useRoute();

function isActive(item: LinkItem) {
   return route.path === item.to;
}

/*
 * As categorias usam uma cor hex livre, então o `tonal` padrão do Vuetify
 * fica pálido demais no tema claro e o texto na cor pura perde contraste.
 * O fundo é montado com a própria cor e o texto é puxado em direção ao `ink`
 * do tema: escurece no claro e clareia no escuro.
 */
function categoryStyle(color: string, active: boolean) {
   return {
      backgroundColor: `color-mix(in srgb, ${color} ${active ? 26 : 14}%, transparent)`,
      color: `color-mix(in srgb, ${color} 55%, rgb(var(--v-theme-ink)))`,
   };
}
</script>

<style lang="css">
.custom-compact-list .v-list-item__spacer {
   width: 8px !important;
}
</style>

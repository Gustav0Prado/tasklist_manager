<template>
   <v-sheet color="background" class="items-center p-2">
      <template v-if="!compactRail">
         <!-- Título da seção -->
         <v-list-subheader class="pl-1">
            Categorias
         </v-list-subheader>

         <!-- Lista de categorias -->
         <v-list nav>
            <LinksText :items="categoryLinks" dim-inactive />
         </v-list>

         <!-- Botão de nova categoria -->
         <v-btn
            v-if="!compactRail"
            variant="text"
            :ripple="false"
            class="w-full justify-start text-left"
            prepend-icon="mdi-plus-box"
         >
            Nova Categoria
         </v-btn>
      </template>

      <v-list v-else nav>
         <div class="flex justify-center">
            <div class="flex items-center justify-center w-10 h-10">
               <v-icon>mdi-format-list-bulleted</v-icon>
            </div>
         </div>

         <LinksIcon :items="categoryLinks" :start-index="1" dim-inactive />

         <div class="flex justify-center mt-1">
            <div class="flex items-center justify-center w-10 h-10">
               <v-icon>mdi-plus-box</v-icon>
            </div>
         </div>
      </v-list>
   </v-sheet>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useCategoriesStore } from "@/stores/categories";
import type { LinkItem } from "@/types";
import LinksText from "@/components/LinksText.vue";
import LinksIcon from "@/components/LinksIcon.vue";

defineProps<{ compactRail: boolean }>();

const categoriesStore = useCategoriesStore();

const categoryLinks = computed<LinkItem[]>(() =>
   categoriesStore.items.map((cat) => ({
      title: cat.name,
      to: `/categoria/${cat.id}`,
      color: cat.color,
      tonal: true,
   })),
);
</script

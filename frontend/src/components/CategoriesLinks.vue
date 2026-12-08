<template>
   <v-sheet color="background" class="items-center p-2">
      <template v-if="!compactRail">
         <!-- Título da seção -->
         <v-list-subheader class="pl-1"> Categorias </v-list-subheader>

         <!-- Lista de categorias -->
         <v-list nav>
            <LinksText :items="categoryLinks" dim-inactive showMenu />
         </v-list>

         <!-- Botão de nova categoria -->
         <v-btn
            v-if="!compactRail"
            variant="text"
            :ripple="false"
            class="w-full justify-start text-left"
            prepend-icon="mdi-plus-box"
            @click="emit('openCategoryDialog')"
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

         <LinksIcon
            :items="categoryLinks"
            :start-index="1"
            dim-inactive
            outline-none
         />

         <div
            class="flex justify-center mt-1"
            @click="emit('openCategoryDialog')"
         >
            <div
               class="flex items-center justify-center w-10 h-10 cursor-pointer"
               @click="console.log('clicked!!')"
            >
               <v-icon class="">mdi-plus-box</v-icon>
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
   categoriesStore.navItems.map((cat) => ({
      title: cat.name,
      to: cat.id ? `/categorias/${cat.id}` : "/categorias",
      color: cat.color ? cat.color : "#D3D3D3",
      tonal: true,
      is_protected: cat.is_protected,
   })),
);

const emit = defineEmits<{
   openCategoryDialog: [];
}>();
</script>

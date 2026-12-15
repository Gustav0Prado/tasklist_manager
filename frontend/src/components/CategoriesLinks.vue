<template>
   <v-sheet class="items-center p-2">
      <template v-if="!compactRail">
         <!-- Título da seção -->
         <v-list-subheader class="pl-1"> Categorias </v-list-subheader>

         <!-- Lista de categorias -->
         <v-list nav>
            <LinksText
               :items="categoryLinks"
               dim-inactive
               showMenu
               @edit="editCategory"
               @delete="deleteCategory"
            />
         </v-list>

         <!-- Botão de nova categoria -->
         <v-btn
            v-if="!compactRail"
            variant="text"
            :ripple="false"
            class="w-full justify-center"
            prepend-icon="mdi-plus-box"
            @click="uiStore.openCategory()"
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
            outlineNone
         />

         <div class="flex justify-center mt-1" @click="uiStore.openCategory()">
            <div
               class="flex items-center justify-center w-10 h-10 cursor-pointer"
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
import { useUiStore } from "@/stores/ui";
import type { Category, LinkItem } from "@/types";
import LinksText from "@/components/LinksText.vue";
import LinksIcon from "@/components/LinksIcon.vue";

defineProps<{ compactRail: boolean }>();

const categoriesStore = useCategoriesStore();
const uiStore = useUiStore();

const categoryLinks = computed<LinkItem[]>(() =>
   categoriesStore.navItems.map((cat) => ({
      id: cat.id,
      title: cat.name,
      to: cat.id ? `/categorias/${cat.id}` : "/categorias",
      color: cat.color ? cat.color : "#D3D3D3",
      tonal: true,
      is_protected: cat.is_protected,
   })),
);

function findCategory(item: LinkItem): Category | undefined {
   return categoriesStore.items.find((category) => category.id === item.id);
}

function editCategory(item: LinkItem) {
   const category = findCategory(item);
   if (category) uiStore.openCategory(category);
}

function deleteCategory(item: LinkItem) {
   const category = findCategory(item);
   if (category) uiStore.openDeleteCategory(category);
}
</script>

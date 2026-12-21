<template>
   <v-dialog
      v-model="showDialog"
      :persistent="saving"
      opacity="80%"
      width="90%"
      max-width="480"
      scrollable
   >
      <v-card class="p-5 rounded-3xl">
         <v-card-title v-if="uiStore.editingCategory === null" class="pa-2">
            Nova categoria
         </v-card-title>
         <v-card-title v-else class="pa-2"> Editar categoria </v-card-title>

         <v-card-text class="pa-0">
            <div class="flex flex-col gap-2 px-2 pb-2">
               <TextPicker
                  v-model:title="draft.name"
                  placeholder="Ex.: Esportes, Arte, Social, etc"
               />

               <div>
                  <v-label class="text-sm pb-1">Cor</v-label>

                  <v-color-picker
                     v-model="draft.color"
                     hide-inputs
                     class="w-full"
                  />
               </div>
            </div>
         </v-card-text>

         <!-- Botões do card -->
         <v-card-actions class="flex flex-wrap pt-4">
            <v-btn
               @click="uiStore.closeCategory()"
               :disabled="saving"
               variant="outlined"
               class="border-line"
               rounded="lg"
               size="large"
               >Descartar</v-btn
            >

            <v-btn
               @click="saveCategory()"
               :loading="saving"
               variant="tonal"
               color="primary"
               rounded="lg"
               size="large"
               >Salvar categoria</v-btn
            >
         </v-card-actions>
      </v-card>
   </v-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import { useUiStore } from "@/stores/ui";
import { useCategoriesStore } from "@/stores/categories";
import type { CategoryPayload } from "@/types";
import TextPicker from "./TextPicker.vue";

const emptyCategory: CategoryPayload = {
   name: "",
   color: "",
};

const uiStore = useUiStore();
const categoriesStore = useCategoriesStore();

const showDialog = defineModel<boolean>({ default: false });
const draft = ref<CategoryPayload>({ ...emptyCategory });
const saving = ref(false);

watch(showDialog, (open) => {
   if (!open) return;

   const category = uiStore.editingCategory;

   draft.value = category
      ? {
           name: category.name,
           color: category.color,
        }
      : {
           ...emptyCategory,
           name: uiStore.categoryDefaults.name,
           color: uiStore.categoryDefaults.color,
        };
});

async function saveCategory() {
   if (saving.value) return;

   saving.value = true;

   try {
      const saved = await categoriesStore.save(
         draft.value,
         uiStore.editingCategory?.id,
      );
      if (saved) uiStore.closeCategory();
   } finally {
      saving.value = false;
   }
}
</script>

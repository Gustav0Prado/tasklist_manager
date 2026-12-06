import { defineStore } from "pinia";
import { ref } from "vue";
import { useUiStore } from "./ui";
import { categoriesApi } from "@/api/categories";
import { apiError } from "@/api/http";
import { type Category, type CategoryPayload } from "@/types";

export const useCategoriesStore = defineStore("categories", () => {
   const ui = useUiStore();

   const loading = ref<boolean>(true);
   const hasFailed = ref<boolean>(false);
   const items = ref<Category[]>([]);

   async function storeFetch() {
      loading.value = true;

      try {
         items.value = await categoriesApi.index();
         hasFailed.value = false;
      } catch (e) {
         items.value = [];
         hasFailed.value = true;
         ui.notify(apiError(e), "error");
      } finally {
         loading.value = false;
      }
   }

   async function save(
      category: CategoryPayload,
      id?: number,
   ): Promise<boolean> {
      try {
         if (id != null) {
            await categoriesApi.update(id, category);
         } else {
            await categoriesApi.create(category);
         }

         ui.notify("Categoria salva com sucesso!", "success");
         await storeFetch();

         return true;
      } catch (e) {
         ui.notify(apiError(e), "error");
         return false;
      }
   }

   async function remove(id: number) {
      try {
         await categoriesApi.destroy(id);
         ui.notify("Categoria removida com sucesso!", "success");

         items.value = items.value.filter((item) => item.id !== id);
      } catch (e) {
         ui.notify(apiError(e), "error");
      }
   }

   return {
      loading,
      hasFailed,
      items,

      storeFetch,
      save,
      remove,
   };
});

import { defineStore } from "pinia";
import { computed, ref } from "vue";
import { useUiStore } from "./ui";
import { categoriesApi } from "@/api/categories";
import { apiError } from "@/api/http";
import {
   type Category,
   type CategoryPayload,
   type AllCategoriesItem,
   type CategoryNavItem,
} from "@/types";

const ALL_CATEGORIES = Object.freeze<AllCategoriesItem>({
   id: null,
   name: "Todas",
   color: null,
   is_protected: true,
   is_all: true,
});

export const useCategoriesStore = defineStore("categories", () => {
   const ui = useUiStore();

   const loading = ref<boolean>(true);
   const hasFailed = ref<boolean>(false);
   const items = ref<Category[]>([]);
   const navItems = computed<CategoryNavItem[]>(() => [
      ALL_CATEGORIES,
      ...items.value,
   ]);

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
      navItems,

      storeFetch,
      save,
      remove,
   };
});

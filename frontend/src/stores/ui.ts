import { defineStore } from "pinia";
import { computed, reactive, ref } from "vue";
import {
   type Category,
   type NotificationType,
   type RecurrenceType,
   type Task,
} from "@/types";
import { useTheme } from "vuetify";
import { savePrimaryColor } from "@/utils/themeStorage";

type TaskDefaults = {
   title: string;
   date: string | null;
   categoryId: number | null;
   recurrenceType: RecurrenceType;
};

const EMPTY_TASK_DEFAULTS: TaskDefaults = {
   title: "",
   date: null,
   categoryId: null,
   recurrenceType: "none",
};

type CategoryDefaults = {
   name: string;
   color: string;
};

const EMPTY_CATEGORY_DEFAULTS: CategoryDefaults = {
   name: "",
   color: "",
};

export const useUiStore = defineStore("ui", () => {
   const taskDialog = ref(false);
   const categoryDialog = ref(false);
   const filterDialog = ref(false);

   const editingTask = ref<Task | null>(null);
   const editingCategory = ref<Category | null>(null);
   const deleteTaskDialog = ref(false);
   const deletingTask = ref<Task | null>(null);
   const deleteCategoryDialog = ref(false);
   const deletingCategory = ref<Category | null>(null);

   const taskDefaults = ref<TaskDefaults>({ ...EMPTY_TASK_DEFAULTS });
   const categoryDefaults = ref<CategoryDefaults>({
      ...EMPTY_CATEGORY_DEFAULTS,
   });
   const defaultCategoryId = computed(() => taskDefaults.value.categoryId);

   const alarmTask = ref<Task | null>(null);

   const snackbar: {
      show: boolean;
      text: string;
      type: NotificationType;
   } = reactive({
      show: false,
      text: "",
      type: "success",
   });

   function openTask(task?: Task, defaults?: Partial<TaskDefaults>) {
      editingTask.value = task ?? null;

      taskDefaults.value = task
         ? { ...EMPTY_TASK_DEFAULTS }
         : { ...EMPTY_TASK_DEFAULTS, ...defaults };

      taskDialog.value = true;
   }

   function closeTask() {
      taskDialog.value = false;
      editingTask.value = null;
      taskDefaults.value = { ...EMPTY_TASK_DEFAULTS };
   }

   function openCategory(
      category?: Category,
      defaults?: Partial<CategoryDefaults>,
   ) {
      categoryDialog.value = true;

      categoryDefaults.value = category
         ? { ...EMPTY_CATEGORY_DEFAULTS }
         : { ...EMPTY_CATEGORY_DEFAULTS, ...defaults };

      editingCategory.value = category ?? null;
   }

   function closeCategory() {
      categoryDialog.value = false;
      editingCategory.value = null;
      categoryDefaults.value = { ...EMPTY_CATEGORY_DEFAULTS };
   }

   function openDeleteTask(task: Task) {
      deletingTask.value = task;
      deleteTaskDialog.value = true;
   }

   function closeDeleteTask() {
      deleteTaskDialog.value = false;
      deletingTask.value = null;
   }

   function openDeleteCategory(category: Category) {
      deletingCategory.value = category;
      deleteCategoryDialog.value = true;
   }

   function closeDeleteCategory() {
      deleteCategoryDialog.value = false;
      deletingCategory.value = null;
   }

   function openFilter() {
      filterDialog.value = true;
   }

   function closeFilter() {
      filterDialog.value = false;
   }

   function showAlarm(task: Task) {
      alarmTask.value = task;
   }

   function closeAlarm() {
      alarmTask.value = null;
   }

   function notify(text?: string, type?: NotificationType) {
      snackbar.text = text ?? "";
      snackbar.type = type ?? "success";
      snackbar.show = true;
   }

   function closeSnackbar() {
      snackbar.show = false;
   }

   const theme = useTheme();
   function changePrimaryColor(color: string) {
      for (const themeName of Object.keys(theme.themes.value)) {
         if (theme.themes.value[themeName])
            theme.themes.value[themeName].colors.primary = color;
      }

      savePrimaryColor(color);
   }

   const isDark = computed(() => theme.global.current.value.dark);
   function toggleTheme(value: boolean | null) {
      theme.change(value ? "dark" : "light");
   }

   return {
      changePrimaryColor,
      toggleTheme,
      isDark,

      taskDialog,
      categoryDialog,
      deleteTaskDialog,
      deleteCategoryDialog,
      filterDialog,

      editingTask,
      editingCategory,
      deletingTask,
      deletingCategory,
      taskDefaults,
      categoryDefaults,
      defaultCategoryId,
      alarmTask,
      snackbar,

      openTask,
      closeTask,
      openCategory,
      closeCategory,
      openDeleteTask,
      closeDeleteTask,
      openDeleteCategory,
      closeDeleteCategory,
      openFilter,
      closeFilter,
      showAlarm,
      closeAlarm,
      notify,
      closeSnackbar,
   };
});

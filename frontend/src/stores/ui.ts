import { defineStore } from "pinia";
import { computed, reactive, ref } from "vue";
import {
   type Category,
   type NotificationType,
   type RecurrenceType,
   type Task,
} from "@/types";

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

export const useUiStore = defineStore("ui", () => {
   const taskDialog = ref(false);
   const categoryDialog = ref(false);
   const filterDialog = ref(false);

   const editingTask = ref<Task | null>(null);
   const editingCategory = ref<Category | null>(null);

   const taskDefaults = ref<TaskDefaults>({ ...EMPTY_TASK_DEFAULTS });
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

   function openCategory(category?: Category) {
      categoryDialog.value = true;
      editingCategory.value = category ?? null;
   }

   function closeCategory() {
      categoryDialog.value = false;
      editingCategory.value = null;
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

   function notify(text?: string, type?: NotificationType) {
      snackbar.text = text ?? "";
      snackbar.type = type ?? "success";
      snackbar.show = true;
   }

   function closeSnackbar() {
      snackbar.show = false;
   }

   return {
      taskDialog,
      categoryDialog,
      filterDialog,

      editingTask,
      editingCategory,
      taskDefaults,
      defaultCategoryId,
      alarmTask,
      snackbar,

      openTask,
      closeTask,
      openCategory,
      closeCategory,
      openFilter,
      closeFilter,
      showAlarm,
      notify,
      closeSnackbar,
   };
});

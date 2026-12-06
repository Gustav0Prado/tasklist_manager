import { defineStore } from "pinia";
import { reactive, ref } from "vue";
import { type Task, type NotificationType, type Category } from "@/types";

export const useUiStore = defineStore("ui", () => {
   const taskDialog = ref(false);
   const categoryDialog = ref(false);

   const editingTask = ref<Task | null>(null);
   const editingCategory = ref<Category | null>(null);

   const alarmTask = ref<Task | null>(null);

   const snackbar: {
      text: string;
      type: NotificationType;
      visible: boolean;
   } = reactive({
      text: "",
      type: "success",
      visible: false,
   });

   function openTask(task?: Task) {
      taskDialog.value = true;
      editingTask.value = task ?? null;
   }

   function openCategory(category?: Category) {
      categoryDialog.value = true;
      editingCategory.value = category ?? null;
   }

   function showAlarm(task: Task) {
      alarmTask.value = task;
   }

   function notify(text?: string, type?: NotificationType) {
      snackbar.text = text ?? "";
      snackbar.type = type ?? "success";
      snackbar.visible = true;
   }

   return {
      taskDialog,
      categoryDialog,
      editingTask,
      editingCategory,
      alarmTask,
      snackbar,

      openTask,
      openCategory,
      showAlarm,
      notify,
   };
});

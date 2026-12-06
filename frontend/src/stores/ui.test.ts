import { describe, it, expect, beforeEach } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { useUiStore } from "./ui";
import type { Task, Category } from "@/types";

describe("UI Store", () => {
   beforeEach(() => {
      setActivePinia(createPinia());
   });

   it("deve abrir o diálogo de tarefa para criação", () => {
      const ui = useUiStore();

      ui.openTask();

      expect(ui.taskDialog).toBe(true);
      expect(ui.editingTask).toBeNull();
   });

   it("deve abrir o diálogo de tarefa para edição", () => {
      const ui = useUiStore();
      const task = { id: 1 } as Task;

      ui.openTask(task);

      expect(ui.taskDialog).toStrictEqual(true);
      expect(ui.editingTask).toStrictEqual(task);
   });

   it("deve abrir o diálogo de categoria para edição", () => {
      const ui = useUiStore();
      const category = { id: 1 } as Category;

      ui.openCategory(category);

      expect(ui.categoryDialog).toStrictEqual(true);
      expect(ui.editingCategory).toStrictEqual(category);
   });

   it("deve definir a tarefa do alarme", () => {
      const ui = useUiStore();
      const task = { id: 1 } as Task;

      ui.showAlarm(task);

      expect(ui.alarmTask).toStrictEqual(task);
   });

   it("deve exibir uma notificação", () => {
      const ui = useUiStore();

      ui.notify("Tarefa salva");

      expect(ui.snackbar.text).toStrictEqual("Tarefa salva");
      expect(ui.snackbar.type).toStrictEqual("success");
      expect(ui.snackbar.show).toStrictEqual(true);
   });

   it("deve fechar a snackbar", () => {
      const ui = useUiStore();

      ui.notify("Tarefa salva");
      ui.closeSnackbar();

      expect(ui.snackbar.show).toStrictEqual(false);
   });
});

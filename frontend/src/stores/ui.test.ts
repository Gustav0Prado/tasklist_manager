import { describe, it, expect, beforeEach } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { useUiStore } from "./ui";
import type { Task, Category } from "@/types";

describe("UI Store", () => {
   beforeEach(() => {
      setActivePinia(createPinia());
   });

   it("deve abrir o diálogo de tarefa para criação e zerar os defaults", () => {
      const ui = useUiStore();

      ui.openTask();

      expect(ui.taskDialog).toBe(true);
      expect(ui.editingTask).toBeNull();
      expect(ui.taskDefaults).toStrictEqual({
         title: "",
         date: null,
         categoryId: null,
         recurrenceType: "none",
      });
   });

   it("deve aplicar a categoria padrão ao criar uma tarefa", () => {
      const ui = useUiStore();

      ui.openTask(undefined, { categoryId: 2 });

      expect(ui.taskDefaults.categoryId).toStrictEqual(2);
   });

   it("deve aplicar a data padrão ao criar uma tarefa", () => {
      const ui = useUiStore();

      ui.openTask(undefined, { date: "2026-12-08" });

      expect(ui.taskDefaults.date).toStrictEqual("2026-12-08");
   });

   it("deve aplicar a recorrência padrão ao criar uma tarefa", () => {
      const ui = useUiStore();

      ui.openTask(undefined, { recurrenceType: "daily" });

      expect(ui.taskDefaults.recurrenceType).toStrictEqual("daily");
   });

   it("deve aplicar o título padrão ao criar uma tarefa", () => {
      const ui = useUiStore();

      ui.openTask(undefined, { title: "Revisar PR" });

      expect(ui.taskDefaults.title).toStrictEqual("Revisar PR");
   });

   it("deve limpar os defaults ao editar uma tarefa", () => {
      const ui = useUiStore();
      const task = { id: 1 } as Task;

      ui.openTask(undefined, {
         title: "Tarefa antiga",
         categoryId: 2,
         date: "2026-12-08",
         recurrenceType: "daily",
      });
      ui.openTask(task);

      expect(ui.editingTask).toStrictEqual(task);
      expect(ui.taskDefaults).toStrictEqual({
         title: "",
         date: null,
         categoryId: null,
         recurrenceType: "none",
      });
   });

   it("deve limpar os defaults ao fechar o diálogo", () => {
      const ui = useUiStore();

      ui.openTask(undefined, {
         title: "Tarefa antiga",
         categoryId: 2,
         date: "2026-12-08",
         recurrenceType: "daily",
      });
      ui.closeTask();

      expect(ui.taskDialog).toBe(false);
      expect(ui.editingTask).toBeNull();
      expect(ui.taskDefaults).toStrictEqual({
         title: "",
         date: null,
         categoryId: null,
         recurrenceType: "none",
      });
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

   it("deve abrir o diálogo de criação de categoria com defaults", () => {
      const ui = useUiStore();

      ui.openCategory(undefined, { name: "Estudo", color: "#123456" });

      expect(ui.categoryDialog).toBe(true);
      expect(ui.editingCategory).toBeNull();
      expect(ui.categoryDefaults).toStrictEqual({
         name: "Estudo",
         color: "#123456",
      });
   });

   it("deve limpar os defaults ao editar uma categoria", () => {
      const ui = useUiStore();
      const category = { id: 1 } as Category;

      ui.openCategory(undefined, { name: "Estudo", color: "#123456" });
      ui.openCategory(category);

      expect(ui.editingCategory).toStrictEqual(category);
      expect(ui.categoryDefaults).toStrictEqual({
         name: "",
         color: "",
      });
   });

   it("deve abrir e fechar o diálogo de exclusão de categoria", () => {
      const ui = useUiStore();
      const category = { id: 1 } as Category;

      ui.openDeleteCategory(category);

      expect(ui.deleteCategoryDialog).toBe(true);
      expect(ui.deletingCategory).toStrictEqual(category);

      ui.closeDeleteCategory();

      expect(ui.deleteCategoryDialog).toBe(false);
      expect(ui.deletingCategory).toBeNull();
   });

   it("deve abrir e fechar o diálogo de exclusão de tarefa", () => {
      const ui = useUiStore();
      const task = { id: 1 } as Task;

      ui.openDeleteTask(task);

      expect(ui.deleteTaskDialog).toBe(true);
      expect(ui.deletingTask).toStrictEqual(task);

      ui.closeDeleteTask();

      expect(ui.deleteTaskDialog).toBe(false);
      expect(ui.deletingTask).toBeNull();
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

import { describe, it, expect, beforeEach } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { useAlarmsStore } from "./alarms";
import type { Task } from "@/types";

const task: Task = {
   id: 1,
   title: "Tarefa com alarme",
   notes: null,
   category_id: null,
   category: null,
   date: "2026-12-18",
   time: "16:30",
   recurrence_type: "none",
   recurrence_days: null,
   done: false,
   occurrence_date: "2026-12-18",
};

const date = "2026-12-18";

describe("Alarms Store", () => {
   beforeEach(() => {
      setActivePinia(createPinia());
   });

   it("não dispara antes do horário da tarefa", () => {
      const alarms = useAlarmsStore();

      expect(alarms.claim(task, date, new Date("2026-12-18T16:29:59"))).toBe(
         false,
      );
   });

   it("dispara dentro da janela de dois minutos", () => {
      const alarms = useAlarmsStore();

      expect(alarms.claim(task, date, new Date("2026-12-18T16:31:59"))).toBe(
         true,
      );
   });

   it("não dispara depois da janela de dois minutos", () => {
      const alarms = useAlarmsStore();

      expect(alarms.claim(task, date, new Date("2026-12-18T16:32:01"))).toBe(
         false,
      );
   });

   it("não dispara a mesma ocorrência duas vezes", () => {
      const alarms = useAlarmsStore();
      const now = new Date("2026-12-18T16:30:30");

      expect(alarms.claim(task, date, now)).toBe(true);
      expect(alarms.claim(task, date, now)).toBe(false);
   });

   it("mantém o alarme adiado bloqueado por dez minutos", () => {
      const alarms = useAlarmsStore();
      const now = new Date("2026-12-18T16:30:30");

      expect(alarms.claim(task, date, now)).toBe(true);

      alarms.snooze(task, now);

      expect(alarms.claim(task, date, new Date("2026-12-18T16:40:29"))).toBe(
         false,
      );
   });

   it("dispara o alarme adiado mesmo fora da janela de dois minutos", () => {
      const alarms = useAlarmsStore();
      const now = new Date("2026-12-18T16:30:30");

      expect(alarms.claim(task, date, now)).toBe(true);

      alarms.snooze(task, now);

      expect(alarms.claim(task, date, new Date("2026-12-18T16:40:30"))).toBe(
         true,
      );
   });
});

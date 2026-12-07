import { createRouter, createWebHistory } from "vue-router";
import TodayView from "@/views/TodayView.vue";
import UpcomingView from "@/views/UpcomingView.vue";
import RecurringView from "@/views/RecurringView.vue";
import SettingsView from "@/views/SettingsView.vue";
import AllView from "@/views/AllView.vue";

const routes = [
   { path: "/", redirect: "/tarefas" },
   { path: "/tarefas", name: "all", component: AllView },
   { path: "/hoje", name: "today", component: TodayView },
   {
      path: "/categoria/:id",
      name: "category",
      component: TodayView,
      props: true,
   },
   { path: "/proximas", name: "upcoming", component: UpcomingView },
   { path: "/recorrentes", name: "recurring", component: RecurringView },
   { path: "/configuracoes", name: "settings", component: SettingsView },
];

const router = createRouter({
   history: createWebHistory(import.meta.env.BASE_URL),
   routes,
});

export default router;

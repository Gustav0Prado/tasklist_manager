import { createRouter, createWebHistory } from "vue-router";
import TodayView from "@/views/TodayView.vue";
import UpcomingView from "@/views/UpcomingView.vue";
import RecurringView from "@/views/RecurringView.vue";
import SettingsView from "@/views/SettingsView.vue";

const routes = [
   { path: "/", redirect: "/hoje" },
   { path: "/hoje", component: TodayView },
   { path: "/categoria/:id", component: TodayView },
   { path: "/proximas", component: UpcomingView },
   { path: "/recorrentes", component: RecurringView },
   { path: "/configuracoes", component: SettingsView },
];

const router = createRouter({
   history: createWebHistory(import.meta.env.BASE_URL),
   routes,
});

export default router;

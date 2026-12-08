import { createRouter, createWebHistory } from "vue-router";
import TodayView from "@/views/TodayView.vue";
import UpcomingView from "@/views/UpcomingView.vue";
import RecurringView from "@/views/RecurringView.vue";
import SettingsView from "@/views/SettingsView.vue";
import AllView from "@/views/AllView.vue";
import CategoryView from "@/views/CategoryView.vue";
import CategoriesView from "@/views/CategoriesView.vue";

const routes = [
   { path: "/", redirect: "/hoje" },
   { path: "/todas", name: "all", component: AllView },
   { path: "/hoje", name: "today", component: TodayView },
   {
      path: "/categorias/:id",
      name: "category",
      component: CategoryView,
      props: true,
   },
   {
      path: "/categorias",
      name: "categorias",
      component: CategoriesView,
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

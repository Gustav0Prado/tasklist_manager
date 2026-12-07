<template>
   <div
      v-for="(item, index) in items"
      :key="item.to"
      class="flex justify-center"
      :class="{ 'mt-1': startIndex + index > 0 }"
   >
      <router-link
         :to="item.to"
         :title="item.title"
         class="relative flex items-center justify-center w-10 h-10 rounded-xl overflow-hidden no-underline transition-colors"
         :class="[
            isActive(item)
               ? 'bg-[rgba(var(--v-theme-primary),0.2)] text-[rgb(var(--v-theme-primary))]'
               : 'text-[rgba(var(--v-theme-on-surface),0.7)] hover:bg-[rgba(var(--v-theme-on-surface),0.08)]',
            {
               'before:absolute before:inset-0 before:bg-black/40 before:z-10':
                  dimInactive && !isActive(item),
            },
         ]"
      >
         <span
            v-if="item.color"
            class="w-6 h-6 rounded-md"
            :class="{ 'brightness-150': isActive(item) }"
            :style="{ backgroundColor: item.color }"
         />
         <v-icon
            v-else
            :icon="item.icon"
            :class="{ 'brightness-150': isActive(item) }"
         />
      </router-link>
   </div>
</template>

<script setup lang="ts">
import { useRoute } from "vue-router";
import type { LinkItem } from "@/types";

withDefaults(
   defineProps<{
      items: LinkItem[];
      startIndex?: number;
      dimInactive?: boolean;
   }>(),
   {
      startIndex: 0,
      dimInactive: false,
   },
);

const route = useRoute();

function isActive(item: LinkItem) {
   return route.path === item.to;
}
</script>

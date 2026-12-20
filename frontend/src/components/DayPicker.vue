<template>
   <div class="rounded-2xl border border-line px-5 py-3">
      <v-container class="pa-0">
         <v-label class="text-sm pb-2"> Em quais dias da semana? </v-label>
         <v-btn-toggle
            v-model="recurrentDays"
            multiple
            class="flex flex-wrap gap-2"
         >
            <v-btn
               v-for="day in days"
               :key="day.id"
               :value="day.id"
               :text="day.name"
               activeColor="primary"
               baseColor="background"
               class="h-10! rounded-3xl border border-line [&.v-btn--active]:[--v-activated-opacity:0] [&.v-btn--active]:[--v-selected-opacity:0]"
            />
         </v-btn-toggle>
      </v-container>
   </div>
</template>

<script setup lang="ts">
interface Day {
   id: number;
   name: string;
}

const recurrentDays = defineModel<number[] | null>("recurrentDays", {
   default: () => [],
});

const days: Day[] = [
   {
      id: 0,
      name: "Dom",
   },
   {
      id: 1,
      name: "Seg",
   },
   {
      id: 2,
      name: "Ter",
   },
   {
      id: 3,
      name: "Qua",
   },
   {
      id: 4,
      name: "Qui",
   },
   {
      id: 5,
      name: "Sex",
   },
   {
      id: 6,
      name: "Sab",
   },
];
</script>

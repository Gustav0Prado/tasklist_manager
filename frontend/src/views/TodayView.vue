<template>
   <v-container></v-container>
   <h1 class="px-5">Hoje</h1>
   <TaskList :items="fakeTasks.concat(fakeTasks2)" hideDate />
</template>

<script setup lang="ts">
import { format } from "date-fns";
import TaskList from "@/components/TaskList.vue";
import { type Task } from "@/types";

const today: string = format(new Date(), "yyyy-MM-dd");
const baseClock: number = 8;

const texto: string =
   "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer egestas, quam id convallis vehicula, sapien felis ullamcorper nulla, placerat eleifend erat ante vel turpis. Etiam auctor dui sed nisi sagittis varius. Etiam auctor vulputate pulvinar. In non tortor in felis mattis pulvinar quis vitae eros. Nam sagittis vitae ex vel porta. Duis id diam eget nunc feugiat rutrum vitae non mi. Sed accumsan, nulla id pellentesque aliquam, neque ex interdum nisi, ut posuere quam mauris ac ex. Donec orci lacus, rutrum eu hendrerit sit amet, efficitur eleifend velit. In hac habitasse platea dictumst. Quisque convallis gravida libero vel scelerisque. Nullam tempor tellus ac mauris venenatis maximus. Cras placerat dapibus augue eu interdum.";

const fakeTasks: Task[] = Array.from({ length: 2 }, (_, index) => ({
   id: index + 1,
   title: `Tarefa ${index + 1}`,
   notes: (index + 1) % 2 === 0 ? texto : null,
   category_id: 1,
   category: {
      id: 1,
      name: "Teste",
      color: "#ff72bd",
   },
   date: today,
   time: `${(baseClock + 4 * index) % 24}:00`,
   recurrence_type: "none",
   recurrence_days: null,
   done: false,
   occurrence_date: null,
}));

const fakeTasks2: Task[] = Array.from({ length: 2 }, (_, index) => ({
   id: index + 1,
   title: `Tarefa ${index + 3}`,
   notes: (index + 1) % 2 === 0 ? texto : null,
   category_id: 1,
   category: {
      id: 1,
      name: "Teste",
      color: "#ff72bd",
   },
   date: today,
   time: `${(baseClock + 4 * index) % 24}:00`,
   recurrence_type: "weekly",
   recurrence_days: [0, 1, 2, 3],
   done: false,
   occurrence_date: null,
}));
</script>

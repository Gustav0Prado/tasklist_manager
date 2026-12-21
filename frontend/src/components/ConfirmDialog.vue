<template>
   <v-dialog
      v-model="showDialog"
      :persistent="loading"
      opacity="80%"
      width="90%"
      max-width="480"
   >
      <v-card class="p-5 rounded-3xl">
         <v-card-title class="pa-2">{{ title }}</v-card-title>
         <v-card-subtitle class="pa-2 whitespace-normal">{{
            message
         }}</v-card-subtitle>

         <v-card-actions class="flex flex-wrap pt-4">
            <v-btn
               @click="showDialog = false"
               :disabled="loading"
               variant="outlined"
               class="border-line"
               rounded="lg"
               size="large"
               >{{ cancelText }}</v-btn
            >

            <v-btn
               @click="onConfirm"
               :loading="loading"
               variant="tonal"
               :color="confirmColor"
               rounded="lg"
               size="large"
               >{{ confirmText }}</v-btn
            >
         </v-card-actions>
      </v-card>
   </v-dialog>
</template>

<script setup lang="ts">
const showDialog = defineModel<boolean>({ default: false });

const emit = defineEmits<{ confirm: [] }>();

const props = withDefaults(
   defineProps<{
      title: string;
      message: string;
      confirmText?: string;
      cancelText?: string;
      confirmColor?: string;
      loading?: boolean;
   }>(),
   {
      confirmText: "Confirmar",
      cancelText: "Cancelar",
      confirmColor: "primary",
      loading: false,
   },
);

function onConfirm() {
   if (props.loading) return;
   emit("confirm");
}
</script>

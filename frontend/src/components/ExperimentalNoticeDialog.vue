<template>
   <v-dialog
      v-model="showDialog"
      persistent
      scrollable
      width="90%"
      max-width="520"
      aria-labelledby="experimental-notice-title"
   >
      <v-card class="overflow-hidden rounded-3xl border-2 border-warning">
         <div class="flex items-center gap-3 bg-warning/20 px-6 py-4">
            <v-icon
               icon="mdi-alert-octagon"
               color="warning"
               size="40"
               aria-hidden="true"
            />
            <v-card-title
               id="experimental-notice-title"
               class="pa-0 text-lg font-extrabold whitespace-normal"
            >
               Aplicativo experimental
            </v-card-title>
         </div>

         <v-card-text class="px-6 py-5 text-base leading-relaxed">
            <p class="mb-3">
               Este site está em fase experimental e pode mudar ou apresentar
               falhas. Não há login nem conta: suas tarefas ficam guardadas
               apenas neste navegador e nesta sessão.
            </p>

            <ul class="list-disc space-y-2 pl-5">
               <li>
                  Para continuar vendo suas tarefas, use sempre o mesmo
                  navegador e não limpe os dados dele.
               </li>
               <li>
                  Se abrir o site em outro navegador, celular ou computador,
                  você vai começar com uma lista vazia.
               </li>
               <li>
                  Se limpar os cookies ou a sessão expirar, os dados daqui podem
                  não aparecer mais.
               </li>
               <li>
                  O aplicativo usa planos gratuitos de hospedagem e banco de
                  dados, então a primeira abertura e algumas ações podem demorar
                  mais que o normal. Isso é esperado.
               </li>
            </ul>

            <p class="mt-4 text-sm text-muted">
               Não use este aplicativo como único lugar para guardar informações
               importantes.
            </p>

            <p id="hold-instruction" class="mt-4 text-sm font-semibold">
               Para confirmar que você leu o aviso, segure o botão abaixo por 5
               segundos.
            </p>
         </v-card-text>

         <v-card-actions class="flex flex-col gap-3 px-6 pb-5 pt-0">
            <div
               class="h-1.5 w-full overflow-hidden rounded-full bg-warning/20"
               aria-hidden="true"
            >
               <div
                  class="h-full rounded-full bg-warning"
                  :style="{ width: `${holdProgress}%` }"
               />
            </div>

            <v-btn
               block
               color="warning"
               variant="flat"
               rounded="xl"
               size="large"
               class="font-bold select-none touch-none"
               aria-describedby="hold-instruction"
               @pointerdown="startHold"
               @pointerup="stopHold"
               @pointerleave="stopHold"
               @pointercancel="stopHold"
               @keydown.space.prevent="startHold"
               @keyup.space.prevent="stopHold"
               @keydown.enter.prevent="startHold"
               @keyup.enter.prevent="stopHold"
               @blur="stopHold"
               @contextmenu.prevent
            >
               {{ buttonLabel }}
            </v-btn>
         </v-card-actions>
      </v-card>
   </v-dialog>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue";

const HOLD_DURATION_MS = 5000;

const showDialog = defineModel<boolean>({ default: true });

const isHolding = ref(false);
const holdProgress = ref(0);
let frame: number | null = null;
let startedAt = 0;
let completed = false;

const remainingSeconds = computed(() =>
   Math.max(
      0,
      Math.ceil(((100 - holdProgress.value) / 100) * (HOLD_DURATION_MS / 1000)),
   ),
);

const buttonLabel = computed(() =>
   isHolding.value
      ? `Continue segurando (${remainingSeconds.value}s)`
      : `Segure para continuar (${HOLD_DURATION_MS / 1000}s)`,
);

function cancelFrame() {
   if (frame !== null) {
      cancelAnimationFrame(frame);
      frame = null;
   }
}

function tick(now: number) {
   if (!isHolding.value) return;

   const elapsed = now - startedAt;
   holdProgress.value = Math.min(100, (elapsed / HOLD_DURATION_MS) * 100);

   if (elapsed >= HOLD_DURATION_MS) {
      completeHold();
      return;
   }

   frame = requestAnimationFrame(tick);
}

function startHold() {
   if (completed || isHolding.value) return;

   isHolding.value = true;
   holdProgress.value = 0;
   startedAt = performance.now();
   frame = requestAnimationFrame(tick);
}

function stopHold() {
   cancelFrame();
   isHolding.value = false;

   if (!completed) holdProgress.value = 0;
}

function completeHold() {
   if (completed) return;

   completed = true;
   cancelFrame();
   isHolding.value = false;
   holdProgress.value = 100;
   showDialog.value = false;
}

watch(showDialog, (open) => {
   if (!open) return;

   completed = false;
   isHolding.value = false;
   holdProgress.value = 0;
   cancelFrame();
});

onBeforeUnmount(cancelFrame);
</script>

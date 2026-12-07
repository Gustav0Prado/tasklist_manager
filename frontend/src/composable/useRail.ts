import { ref } from "vue";

const DEFAULT_RAIL_TRANSITION_MS = 700;

function parseCssTime(value: string) {
   const time = value.trim();

   if (time.endsWith("ms")) return Number.parseFloat(time);
   if (time.endsWith("s")) return Number.parseFloat(time) * 1_000;

   return Number.parseFloat(time);
}

function getRailTransitionFallbackMs(event?: MouseEvent) {
   const drawer = (event?.currentTarget as HTMLElement | null)?.closest(
      ".v-navigation-drawer",
   );

   if (!drawer) return DEFAULT_RAIL_TRANSITION_MS;

   const durations = getComputedStyle(drawer)
      .transitionDuration.split(",")
      .map(parseCssTime)
      .filter(Number.isFinite);

   return durations.length > 0
      ? Math.max(...durations) + 100
      : DEFAULT_RAIL_TRANSITION_MS;
}

export function useRail() {
   const rail = ref(false);
   const compactRail = ref(false);

   let railTransitionToken = 0;
   let resolveRailTransition: (() => void) | null = null;

   function onDrawerTransitionEnd(event: TransitionEvent) {
      if (
         event.target !== event.currentTarget ||
         event.propertyName !== "width"
      ) {
         return;
      }

      resolveRailTransition?.();
      resolveRailTransition = null;
   }

   function waitForRailTransition(fallbackMs: number) {
      return new Promise<void>((resolve) => {
         resolveRailTransition = resolve;

         // Fallback caso o navegador não dispare transitionend para a largura.
         window.setTimeout(() => {
            if (resolveRailTransition === resolve) {
               resolveRailTransition = null;
               resolve();
            }
         }, fallbackMs);
      });
   }

   async function toggleRail(event?: MouseEvent) {
      const token = ++railTransitionToken;

      if (!rail.value) {
         // Fechando: mantém o conteúdo expandido até a animação terminar.
         rail.value = true;
         await waitForRailTransition(getRailTransitionFallbackMs(event));

         if (token === railTransitionToken && rail.value) {
            compactRail.value = true;
         }

         return;
      }

      // Abrindo: mostra o conteúdo expandido imediatamente.
      rail.value = false;
      compactRail.value = false;
   }

   return {
      rail,
      compactRail,
      onDrawerTransitionEnd,
      toggleRail,
   };
}

<template>
   <v-overlay
      :model-value="true"
      contained
      persistent
      scrim="#000000"
      opacity="0.80"
      class="align-center justify-center"
   >
      <div class="text-center">
         <p>Não foi possível carregar as tarefas.</p>
         <p class="mt-2 text-sm">
            Se o servidor estiver iniciando, a resposta pode demorar por causa
            dos planos gratuitos. Tente novamente em alguns segundos.
         </p>
      </div>
   </v-overlay>
</template>

<script lang="ts" setup>
// Корень сайта обслуживает две роли:
//
// - основной домен (`ipanema.app`, в dev — `localhost`) — публичная витрина
//   SaaS: представление системы и подключение;
// - поддомен бизнеса (`example.localhost`) — публичная страница онлайн-брони
//   этого зала. Раньше корень поддомена уводил на `/b/<slug>`; теперь отдаём
//   страницу напрямую, чтобы адрес бизнеса оставался поддоменом.
const { isTenant } = useTenant()
</script>

<template lang="pug">
PublicBooking(v-if="isTenant")
Landing(v-else)
</template>

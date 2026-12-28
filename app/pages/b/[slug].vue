<script lang="ts" setup>
// Запасной адрес публичной страницы брони на основном домене: `/b/<slug>`.
//
// Основной способ — поддомен бизнеса (`example.localhost`), где адрес берётся
// из Host. Этот маршрут нужен там, где поддомены недоступны (нет wildcard-DNS):
// адрес бизнеса приходит в пути и передаётся в публичные запросы параметром.
const route = useRoute()
const slug = computed(() => String(route.params.slug || ''))
</script>

<template lang="pug">
PublicBooking(:slug="slug")
</template>

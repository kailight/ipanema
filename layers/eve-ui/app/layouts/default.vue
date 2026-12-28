<script setup lang="ts">
const { loginModal, registrationModal } = useModals()
</script>

<template lang="pug">
#layout
  NuxtPage
  // LoginDialog(v-if="loginModal")
  // RegistrationDialog(v-if="registrationModal")
  Toaster
</template>

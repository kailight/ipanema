const loginModal = ref(false)
const registrationModal = ref(false)

export default function useModals() {
  return {
    loginModal,
    registrationModal
  }
}

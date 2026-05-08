import { ref } from 'vue'

const pendingItem = ref(null)

export function usePlacement() {
  return {
    pendingItem,
    requestPlacement: (item) => { pendingItem.value = item }
  }
}

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useId } from 'vue';
import AppButton from './AppButton.vue';

/**
 * Asks "are you sure?" before something that can't be undone. The parent shows it with v-if.
 * Focus starts on Cancel, the safe choice, and goes back where it was when the dialog closes.
 */
defineProps<{ title: string; message: string; confirmLabel: string }>();
const emit = defineEmits<{ confirm: []; cancel: [] }>();

const dialog = ref<HTMLDialogElement | null>(null);
const cancelButton = ref<InstanceType<typeof AppButton> | null>(null);
const titleId = useId();
const messageId = useId();
const returnFocusTo = document.activeElement as HTMLElement | null;
let confirmed = false;

onMounted(() => {
  dialog.value?.showModal();
  (cancelButton.value?.$el as HTMLButtonElement | undefined)?.focus();
});
onBeforeUnmount(() => returnFocusTo?.focus?.());

function confirm() {
  confirmed = true;
  dialog.value?.close();
}

/** Every way of closing (buttons, Esc) ends here, so the parent hears exactly one answer. */
function onClose() {
  if (confirmed) emit('confirm');
  else emit('cancel');
}
</script>

<template>
  <dialog
    ref="dialog"
    class="app-dialog confirm"
    role="alertdialog"
    :aria-labelledby="titleId"
    :aria-describedby="messageId"
    @close="onClose"
  >
    <div class="app-dialog__body">
      <div>
        <h2 :id="titleId" class="app-dialog__title">{{ title }}</h2>
        <p :id="messageId" class="app-dialog__subtitle">{{ message }}</p>
      </div>
      <div class="app-dialog__actions">
        <AppButton ref="cancelButton" variant="ghost" data-test="cancel" @click="dialog?.close()">
          Cancel
        </AppButton>
        <AppButton variant="ink" data-test="confirm" @click="confirm">{{ confirmLabel }}</AppButton>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.confirm {
  width: min(26rem, calc(100vw - 2 * var(--space-4)));
}
</style>

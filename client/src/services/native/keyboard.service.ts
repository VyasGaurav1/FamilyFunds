import { Keyboard } from '@capacitor/keyboard';

export function onKeyboardShow(callback: (info: { keyboardHeight: number }) => void) {
  Keyboard.addListener('keyboardWillShow', callback);
}

export function onKeyboardHide(callback: () => void) {
  Keyboard.addListener('keyboardWillHide', callback);
}

export function removeKeyboardListeners() {
  Keyboard.removeAllListeners();
}

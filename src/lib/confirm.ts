import { Alert } from 'react-native';

/** Confirm a destructive action. Resolves true if confirmed. */
export function confirm(title: string, message = '', confirmText = 'Delete'): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: confirmText, style: 'destructive', onPress: () => resolve(true) },
    ], { cancelable: true, onDismiss: () => resolve(false) });
  });
}

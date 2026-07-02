import { Network } from '@capacitor/network';
import type { ConnectionStatus } from '@capacitor/network';

export async function getNetworkStatus(): Promise<ConnectionStatus> {
  return Network.getStatus();
}

export function onNetworkChange(callback: (status: ConnectionStatus) => void) {
  Network.addListener('networkStatusChange', callback);
}

export function removeNetworkListeners() {
  Network.removeAllListeners();
}

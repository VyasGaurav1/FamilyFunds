import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { BiometricAuth } from '@aparajita/capacitor-biometric-auth';

interface BiometricState {
  isBiometricEnabled: boolean;
  hasAuthenticatedSession: boolean;
  setBiometricEnabled: (enabled: boolean) => void;
  setAuthenticatedSession: (auth: boolean) => void;
  authenticate: () => Promise<boolean>;
}

export const useBiometricStore = create<BiometricState>()(
  persist(
    (set, get) => ({
      isBiometricEnabled: false,
      hasAuthenticatedSession: false,
      
      setBiometricEnabled: (enabled) => set({ isBiometricEnabled: enabled }),
      setAuthenticatedSession: (auth) => set({ hasAuthenticatedSession: auth }),
      
      authenticate: async () => {
        try {
          const isAvailable = await BiometricAuth.checkBiometry();
          if (!isAvailable.isAvailable) {
            return true; // Fallback to true if device has no biometrics
          }
          
          await BiometricAuth.authenticate({
            reason: 'Unlock FamilyFunds',
            cancelTitle: 'Cancel',
            allowDeviceCredential: true,
          });
          
          return true;
        } catch (e) {
          console.error('Biometric error:', e);
          return false;
        }
      }
    }),
    {
      name: 'ff-biometric-settings',
      partialize: (state) => ({ isBiometricEnabled: state.isBiometricEnabled }), // only persist the enabled flag
    }
  )
);

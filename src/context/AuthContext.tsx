'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useSession, signOut } from 'next-auth/react';
import { useRouter, usePathname } from 'next/navigation';
import { Session } from 'next-auth';

interface AuthContextType {
    user: Session['user'] | null | undefined;
    status: 'authenticated' | 'unauthenticated' | 'loading';
    isLocked: boolean;
    isSetup: boolean;
    isSetupLoading?: boolean;
    unlock: () => void;
    lock: () => void;
    logout: () => void;
    setPin: (pin: string) => Promise<void>;
    verifyPin: (pin: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Helper to get the storage key for a user - Defined outside to avoid hook issues
const getStorageKey = (session: Session | null | undefined, type: 'pin' | 'bio') => {
    if (!session?.user) return null;
    const identifier = session.user.email || session.user.name || 'default_user';
    return `lifeline_${type}_${identifier}`;
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const { data: session, status } = useSession();
    const router = useRouter();
    const pathname = usePathname();
    const [isLocked, setIsLocked] = useState(true);
    const [isSetup, setIsSetup] = useState<boolean | null>(null);

    useEffect(() => {
        if (status === 'loading') return;

        if (status === 'unauthenticated') {
            setTimeout(() => {
                setIsSetup(false);
                setIsLocked(false);
            }, 0);
            return;
        }

        const pinKey = getStorageKey(session, 'pin');
        if (pinKey) {
            const savedHash = localStorage.getItem(pinKey);
            const hasPin = !!savedHash;
            setTimeout(() => {
                setIsSetup(hasPin);
                if (!hasPin) setIsLocked(false);
            }, 0);
        } else {
            setTimeout(() => {
                setIsSetup(false);
                setIsLocked(false);
            }, 0);
        }
    }, [status, session]);

    const unlock = () => setIsLocked(false);
    const lock = () => setIsLocked(true);
    const logout = () => signOut({ callbackUrl: '/login' });

    // Idle Auto-Lock
    useEffect(() => {
        let timeout: NodeJS.Timeout;
        const IDLE_TIMEOUT = 5 * 60 * 1000; // 5 minutes

        const resetTimer = () => {
            if (timeout) clearTimeout(timeout);
            if (isSetup === true && !isLocked && status === 'authenticated') {
                timeout = setTimeout(() => {
                    setIsLocked(true);
                }, IDLE_TIMEOUT);
            }
        };

        const events = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart'];

        // Throttled activity handler to prevent excessive function calls
        let lastActivityTime = Date.now();
        const handleActivity = () => {
            const now = Date.now();
            if (now - lastActivityTime > 1000) { // Throttle to 1s
                resetTimer();
                lastActivityTime = now;
            }
        };

        // Cross-tab synchronization
        const handleStorage = (e: StorageEvent) => {
            const pinKey = getStorageKey(session, 'pin');
            if (e.key === pinKey) {
                if (e.newValue) {
                    // PIN set in another tab -> Setup and Lock this tab immediately for security
                    setIsSetup(true);
                    setIsLocked(true);
                } else {
                    // PIN removed in another tab -> Unlock this tab
                    setIsSetup(false);
                    setIsLocked(false);
                }
            }
        };

        window.addEventListener('storage', handleStorage);

        if (isSetup === true && !isLocked) {
            resetTimer(); // Start timer
            events.forEach(event => window.addEventListener(event, handleActivity));
        }

        return () => {
            if (timeout) clearTimeout(timeout);
            events.forEach(event => window.removeEventListener(event, handleActivity));
            window.removeEventListener('storage', handleStorage);
        };
    }, [isSetup, isLocked, status, session]);

    const setPin = async (pin: string) => {
        const pinKey = getStorageKey(session, 'pin');
        if (!pinKey) return;

        const encoder = new TextEncoder();
        const data = encoder.encode(pin);
        const hash = await crypto.subtle.digest('SHA-256', data);
        const hashArray = Array.from(new Uint8Array(hash));
        const hashStr = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
        localStorage.setItem(pinKey, hashStr);
        setIsSetup(true);
    };

    const verifyPin = async (pin: string) => {
        const pinKey = getStorageKey(session, 'pin');
        if (!pinKey) return false;

        const savedHash = localStorage.getItem(pinKey);
        if (!savedHash) return false;

        const encoder = new TextEncoder();
        const data = encoder.encode(pin);
        const hash = await crypto.subtle.digest('SHA-256', data);
        const hashArray = Array.from(new Uint8Array(hash));
        const hashStr = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

        return hashStr === savedHash;
    };

    return (
        <AuthContext.Provider value={{
            user: session?.user,
            status,
            isLocked,
            isSetup: isSetup ?? false, // Fallback for consumers who expect boolean
            isSetupLoading: isSetup === null, // Expose loading state if needed, though mostly internal
            unlock,
            lock,
            logout,
            setPin,
            verifyPin
        }}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) throw new Error("useAuth must be used within AuthProvider");
    return context;
};

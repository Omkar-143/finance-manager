'use client';

import { useState, useEffect, useCallback } from 'react';
import { Lock, Fingerprint, Delete, ShieldCheck, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { ConfirmDialog } from './ConfirmDialog';

interface AppLockProps {
    onUnlock: () => void;
    isLocked: boolean;
}


const bufferToBase64 = (buffer: ArrayBuffer): string => {
    return btoa(String.fromCharCode(...new Uint8Array(buffer)))
        .replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
};

const base64ToBuffer = (base64: string): ArrayBuffer => {
    const padding = "=".repeat((4 - (base64.length % 4)) % 4);
    const base64Url = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
    const rawData = atob(base64Url);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray.buffer;
};

export function AppLock({ isLocked }: AppLockProps) {
    const { isSetup, isSetupLoading, setPin, verifyPin, unlock, logout, user } = useAuth();
    const [pin, setPinInput] = useState('');
    const [error, setError] = useState(false);
    const [biometricsAvailable, setBiometricsAvailable] = useState(false);
    const [biometricsRegistered, setBiometricsRegistered] = useState(false);
    const [loading, setLoading] = useState(false);

    const [confirmAction, setConfirmAction] = useState<{
        title: string;
        description: string;
        onConfirm: () => void;
        variant?: 'default' | 'destructive';
    } | null>(null);

    const getBioKey = useCallback(() => {
        if (!user) return null;
        const identifier = user.email || user.name || 'default_user';
        return `lifeline_bio_${identifier}`;
    }, [user]);

    useEffect(() => {
        // Client-side only check
        const key = getBioKey();
        if (key) {
            const savedBio = localStorage.getItem(key);
            setBiometricsRegistered(!!savedBio);
        }

        if (typeof window !== 'undefined' && 'PublicKeyCredential' in window) {
            window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
                .then(avail => setBiometricsAvailable(avail));
        }
    }, [getBioKey]);

    const handleBiometricRegister = useCallback(async () => {
        if (!biometricsAvailable || !user) return; // Added !user check for safety
        setLoading(true);
        try {
            const challenge = new Uint8Array(32);
            crypto.getRandomValues(challenge);

            const credential = await navigator.credentials.create({
                publicKey: {
                    challenge: challenge,
                    rp: { name: "Lifeline Finance" },
                    user: {
                        id: new Uint8Array(16),
                        name: user.email || "user@lifeline",
                        displayName: user.name || "User"
                    },
                    pubKeyCredParams: [{ alg: -7, type: "public-key" }, { alg: -257, type: "public-key" }],
                    authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required" },
                    timeout: 60000,
                    attestation: "none"
                }
            }) as PublicKeyCredential;

            if (credential) {
                const credId = bufferToBase64(credential.rawId);
                const key = getBioKey();
                if (key) {
                    localStorage.setItem(key, credId);
                    setBiometricsRegistered(true);
                    if (!isSetup) unlock();
                }
            }
        } catch (err) {
            console.error("Biometric registration failed", err);
            setError(true);
        } finally {
            setLoading(false);
        }
    }, [biometricsAvailable, user, getBioKey, isSetup, unlock]);

    const handleBiometricUnlock = useCallback(async () => {
        const key = getBioKey();
        if (!key) return;

        const savedCredId = localStorage.getItem(key);
        if (!savedCredId) return;

        setLoading(true);
        setError(false);
        try {
            const challenge = new Uint8Array(32);
            crypto.getRandomValues(challenge);

            const credential = await navigator.credentials.get({
                publicKey: {
                    challenge: challenge,
                    allowCredentials: [{
                        id: base64ToBuffer(savedCredId),
                        type: "public-key"
                    }],
                    userVerification: "required",
                    timeout: 60000
                }
            });

            if (credential) {
                unlock();
            }
        } catch (err) {
            console.error("Biometric unlock failed", err);
            setError(true);
        } finally {
            setLoading(false);
        }
    }, [unlock, getBioKey]);

    const handleNumber = useCallback((num: number) => {
        setPinInput(prev => {
            if (prev.length < 4) {
                setError(false);
                return prev + num.toString();
            }
            return prev;
        });
    }, []);

    const handleBackspace = useCallback(() => {
        setPinInput(prev => prev.slice(0, -1));
        setError(false);
    }, []);

    // Keyboard support
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (isLocked) {
                if (/^[0-9]$/.test(e.key)) {
                    handleNumber(parseInt(e.key));
                } else if (e.key === 'Backspace') {
                    handleBackspace();
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isLocked, handleNumber, handleBackspace]);

    const [confirmPin, setConfirmPin] = useState<string | null>(null);

    const handlePinSubmit = async () => {
        if (!isSetup) {
            if (!confirmPin) {
                // First entry - ask for confirmation
                setConfirmPin(pin);
                setPinInput('');
                toast.info("Confirm your PIN");
            } else {
                // Second entry - verify match
                if (pin === confirmPin) {
                    await setPin(pin);
                    setPinInput('');
                    setConfirmPin(null);

                    if (biometricsAvailable) {
                        setConfirmAction({
                            title: "Security Setup",
                            description: "PIN Set successfully. Would you like to enable Biometrics (FaceID/Fingerprint) for quicker access?",
                            onConfirm: () => handleBiometricRegister()
                        });
                    } else {
                        unlock();
                    }
                } else {
                    setError(true);
                    setPinInput('');
                    setConfirmPin(null);
                    toast.error("PINs do not match. Try again.");
                }
            }
        } else {
            const isValid = await verifyPin(pin);
            if (isValid) {
                setPinInput('');
                unlock();
            } else {
                setError(true);
                setPinInput('');
                toast.error("Incorrect PIN");
            }
        }
    };

    const handleForgotPin = () => {
        setConfirmAction({
            title: "Reset Security?",
            description: "For security, resetting your PIN requires you to sign in again. You will be logged out.",
            variant: "destructive",
            onConfirm: () => {
                const pinKey = user?.email ? `lifeline_pin_${user.email}` : 'lifeline_pin_hash';
                const bioKey = user?.email ? `lifeline_bio_${user.email}` : 'lifeline_bio_cred_id';
                localStorage.removeItem(pinKey);
                localStorage.removeItem(bioKey);
                logout();
            }
        });
    };

    useEffect(() => {
        if (isLocked && isSetup && biometricsRegistered) {
            const t = setTimeout(() => handleBiometricUnlock(), 500);
            return () => clearTimeout(t);
        }
    }, [isLocked, isSetup, biometricsRegistered, handleBiometricUnlock]);

    // Show nothing while checking layout setup status to prevent flash
    if (isSetupLoading) return null;

    if (!isLocked) return null;

    return (
        <div className="fixed inset-0 z-200 bg-zinc-950/80 flex flex-col items-center justify-center text-white animate-in fade-in duration-500 backdrop-blur-md">
            <div className="w-full max-w-sm px-6 flex flex-col items-center relative">

                <div className={`mb-8 p-5 rounded-3xl border shadow-[0_0_40px_-10px] transition-all duration-500 ${error
                    ? 'bg-rose-950/50 border-rose-500/50 text-rose-500 shadow-rose-500/20'
                    : 'bg-zinc-900/80 border-zinc-800 text-primary shadow-primary/20'
                    }`}>
                    {error ? <Lock size={40} className="animate-shake" /> : <ShieldCheck size={40} />}
                </div>

                <h2 className="text-3xl font-bold mb-2 tracking-tight">
                    {isSetup ? 'Welcome Back' : 'Secure Vault'}
                </h2>
                <p className="text-zinc-400 text-sm mb-10 font-medium">
                    {isSetup
                        ? 'Enter PIN or Scan Biometrics'
                        : confirmPin
                            ? 'Confirm your 4-digit PIN'
                            : 'Create 4-digit PIN'
                    }
                </p>

                <div className="flex gap-6 mb-12">
                    {[0, 1, 2, 3].map(i => (
                        <div
                            key={i}
                            className={`w-4 h-4 rounded-full transition-all duration-300 ${pin.length > i
                                ? 'bg-primary scale-125 shadow-[0_0_15px_rgba(59,130,246,0.6)]'
                                : 'bg-zinc-800 border-2 border-zinc-700'
                                } ${error ? 'bg-rose-500 shadow-rose-500/50' : ''}`}
                        />
                    ))}
                </div>

                <div className="grid grid-cols-3 gap-x-8 gap-y-6 w-full max-w-[300px]">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
                        <Button
                            key={num}
                            variant="ghost"
                            onClick={() => handleNumber(num)}
                            className="w-20 h-20 rounded-full text-3xl font-light text-zinc-200 hover:bg-white/5 active:bg-white/10 transition-all focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                        >
                            {num}
                        </Button>
                    ))}

                    <div className="flex items-center justify-center">
                        {isSetup && biometricsAvailable && (
                            <Button
                                variant="ghost"
                                onClick={biometricsRegistered ? handleBiometricUnlock : handleBiometricRegister}
                                className={`w-20 h-20 rounded-full flex items-center justify-center transition-all focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none ${biometricsRegistered ? 'text-primary/80 hover:text-primary hover:bg-primary/10' : 'text-zinc-500'
                                    }`}
                            >
                                {loading ? (
                                    <RefreshCw size={36} className="animate-spin" />
                                ) : (
                                    <Fingerprint size={36} />
                                )}
                            </Button>
                        )}
                    </div>

                    <Button
                        variant="ghost"
                        onClick={() => handleNumber(0)}
                        className="w-20 h-20 rounded-full text-3xl font-light text-zinc-200 hover:bg-white/5 active:bg-white/10 transition-all focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                    >
                        0
                    </Button>

                    <Button
                        variant="ghost"
                        onClick={handleBackspace}
                        className="w-20 h-20 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/5 active:bg-white/10 transition-all focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                    >
                        <Delete size={28} />
                    </Button>
                </div>

                <div className="h-16 mt-8 w-full flex justify-center">
                    {pin.length === 4 && (
                        <Button
                            onClick={handlePinSubmit}
                            className="w-full max-w-[200px] py-6 text-lg font-bold shadow-lg shadow-primary/30 animate-in zoom-in duration-200"
                        >
                            {isSetup ? 'Unlock' : 'Set PIN'}
                        </Button>
                    )}
                </div>

                {isSetup && (
                    <Button
                        variant="ghost"
                        onClick={handleForgotPin}
                        className="absolute bottom-[-60px] flex items-center gap-2 px-4 py-2 text-xs text-zinc-500 hover:text-zinc-300 transition-colors h-auto"
                    >
                        <RefreshCw size={12} />
                        Forgot PIN?
                    </Button>
                )}
            </div>

            <ConfirmDialog
                open={!!confirmAction}
                onOpenChange={(open) => !open && setConfirmAction(null)}
                title={confirmAction?.title || ''}
                description={confirmAction?.description || ''}
                onConfirm={() => {
                    if (confirmAction) {
                        confirmAction.onConfirm();
                        setConfirmAction(null);
                    }
                }}
                variant={confirmAction?.variant}
            />
        </div>
    );
}

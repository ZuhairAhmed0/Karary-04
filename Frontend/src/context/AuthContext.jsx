import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';
import { clearLegacyAuthStorage, isAbortError, registerAuthCallbacks } from '../services/http';
import { clearDemoSession, getDemoSessionUser, MOCK_CONFIG } from '../services/mockData';

const AuthContext = createContext(undefined);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const clearLocalAuth = useCallback(() => {
    clearLegacyAuthStorage();
    clearDemoSession();
    setUser(null);
    setIsAuthenticated(false);
  }, []);

  useEffect(() => {
    registerAuthCallbacks({
      onSessionExpired: clearLocalAuth,
      onTokenRefreshed: (nextUser) => {
        if (nextUser) {
          setUser(nextUser);
          setIsAuthenticated(true);
        }
      },
    });

    const controller = new AbortController();

    const hydrate = async () => {
      const demoUser = getDemoSessionUser();
      if (demoUser) {
        setUser(demoUser);
        setIsAuthenticated(true);
        setHydrated(true);
        return;
      }
      if (MOCK_CONFIG.enabled) {
        setHydrated(true);
        return;
      }

      try {
        // Hydrate session from HttpOnly cookies; 401 triggers /api/auth/refresh via HttpOnly refresh cookie.
        const profile = await api.getSessionUser({ signal: controller.signal });
        if (!controller.signal.aborted && profile?.id) {
          const normalizedRole = profile.facultyId
            ? 'professor'
            : profile.role === 'admin'
              ? 'admin'
              : profile.role === 'professor'
                ? 'professor'
                : 'student';
          setUser({
            id: profile.id,
            role: normalizedRole,
            fullName: profile.fullNameAr || profile.fullName || '',
            fullNameEn: profile.fullName || '',
            email: profile.email || '',
            department: profile.department || '',
          });
          setIsAuthenticated(true);
        } else if (!controller.signal.aborted) {
          clearLocalAuth();
        }
      } catch (err) {
        if (!isAbortError(err) && !controller.signal.aborted) {
          clearLocalAuth();
        }
      } finally {
        if (!controller.signal.aborted) {
          setHydrated(true);
        }
      }
    };

    void hydrate();
    return () => controller.abort();
  }, [clearLocalAuth]);

  const loginSession = useCallback((nextUser) => {
    setUser(nextUser);
    setIsAuthenticated(true);
  }, []);

  const logout = useCallback(async () => {
    await api.logout();
    clearLocalAuth();
  }, [clearLocalAuth]);

  const role =
    user?.role === 'professor'
      ? 'professor'
      : user?.role === 'admin'
        ? 'admin'
        : 'student';

  const value = useMemo(
    () => ({
      user,
      role,
      isAuthenticated,
      hydrated,
      loginSession,
      logout,
    }),
    [user, role, isAuthenticated, hydrated, loginSession, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

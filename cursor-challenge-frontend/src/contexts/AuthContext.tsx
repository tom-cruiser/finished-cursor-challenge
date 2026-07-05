import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  getDemoCredentials,
  isUsingMockAuth,
  login,
  loginWithOtp,
  logout,
  register,
  registerWithOtp,
  restoreSession,
  sendPhoneOtp,
} from "@/services/auth.service";
import type { AuthUser, LoginInput, PhoneLoginInput, RegisterInput, UserRole } from "@/types/auth";

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  useMockAuth: boolean;
  login: (input: LoginInput, role: UserRole) => Promise<AuthUser>;
  loginWithPhone: (input: PhoneLoginInput, role: UserRole) => Promise<AuthUser>;
  register: (input: RegisterInput, role: UserRole) => Promise<AuthUser>;
  registerWithPhone: (input: RegisterInput, role: UserRole, otp: string) => Promise<AuthUser>;
  sendOtp: (phone: string) => Promise<void>;
  logout: () => void;
  getDemoCredentials: typeof getDemoCredentials;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => restoreSession());
  const useMockAuth = isUsingMockAuth();

  useEffect(() => {
    setUser(restoreSession());
  }, [useMockAuth]);

  const handleLogin = useCallback(async (input: LoginInput, role: UserRole) => {
    const authUser = login(input, role);
    setUser(authUser);
    return authUser;
  }, []);

  const handleLoginWithPhone = useCallback(async (input: PhoneLoginInput, role: UserRole) => {
    const authUser = await loginWithOtp(input.phone, input.otp, role);
    setUser(authUser);
    return authUser;
  }, []);

  const handleRegister = useCallback(async (input: RegisterInput, role: UserRole) => {
    const authUser = register(input, role);
    setUser(authUser);
    return authUser;
  }, []);

  const handleRegisterWithPhone = useCallback(
    async (input: RegisterInput, role: UserRole, otp: string) => {
      const authUser = await registerWithOtp(input, role, otp);
      setUser(authUser);
      return authUser;
    },
    [],
  );

  const handleLogout = useCallback(() => {
    logout();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      useMockAuth,
      login: handleLogin,
      loginWithPhone: handleLoginWithPhone,
      register: handleRegister,
      registerWithPhone: handleRegisterWithPhone,
      sendOtp: sendPhoneOtp,
      logout: handleLogout,
      getDemoCredentials,
    }),
    [
      user,
      useMockAuth,
      handleLogin,
      handleLoginWithPhone,
      handleRegister,
      handleRegisterWithPhone,
      handleLogout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

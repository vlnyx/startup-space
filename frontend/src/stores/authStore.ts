import { create } from "zustand";
import type { UserDto } from "@/types/models";

interface AuthState {
  accessToken: string | null;
  user: UserDto | null;
  isInitialized: boolean;
  setAuth: (accessToken: string, user: UserDto) => void;
  setAccessToken: (accessToken: string | null) => void;
  setUser: (user: UserDto | null) => void;
  setInitialized: (initialized: boolean) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  user: null,
  isInitialized: false,
  setAuth: (accessToken, user) => set({ accessToken, user, isInitialized: true }),
  setAccessToken: (accessToken) => set({ accessToken }),
  setUser: (user) => set({ user }),
  setInitialized: (isInitialized) => set({ isInitialized }),
  logout: () => set({ accessToken: null, user: null, isInitialized: true }),
}));
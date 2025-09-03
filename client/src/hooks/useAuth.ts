import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";

interface User {
  id: string;
  email: string;
  full_name?: string;
  avatar_url?: string;
}

export function useAuth() {
  const { data: user, isLoading, error } = useQuery<User | null>({
    queryKey: ["auth"],
    queryFn: async () => {
      try {
        return await apiGet<User>("/auth/user");
      } catch (error) {
        console.warn("Auth check failed:", error);
        return null;
      }
    },
    retry: false,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  return {
    user,
    isAuthenticated: !!user && !error,
    isLoading,
  };
}
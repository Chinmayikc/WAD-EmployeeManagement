import { apiClient } from "./client";
import type { User } from "../types";

export async function signIn(email: string, password: string): Promise<{ user: User; token: string }> {
  return (await apiClient.post<{ user: User; token: string }>("/auth/login", { email, password })).data;
}

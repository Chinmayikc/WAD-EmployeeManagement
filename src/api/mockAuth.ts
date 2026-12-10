import type { User } from "../types";
import { DEMO_CREDENTIALS } from "../utils/constants";

const MOCK_DELAY_MS = 300;

export async function signIn(email: string, password: string): Promise<{ user: User; token: string }> {
  await new Promise((resolve) => window.setTimeout(resolve, MOCK_DELAY_MS));

  if (email.toLowerCase() !== DEMO_CREDENTIALS.email || password !== DEMO_CREDENTIALS.password) {
    throw new Error("The email or password is incorrect.");
  }

  return {
    user: {
      id: "user-admin",
      name: "Alex Morgan",
      email: DEMO_CREDENTIALS.email,
      role: "Admin",
    },
    token: "mock-session-token",
  };
}

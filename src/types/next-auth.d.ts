import { DefaultSession } from "@auth/core/types";

declare module "@auth/core/types" {
  interface User {
    role: string;
    mustChangePassword: boolean;
    tokenVersion: number;
  }
  interface Session {
    user: {
      id: string;
      role: string;
      mustChangePassword: boolean;
      tokenVersion: number;
    } & DefaultSession["user"];
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    id: string;
    role: string;
    mustChangePassword: boolean;
    tokenVersion?: number; // absent on sessions issued before this field existed — treated as 0
  }
}

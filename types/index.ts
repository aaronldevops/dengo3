import type { Role, VolunteerStatus, FlightDirection, PickupStatus } from "@prisma/client";

export type { Role, VolunteerStatus, FlightDirection, PickupStatus };

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface ApiResponse<T = unknown> {
  data?: T;
  error?: string;
}

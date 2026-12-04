export const UserRole = { ADMIN: 'ADMIN', CLIENTE: 'CLIENTE' } as const;
export type UserRole = (typeof UserRole)[keyof typeof UserRole];

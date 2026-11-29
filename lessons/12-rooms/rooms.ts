export const ROOMS = ['red', 'blue'] as const;
export type RoomName = (typeof ROOMS)[number];

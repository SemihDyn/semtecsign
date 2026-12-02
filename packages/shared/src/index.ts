// Plain string-literal unions (not TS `enum`) so these structurally match
// the equivalent union types Prisma generates on the API side, with no
// dependency on @prisma/client from this shared, frontend-safe package.

export const Role = { OWNER: "OWNER", ADMIN: "ADMIN", EDITOR: "EDITOR", VIEWER: "VIEWER" } as const;
export type Role = (typeof Role)[keyof typeof Role];

export const ScreenStatus = { ONLINE: "ONLINE", OFFLINE: "OFFLINE", PAIRING: "PAIRING" } as const;
export type ScreenStatus = (typeof ScreenStatus)[keyof typeof ScreenStatus];

export const MediaType = { IMAGE: "IMAGE", VIDEO: "VIDEO", HTML: "HTML", URL: "URL" } as const;
export type MediaType = (typeof MediaType)[keyof typeof MediaType];

export const ScheduleTargetType = { SCREEN: "SCREEN", SCREEN_GROUP: "SCREEN_GROUP", VIDEO_WALL: "VIDEO_WALL" } as const;
export type ScheduleTargetType = (typeof ScheduleTargetType)[keyof typeof ScheduleTargetType];

/** Bitmask: Monday = 1, Tuesday = 2, ... Sunday = 64 */
export const DAY_BITS = {
  MON: 1,
  TUE: 2,
  WED: 4,
  THU: 8,
  FRI: 16,
  SAT: 32,
  SUN: 64,
} as const;

export const ALL_DAYS = Object.values(DAY_BITS).reduce((a, b) => a | b, 0);

export interface VideoWallCellInfo {
  wallId: string;
  wallName: string;
  rows: number;
  cols: number;
  row: number;
  col: number;
  canvasWidth: number;
  canvasHeight: number;
}

export interface PlaylistItemDto {
  id: string;
  order: number;
  durationSeconds: number;
  transition: "none" | "fade" | "slide";
  media: {
    id: string;
    type: MediaType;
    url: string;
    name: string;
  };
}

export interface NowPlayingResponse {
  screen: {
    id: string;
    name: string;
  };
  videoWallCell: VideoWallCellInfo | null;
  playlist: {
    id: string;
    name: string;
    items: PlaylistItemDto[];
  } | null;
  fallbackMessage?: string;
  serverTime: string;
  pollIntervalSeconds: number;
}

export interface PairingClaimRequest {
  pairingCode: string;
}

export interface PairingClaimResponse {
  screenId: string;
  deviceToken: string;
}

export function dayBitForJsDay(jsDay: number): number {
  // JS getDay(): 0=Sunday..6=Saturday
  const map = [DAY_BITS.SUN, DAY_BITS.MON, DAY_BITS.TUE, DAY_BITS.WED, DAY_BITS.THU, DAY_BITS.FRI, DAY_BITS.SAT];
  return map[jsDay];
}

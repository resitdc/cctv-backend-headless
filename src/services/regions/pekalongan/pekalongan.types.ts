export interface PekalonganChannelConfig {
  name?: string | null;
  latitude?: string | number | null;
  longitude?: string | number | null;
  on_demand?: number | boolean | string | null;
  public?: number | boolean | string | null;
}

export interface PekalonganStreamConfig {
  category?: string | null;
  name?: string | null;
  latitude?: string | number | null;
  longitude?: string | number | null;
  channels?: Record<string, PekalonganChannelConfig>;
}

export interface PekalonganConfigResponse {
  streams?: Record<string, PekalonganStreamConfig>;
}

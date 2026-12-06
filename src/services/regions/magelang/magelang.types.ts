export interface MagelangMonitorItem {
  id?: number | string | null;
  name?: string | null;
  link?: string | null;
  hls_link?: string | null;
  private?: boolean | number | null;
  central?: boolean | number | null;
}

export interface MagelangLocationItem {
  id?: number | string | null;
  name?: string | null;
  address?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  bearing_degrees?: number | string | null;
  field_of_view_degrees?: number | string | null;
  monitor_id?: number | string | null;
  monitor?: MagelangMonitorItem | null;
}

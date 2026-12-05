export type Product = {
  id: string;
  row_no: number | null;
  category: string;
  code: string;
  color: string | null;
  thickness: number | null;
  release_force: string | null;
  release_tolerance: string | null;
  residual_adhesion: string | null;
  tack_force: string | null;
  tack_tolerance: string | null;
  characteristics: string | null;
  details: string | null;
};

export type ImportHistory = {
  id: string;
  filename: string;
  storage_path: string;
  total_rows: number;
  created_at: string;
  status: string;
  message: string | null;
};

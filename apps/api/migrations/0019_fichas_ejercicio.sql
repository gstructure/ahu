-- v6 · Fichas y dibujos de los ejercicios: solo se muestran los que el responsable aprobó en /admin.
CREATE TABLE IF NOT EXISTS exercise_sheet_approvals (
  exercise_id text PRIMARY KEY,
  approved_at timestamptz NOT NULL DEFAULT now()
);

export const normalizeCols = (cols) => {
  const value = Number(cols);

  if (!Number.isFinite(value)) {
    return 80;
  }

  return Math.max(20, Math.min(Math.floor(value), 500));
};

export const normalizeRows = (rows) => {
  const value = Number(rows);

  if (!Number.isFinite(value)) {
    return 30;
  }

  return Math.max(5, Math.min(Math.floor(value), 200));
};
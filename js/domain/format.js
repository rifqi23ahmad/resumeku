const MONTHS_ID = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const ONGOING_LABEL = "Sekarang";

function monthLabel(value) {
  if (!value) return "";
  const parts = String(value).split("-");
  if (parts.length !== 2) return String(value);

  const year = parts[0];
  const month = Number.parseInt(parts[1], 10);
  if (!Number.isInteger(month) || month < 1 || month > 12) return String(value);

  return MONTHS_ID[month - 1] + " " + year;
}

export function rangeLabel(start, end) {
  const from = monthLabel(start);
  const to = end ? monthLabel(end) : ONGOING_LABEL;
  return from ? from + " – " + to : to;
}

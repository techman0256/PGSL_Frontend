// "COW", "cow milk", "Cow Milk" -> "Cow". The backend stores milk types in upper case.
export const normalizeMilkType = (type) => {
  const base = String(type || "").trim().replace(/\s*milk$/i, "");
  return base ? base.charAt(0).toUpperCase() + base.slice(1).toLowerCase() : "";
};

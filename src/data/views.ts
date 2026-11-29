
const STORAGE_KEY = "house_views";

type Views = Record<number, number>;

// Read all views safely
function getViews(): Views {
  try {
    const data = localStorage.getItem(STORAGE_KEY);

    if (!data) return {};

    const parsed = JSON.parse(data);

    if (
      !parsed ||
      typeof parsed !== "object" ||
      Array.isArray(parsed)
    ) {
      return {};
    }

    return parsed as Views;
  } catch {
    return {};
  }
}

// Increase a house view
export function incrementView(id: number): void {
  if (!Number.isFinite(id) || id <= 0) return;

  const views = getViews();

  views[id] = (views[id] || 0) + 1;

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(views));
  } catch {
    // Storage may be unavailable or full
  }
}

// Get one house view
export function getView(id: number): number {
  return getViews()[id] || 0;
}

// Get all house views
export function getAllViews(): Views {
  return getViews();
}

// Reset all views
export function resetViews(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

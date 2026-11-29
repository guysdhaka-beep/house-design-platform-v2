
import type { House } from "../types/house";

const API =
  "https://house-design-platform-server.vercel.app/api/houses";

const CACHE_TIME = 5 * 60 * 1000;

type CacheEntry = {
  house: House;
  expiresAt: number;
};

type ApiResponse = {
  house?: House;
};

// Store successfully loaded houses.
const cache = new Map<number, CacheEntry>();

// Reuse ongoing requests for the same house.
const pending = new Map<number, Promise<House>>();

export async function getHouse(id: number): Promise<House> {
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error("Invalid house ID");
  }

  // 1. Return valid memory cache.
  const cached = cache.get(id);

  if (cached && cached.expiresAt > Date.now()) {
    return cached.house;
  }

  // Remove expired cache.
  if (cached) {
    cache.delete(id);
  }

  // 2. Reuse an existing API request.
  const existingRequest = pending.get(id);

  if (existingRequest) {
    return existingRequest;
  }

  // 3. Create a new request.
  let request!: Promise<House>;

  request = (async (): Promise<House> => {
    const response = await fetch(`${API}/${id}`);

    if (!response.ok) {
      throw new Error(
        `House API Error: ${response.status}`
      );
    }

    const data = (await response.json()) as ApiResponse;

    if (!data.house) {
      throw new Error("House data not found");
    }

    const house = data.house;

    // Save only if this request is still the active request.
    if (pending.get(id) === request) {
      cache.set(id, {
        house,
        expiresAt: Date.now() + CACHE_TIME,
      });
    }

    return house;
  })();

  pending.set(id, request);

  try {
    return await request;
  } finally {
    // Do not remove a newer request.
    if (pending.get(id) === request) {
      pending.delete(id);
    }
  }
}

// Save updated house data directly into memory cache.
export function saveHouse(house: House) {
  if (
    !house ||
    !Number.isInteger(house.id) ||
    house.id <= 0
  ) {
    return;
  }

  // Prevent an older pending request from overwriting this data.
  pending.delete(house.id);

  cache.set(house.id, {
    house,
    expiresAt: Date.now() + CACHE_TIME,
  });
}

// Remove one house from cache.
export function removeHouse(id: number) {
  if (!Number.isInteger(id) || id <= 0) return;

  cache.delete(id);

  // Invalidate any pending request for this house.
  pending.delete(id);
}

// Clear all cached houses and invalidate pending requests.
export function clearHouseCache() {
  cache.clear();
  pending.clear();
}

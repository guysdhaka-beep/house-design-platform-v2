
import { useEffect, useState } from "react";

import HouseCard from "./HouseCard";
import translations from "../data/translations";

import type { House } from "../types/house";

import "../styles/relatedHouses.css";

type Props = {
  houseId: number;
  language: "bn" | "en" | "hi" | "ar" | "es";
};

type RelatedResponse = {
  houses?: House[];
};

const API =
  "https://house-design-platform-server.vercel.app/api/houses/related";

const CACHE_TIME = 5 * 60 * 1000;

type CacheEntry = {
  houses: House[];
  expiresAt: number;
};

const relatedCache = new Map<number, CacheEntry>();
const pendingRequests = new Map<number, Promise<House[]>>();

async function getRelatedHouses(
  houseId: number
): Promise<House[]> {
  // Return fresh cached data.
  const cached = relatedCache.get(houseId);

  if (cached && cached.expiresAt > Date.now()) {
    return cached.houses;
  }

  // Reuse an existing request.
  const existingRequest = pendingRequests.get(houseId);

  if (existingRequest) {
    return existingRequest;
  }

  const request = (async (): Promise<House[]> => {
    const response = await fetch(`${API}/${houseId}`, {
      cache: "force-cache",
    });

    if (!response.ok) {
      throw new Error(
        `Related houses API error: ${response.status}`
      );
    }

    const data = (await response.json()) as RelatedResponse;

    if (!Array.isArray(data.houses)) {
      throw new Error("Invalid related houses response");
    }

    const houses = data.houses;

    relatedCache.set(houseId, {
      houses,
      expiresAt: Date.now() + CACHE_TIME,
    });

    return houses;
  })();

  pendingRequests.set(houseId, request);

  try {
    return await request;
  } finally {
    if (pendingRequests.get(houseId) === request) {
      pendingRequests.delete(houseId);
    }
  }
}

function RelatedHouses({ houseId, language }: Props) {
  // Show cached data immediately, even if expired.
  const [houses, setHouses] = useState<House[]>(
    () => relatedCache.get(houseId)?.houses ?? []
  );

  const [loading, setLoading] = useState(
    () => !relatedCache.has(houseId)
  );

  const t = translations[language];

  useEffect(() => {
    let active = true;

    async function loadRelatedHouses() {
      // Immediately show previously cached data.
      const cached = relatedCache.get(houseId);

      if (cached) {
        setHouses(cached.houses);
        setLoading(false);
      } else {
        setHouses([]);
        setLoading(true);
      }

      try {
        const data = await getRelatedHouses(houseId);

        if (active) {
          setHouses(data);
        }
      } catch (error) {
        if (active) {
          // Keep previous cached data if available.
          if (!relatedCache.has(houseId)) {
            setHouses([]);
          }

          console.error(
            "Related houses loading failed:",
            error
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadRelatedHouses();

    return () => {
      active = false;
    };
  }, [houseId]);

  if (loading || houses.length === 0) {
    return null;
  }

  return (
    <section
      className="related-houses"
      style={{
        position: "relative",
        width: "100%",
        marginTop: "40px",
        paddingTop: "20px",
      }}
    >
      <h2
        className="related-title"
        style={{
          position: "relative",
          display: "block",
          width: "100%",
          boxSizing: "border-box",
          textAlign: "center",
          margin: "0 0 28px",
          padding: "12px 16px",
          lineHeight: 1.5,
          zIndex: 1,
        }}
      >
        {t.relatedHouses || "Related House Designs"}
      </h2>

      <div
        className="related-grid"
        style={{
          position: "relative",
          marginTop: "0",
        }}
      >
        {houses.map((house) => (
          <HouseCard
            key={house.id}
            house={house}
            language={language}
          />
        ))}
      </div>
    </section>
  );
}

export default RelatedHouses;

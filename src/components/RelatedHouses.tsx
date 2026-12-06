
import { useEffect, useState } from "react";

import HouseCard from "./HouseCard";
import translations from "../data/translations";

import type { House } from "../types/house";

import "../styles/relatedHouses.css";

type PageVariant = "3d" | "2d" | "video" | "estimate";

type Props = {
  houseId: number;
  language: "bn" | "en" | "hi" | "ar" | "es";
  variant?: PageVariant;
};

type RelatedResponse = {
  houses?: House[];
  variant?: string;
};

const API =
  "https://house-design-platform-server.vercel.app/api/houses/related";

const CACHE_TIME = 5 * 60 * 1000;

type CacheEntry = {
  houses: House[];
  expiresAt: number;
};

const relatedCache = new Map<string, CacheEntry>();

const pendingRequests = new Map<
  string,
  Promise<House[]>
>();

async function getRelatedHouses(
  houseId: number,
  variant: PageVariant
): Promise<House[]> {
  // Each house and page variant gets its own cache.
  const cacheKey = `${houseId}-${variant}`;

  const cached = relatedCache.get(cacheKey);

  if (cached && cached.expiresAt > Date.now()) {
    return cached.houses;
  }

  // Reuse only the request for the same house and variant.
  const existingRequest = pendingRequests.get(cacheKey);

  if (existingRequest) {
    return existingRequest;
  }

  const request = (async (): Promise<House[]> => {
    const response = await fetch(
      `${API}/${houseId}?variant=${variant}`,
      {
        cache: "force-cache",
      }
    );

    if (!response.ok) {
      throw new Error(
        `Related houses API error: ${response.status}`
      );
    }

    const data =
      (await response.json()) as RelatedResponse;

    if (!Array.isArray(data.houses)) {
      throw new Error("Invalid related houses response");
    }

    const houses = data.houses;

    relatedCache.set(cacheKey, {
      houses,
      expiresAt: Date.now() + CACHE_TIME,
    });

    return houses;
  })();

  pendingRequests.set(cacheKey, request);

  try {
    return await request;
  } finally {
    if (pendingRequests.get(cacheKey) === request) {
      pendingRequests.delete(cacheKey);
    }
  }
}

function RelatedHouses({
  houseId,
  language,
  variant = "3d",
}: Props) {
  const cacheKey = `${houseId}-${variant}`;

  const [houses, setHouses] = useState<House[]>(
    () => relatedCache.get(cacheKey)?.houses ?? []
  );

  const [loading, setLoading] = useState(
    () => !relatedCache.has(cacheKey)
  );

  const t = translations[language];

  useEffect(() => {
    let active = true;

    async function loadRelatedHouses() {
      const currentCacheKey = `${houseId}-${variant}`;

      const cached = relatedCache.get(currentCacheKey);

      if (cached) {
        setHouses(cached.houses);
        setLoading(false);
      } else {
        setHouses([]);
        setLoading(true);
      }

      try {
        const data = await getRelatedHouses(
          houseId,
          variant
        );

        if (active) {
          setHouses(data);
        }
      } catch (error) {
        if (active) {
          if (!relatedCache.has(currentCacheKey)) {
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
  }, [houseId, variant]);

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

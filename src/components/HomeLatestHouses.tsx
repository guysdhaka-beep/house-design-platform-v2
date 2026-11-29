
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import HouseCard from "./HouseCard";
import type { House } from "../types/house";

import "../styles/homeLatestHouses.css";

type Props = {
  language: "bn" | "en" | "hi" | "ar" | "es";
};

const API =
  "https://house-design-platform-server.vercel.app/api/houses?home=true";

const CACHE_TIME = 60 * 1000;

let cachedHouses: House[] | null = null;
let cacheTime = 0;
let pendingRequest: Promise<House[]> | null = null;

async function getHomeHouses(): Promise<House[]> {
  // Return fresh cached data without an API call.
  if (
    cachedHouses !== null &&
    Date.now() - cacheTime < CACHE_TIME
  ) {
    return cachedHouses;
  }

  // Reuse an existing request instead of sending another one.
  if (pendingRequest) {
    return pendingRequest;
  }

  const request = (async (): Promise<House[]> => {
    const response = await fetch(API);

    if (!response.ok) {
      throw new Error(`API Error: ${response.status}`);
    }

    const data = await response.json();

    if (!Array.isArray(data.houses)) {
      throw new Error("Invalid home houses response");
    }

    const houses: House[] = data.houses;

    // Update cache only after a successful response.
    cachedHouses = houses;
    cacheTime = Date.now();

    return houses;
  })();

  pendingRequest = request;

  try {
    return await request;
  } finally {
    // Clear only this request.
    if (pendingRequest === request) {
      pendingRequest = null;
    }
  }
}

function HomeLatestHouses({ language }: Props) {
  const navigate = useNavigate();

  // Show cached data immediately, even if it has expired.
  const [houses, setHouses] = useState<House[]>(
    () => cachedHouses ?? []
  );

  const [loading, setLoading] = useState(
    () => cachedHouses === null
  );

  useEffect(() => {
    let active = true;

    getHomeHouses()
      .then((data) => {
        if (active) {
          setHouses(data);
        }
      })
      .catch((error) => {
        if (active) {
          console.error(
            "Home houses loading failed:",
            error
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  function openType(house: House) {
    const typeMap: Record<string, string> = {
      "1-story": "1-story",
      "2-story": "2-story",
      "3-story": "3-story",
      "4-story": "4-story",
      Luxury: "luxury",
      "Tin Shade": "tinshade",
    };

    navigate(
      `/houses/${typeMap[house.houseType] || house.houseType}`
    );
  }

  // Keep the existing behavior when there is no data.
  if (loading || houses.length === 0) {
    return null;
  }

  return (
    <div className="home-latest-houses">
      <div className="home-latest-grid">
        {houses.map((house) => (
          <div
            key={house.id}
            className="home-latest-item"
            onClick={() => openType(house)}
          >
            <HouseCard
              house={house}
              language={language}
              disableOpen
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export default HomeLatestHouses;


import { memo, useCallback } from "react";
import { useNavigate } from "react-router-dom";

import "./HouseCard.css";

import translations from "../data/translations";
import type { House } from "../types/house";
import { getHouse } from "../data/houseCache";

type HouseCardProps = {
  house: House;
  language: keyof typeof translations;
  disableOpen?: boolean;
};

function HouseCard({
  house,
  language,
  disableOpen = false,
}: HouseCardProps) {
  const navigate = useNavigate();
  const t = translations[language];

  const image3d = house.images?.[0]?.image || "";

  // Start background prefetch without delaying navigation.
  const prefetchHouse = useCallback(() => {
    void getHouse(house.id).catch(() => {});
  }, [house.id]);

  const openHouse = useCallback(() => {
    prefetchHouse();

    const story =
      house.folder === "tinshade"
        ? "tin-shade"
        : house.folder;

    const slug = (house.title || "house")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    navigate(`/house/${story}/${slug}/${house.id}`);
  }, [
    house.id,
    house.folder,
    house.title,
    navigate,
    prefetchHouse,
  ]);

  const openFloorPlan = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();

      prefetchHouse();

      navigate(
        `/floorplan/${house.folder}/${house.complete}/${house.id}`
      );
    },
    [
      house.id,
      house.folder,
      house.complete,
      navigate,
      prefetchHouse,
    ]
  );

  const openEstimate = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();

      prefetchHouse();

      navigate(
        `/estimate/${house.folder}/${house.complete}/${house.id}`
      );
    },
    [
      house.id,
      house.folder,
      house.complete,
      navigate,
      prefetchHouse,
    ]
  );

  return (
    <div
      className="house-card"
      onClick={disableOpen ? undefined : openHouse}
    >
      <div className="house-image-wrapper">
        {image3d && (
          <img
            className="house-image"
            src={image3d}
            alt={`${house.title || "House"} 3D Design`}
            loading="lazy"
            decoding="async"
            draggable={false}
          />
        )}

        <div className="house-area-badge">
          {house.length} × {house.width} {t.feet}
        </div>
      </div>

      <div className="house-body">
        <div className="house-info">
          🏗️ {house.foundation} {t.story} {t.foundation}
        </div>

        <div className="house-info">
          🏠 {house.complete} {t.story} {t.complete}
        </div>

        <button
          className="house-btn house-btn-floor"
          onClick={openFloorPlan}
        >
          📐 {t.view2d}
        </button>

        <button
          className="house-btn house-btn-estimate"
          onClick={openEstimate}
        >
          💰 {t.estimate}
        </button>
      </div>
    </div>
  );
}

export default memo(HouseCard);

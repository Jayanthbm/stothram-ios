import { useContext, useEffect, useMemo, useRef } from "react";
import { MdOutlineLightMode, MdOutlineDarkMode } from "react-icons/md";
import { FiSettings } from "react-icons/fi";
import { MdMenuBook } from "react-icons/md";
import { LuListMusic, LuScrollText } from "react-icons/lu";
import { FaStackExchange, FaPrayingHands } from "react-icons/fa";
import { PiBooks } from "react-icons/pi";
import { useNavigate } from "react-router-dom";

import { CACHED_DATA_KEYS, DATA_URLS, SCREEN_NAMES } from "../constants.jsx";
import { ThemeContext } from "../context/themeContext.jsx";
import { storeItem, storeJSON } from "../utils/dataUtils.jsx";
import useContent from "../utils/useContent.js";
import useGridLayout, { GRID_GAP } from "../utils/useGridLayout.js";
import Card from "../components/Card.jsx";
import AppBar from "../components/AppBar.jsx";
import ContentStatus from "../components/ContentStatus.jsx";

const HomeScreen = () => {
  const navigate = useNavigate();
  const content = useContent(
    CACHED_DATA_KEYS.HOME,
    DATA_URLS.HOME,
    SCREEN_NAMES.HOME,
    SCREEN_NAMES.LIST,
  );
  const types = content.data?.data ?? [];
  const {
    darkmode,
    darkSwitch: showDarkSwitch,
    toggleDarkMode,
  } = useContext(ThemeContext);
  const windowSize = useRef([window.innerWidth, window.innerHeight]);
  const { columns, cardWidth, wide, gridWidth } = useGridLayout(3);

  useEffect(() => {
    if (content.data) {
      storeItem(CACHED_DATA_KEYS.UPI_ID, content.data.UPI_ID);
      storeJSON(CACHED_DATA_KEYS.UPI_DATA, content.data.upi_data);
    }
  }, [content.data]);

  const handlePress = (type) => {
    navigate("/list", { state: { type } });
  };

  const rightIcons = useMemo(() => {
    const icons = [];

    if (showDarkSwitch) {
      icons.push({
        icon: darkmode ? (
          <MdOutlineLightMode size={26} />
        ) : (
          <MdOutlineDarkMode size={26} />
        ),
        onPress: toggleDarkMode,
      });
    }

    icons.push({
      icon: <FiSettings size={26} />,
      onPress: () => navigate("/settings"),
    });

    return icons;
  }, [showDarkSwitch, darkmode, toggleDarkMode, navigate]);

  const ICON_SIZE = Math.min(cardWidth * 0.5, 60);

  const icons = {
    "book-open-page-variant-outline": <MdMenuBook size={ICON_SIZE} />,
    "book-music-outline": <LuListMusic size={ICON_SIZE} />,
    "stack-exchange": <FaStackExchange size={ICON_SIZE} />,
    "script-text-outline": <LuScrollText size={ICON_SIZE} />,
    "hands-pray": <FaPrayingHands size={ICON_SIZE} />,
    "book-multiple-outline": <PiBooks size={ICON_SIZE} />,
  };
  const TypeItem = ({ item, index, total, onClick }) => {
    const isLastOdd =
      columns === 2 && total % 2 !== 0 && index === total - 1;

    return (
      <Card
        onClick={onClick}
        style={{
          width: isLastOdd ? gridWidth - GRID_GAP * 2 : cardWidth,
          height: wide ? 164 : 130,
          gridColumn: isLastOdd ? "1 / -1" : undefined,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            height: "100%",
          }}
        >
          {icons[item.icon_new] || icons["book-open-page-variant-outline"]}
          <div
            className="card-title"
            style={wide ? { fontSize: 18 } : undefined}
          >
            {item.title}
          </div>
        </div>
      </Card>
    );
  };

  return (
    <>
      <AppBar showBack={false} title="Stothram" rightIcons={rightIcons} />
      <ContentStatus state={content} />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          height: windowSize.current[1] - 150,
        }}
      >
        <div
          className="list-wrapper"
          style={{
            width: gridWidth,
            margin: "0 auto",
            padding: `0 ${GRID_GAP}px`,
            boxSizing: "border-box",
          }}
        >
          <div
            className="card-container"
            style={{
              display: "grid",
              gridTemplateColumns: `repeat(${columns}, ${cardWidth}px)`,
              gap: GRID_GAP,
            }}
          >
            {types.map((type, index) => (
              <TypeItem
                key={type.id}
                item={type}
                index={index}
                total={types.length}
                onClick={() => handlePress(type)}
              />
            ))}
          </div>
        </div>
      </div>
    </>
  );
};

export default HomeScreen;

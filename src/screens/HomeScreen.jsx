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

  const CARD_MARGIN = 10;
  const CARD_HEIGHT = 130;

  const containerWidth = window.innerWidth - 30;
  const CARD_WIDTH = (containerWidth - CARD_MARGIN * 3) / 2;

  const ICON_SIZE = Math.min(CARD_WIDTH * 0.5, 60);

  const icons = {
    "book-open-page-variant-outline": <MdMenuBook size={ICON_SIZE} />,
    "book-music-outline": <LuListMusic size={ICON_SIZE} />,
    "stack-exchange": <FaStackExchange size={ICON_SIZE} />,
    "script-text-outline": <LuScrollText size={ICON_SIZE} />,
    "hands-pray": <FaPrayingHands size={ICON_SIZE} />,
    "book-multiple-outline": <PiBooks size={ICON_SIZE} />,
  };
  const TypeItem = ({ item, index, total, onClick }) => {
    const isLastOdd = total % 2 !== 0 && index === total - 1;

    return (
      <Card
        onClick={onClick}
        style={{
          width: isLastOdd ? containerWidth - CARD_MARGIN * 2 : CARD_WIDTH,
          height: CARD_HEIGHT,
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
          <div className="card-title">{item.title}</div>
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
        <div className="list-wrapper">
          <div className="card-container">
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

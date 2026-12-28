import { useContext, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { MdContrast, MdDescription, MdSearchOff } from "react-icons/md";
import { FiGrid, FiList } from "react-icons/fi";
import { SCREEN_NAMES } from "../constants.jsx";
import { ThemeContext } from "../context/themeContext.jsx";
import useContent from "../utils/useContent.js";
import useGridLayout, { GRID_GAP } from "../utils/useGridLayout.js";
import useScrollToTop from "../utils/useScrollToTop.js";

import AppBar from "../components/AppBar.jsx";
import ScrollToTopButton from "../components/ScrollToTopButton.jsx";
import SearchBar from "../components/SearchBar.jsx";
import Card from "../components/Card.jsx";
import NoDataCard from "../components/NoDataCard.jsx";
import IconList from "../components/IconList.jsx";
import ContentStatus from "../components/ContentStatus.jsx";
import { containsNonEnglish } from "../utils/commonUtils.jsx";

const ListScreen = () => {
  const {
    viewType,
    toggleViewType,
    darkSwitch: showDarkSwitch,
    toggleDarkMode,
  } = useContext(ThemeContext);

  const navigate = useNavigate();
  const { state: routeState } = useLocation();
  const { type } = routeState || {};
  const title = type?.title || "";
  const dataUrl = type?.dataUrl || null;

  const content = useContent(
    title,
    dataUrl,
    SCREEN_NAMES.LIST,
    SCREEN_NAMES.READER,
  );
  const list = useMemo(() => content.data?.data ?? [], [content.data]);
  const { columns, cardWidth, wide, gridWidth } = useGridLayout();
  const { visible, scrollToTop } = useScrollToTop();
  const [searchValue, setSearchValue] = useState("");

  /* -------------------- Search -------------------- */

  const searchIndex = useMemo(
    () =>
      list.map((item) => ({
        item,
        id: String(item.id ?? ""),
        text: [item.title, item.displayTitle].join(" ").toLowerCase(),
      })),
    [list],
  );

  const filteredData = useMemo(() => {
    const query = searchValue.trim().toLowerCase();
    if (!query) return list;
    const field = /^\d+$/.test(query) ? "id" : "text";
    return searchIndex
      .filter((entry) => entry[field].includes(query))
      .map((entry) => entry.item);
  }, [list, searchIndex, searchValue]);

  const handlePress = (item) => {
    navigate("/reader", { state: { item } });
  };

  /* -------------------- Views -------------------- */

  const ICON_SIZE = Math.min(cardWidth * 0.5, 60);
  const CardView = ({ item }) => {
    return (
      <Card
        onClick={() => handlePress(item)}
        style={{
          width: cardWidth,
          height: wide ? 160 : 130,
          margin: 0,
          padding: "12px 8px",
        }}
      >
        <div className="card-grid-content" style={{ padding: 0 }}>
          <div className="card-chip chip">{item.id}</div>

          <MdDescription
            size={ICON_SIZE}
            style={{ color: "var(--primary)" }}
          />

          <div
            className="card-title"
            style={{
              fontFamily: containsNonEnglish(item.displayTitle || item.title)
                ? "NPB"
                : "NotoSans",
              fontWeight: 600,
              fontSize: wide ? 16 : 14,
              padding: 0,
            }}
          >
            {item.displayTitle || item.title}
          </div>
        </div>
      </Card>
    );
  };

  const ListView = ({ item }) => (
    <IconList
      id={item.id}
      leftIcon={
        <MdDescription size={22} style={{ color: "var(--primary)" }} />
      }
      title={item.displayTitle || item.title}
      onPress={() => handlePress(item)}
    />
  );

  /* -------------------- AppBar icons -------------------- */

  const rightIcons = useMemo(() => {
    const icons = [];

    if (showDarkSwitch) {
      icons.push({
        icon: <MdContrast size={26} />,
        onPress: toggleDarkMode,
      });
    }

    icons.push({
      icon: viewType === "card" ? <FiList size={26} /> : <FiGrid size={26} />,
      onPress: toggleViewType,
    });

    return icons;
  }, [showDarkSwitch, toggleDarkMode, viewType, toggleViewType]);

  /* -------------------- Render -------------------- */

  return (
    <>
      <AppBar showBack title={title} rightIcons={rightIcons} />

      <div className="app-content">
        <SearchBar
          value={searchValue}
          onChangeText={setSearchValue}
          onClear={() => setSearchValue("")}
          placeholder={`Search ${title}`}
        />
        {dataUrl && <ContentStatus state={content} />}
      </div>

      <div
        className={viewType === "list" ? "list-container" : "card-container"}
        style={
          viewType === "list"
            ? {
                width: Math.min(gridWidth, 820),
                margin: "0 auto",
                padding: `0 ${GRID_GAP}px 24px`,
                boxSizing: "border-box",
              }
            : {
                display: "grid",
                gridTemplateColumns: `repeat(${columns}, ${cardWidth}px)`,
                gap: GRID_GAP,
                width: gridWidth,
                margin: "0 auto",
                padding: `0 ${GRID_GAP}px 24px`,
                boxSizing: "border-box",
              }
        }
      >
        {filteredData.map((item, index) =>
          viewType === "list" ? (
            <ListView key={index} item={item} />
          ) : (
            <CardView key={index} item={item} />
          ),
        )}
      </div>

      <ScrollToTopButton
        visible={visible}
        onPress={scrollToTop}
        align={viewType === "list" ? "right" : "center"}
      />

      {filteredData.length === 0 && searchValue && (
        <NoDataCard
          title={`No data found in ${title}`}
          icon={<MdSearchOff size={48} />}
          actionLabel="Clear"
          onActionPress={() => setSearchValue("")}
        />
      )}
    </>
  );
};

export default ListScreen;

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useLocation } from "react-router-dom";
import {
  MdTranslate,
  MdCheckCircle,
  MdOutlineLightMode,
  MdOutlineDarkMode,
  MdBook,
  MdOutlineBook,
  MdSubtitles,
  MdSearch,
  MdKeyboardArrowUp,
  MdKeyboardArrowDown,
  MdClose,
} from "react-icons/md";
import { useContext } from "react";

import AppBar from "../components/AppBar.jsx";
import BottomSheetModal from "../components/BottomSheetModal.jsx";
import IconList from "../components/IconList.jsx";
import NoDataCard from "../components/NoDataCard.jsx";
import ReaderParagraph from "../components/ReaderParagraph.jsx";
import ReaderSubheading from "../components/ReaderSubheading.jsx";
import ReaderAudioButton from "../components/ReaderAudioButton.jsx";
import SearchBar from "../components/SearchBar.jsx";

import { ThemeContext } from "../context/themeContext.jsx";
import { dataHelper, getItem, storeItem } from "../utils/dataUtils.jsx";
import { CACHED_DATA_KEYS, SCREEN_NAMES } from "../constants.jsx";
import {
  extractAudioUrl,
  getAvailableLanguages,
  getAvailableMeaningLanguages,
  getFontForLanguage,
  hasMeaningsInContent,
} from "../utils/readerUtils.jsx";
import { buildSearchIndex, searchIndex } from "../utils/readerSearch.js";
import { stopAudioTrack } from "../services/audioService.js";

const LANGUAGE_MAPPER = { kn: "Kannada", en: "English" };
const SEARCH_DEBOUNCE_MS = 150;

const ReaderScreen = () => {
  const {
    font,
    darkmode,
    darkSwitch: showDarkSwitch,
    toggleDarkMode,
  } = useContext(ThemeContext);

  const { state } = useLocation();
  const { item } = state || {};

  const [displayTitle, setDisplayTitle] = useState("");
  const [readerData, setReaderData] = useState(null);
  const [languages, setLanguages] = useState([]);
  const [currentLanguage, setCurrentLanguage] = useState("kn");
  const [showLanguageModal, setShowLanguageModal] = useState(false);

  const [showMeanings, setShowMeanings] = useState(false);
  const [meaningLanguage, setMeaningLanguage] = useState(null);
  const [meaningLanguages, setMeaningLanguages] = useState([]);
  const [showMeaningLanguageModal, setShowMeaningLanguageModal] =
    useState(false);

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [activeMatchIndex, setActiveMatchIndex] = useState(0);

  const contentRef = useRef(null);

  // Load saved meaning language on mount
  useEffect(() => {
    const savedLang = getItem(CACHED_DATA_KEYS.MEANING_LANGUAGE);
    if (savedLang) {
      setMeaningLanguage(savedLang);
    }
  }, []);

  // Cleanup audio track on unmount
  useEffect(() => {
    return () => {
      stopAudioTrack();
    };
  }, []);

  const handleSelectMeaningLanguage = (lang) => {
    setMeaningLanguage(lang);
    setShowMeaningLanguageModal(false);
    storeItem(CACHED_DATA_KEYS.MEANING_LANGUAGE, lang);
  };

  const hasMeanings = useMemo(() => {
    return hasMeaningsInContent(readerData);
  }, [readerData]);

  // Fetch reader data
  useEffect(() => {
    if (!item?.dataUrl) return;

    const fetchData = async () => {
      try {
        const fetchedData = await dataHelper(
          item.title,
          item.dataUrl,
          SCREEN_NAMES.READER_SCREEN,
        );
        if (fetchedData) {
          setReaderData(fetchedData);
          setDisplayTitle(
            fetchedData.title || item?.displayTitle || item?.title,
          );

          const defaultLang = fetchedData.defaultLanguage || "kn";
          const availableLangs = getAvailableLanguages(
            fetchedData.supportedLanguages,
          );
          const availableMeaningLangs =
            getAvailableMeaningLanguages(fetchedData);

          setLanguages(availableLangs);
          setCurrentLanguage(defaultLang);
          setMeaningLanguages(availableMeaningLangs);
        }
      } catch (error) {
        console.error("Error fetching reader data:", error);
      }
    };

    setDisplayTitle(item?.displayTitle || item?.title);
    fetchData();
  }, [item]);

  // 🔹 Search index for the currently displayed text
  const searchContentIndex = useMemo(
    () => buildSearchIndex(readerData?.content, currentLanguage),
    [readerData?.content, currentLanguage],
  );

  useEffect(() => {
    const timer = setTimeout(
      () => setDebouncedQuery(searchValue),
      SEARCH_DEBOUNCE_MS,
    );
    return () => clearTimeout(timer);
  }, [searchValue]);

  const matches = useMemo(
    () => searchIndex(searchContentIndex, debouncedQuery),
    [searchContentIndex, debouncedQuery],
  );

  useEffect(() => {
    setActiveMatchIndex(0);
  }, [debouncedQuery, searchContentIndex]);

  const safeActiveMatchIndex = matches.length
    ? Math.min(activeMatchIndex, matches.length - 1)
    : 0;
  const activeMatch = matches[safeActiveMatchIndex] || null;

  const scrollToMatch = useCallback((match) => {
    if (!match) return;
    const target = contentRef.current?.querySelector(
      `[data-block="${match.blockIndex}"][data-line="${match.lineIndex}"]`,
    );
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, []);

  // Jump to the active match when the query or active match changes
  useEffect(() => {
    if (!searchOpen || !debouncedQuery || !activeMatch) return;
    const timer = setTimeout(() => scrollToMatch(activeMatch), 60);
    return () => clearTimeout(timer);
  }, [searchOpen, debouncedQuery, activeMatch, scrollToMatch]);

  const highlightByBlock = useMemo(() => {
    const map = new Map();
    if (!debouncedQuery) return map;
    matches.forEach((match) => {
      let entry = map.get(match.blockIndex);
      if (!entry) {
        entry = { lines: [], activeLine: -1 };
        map.set(match.blockIndex, entry);
      }
      entry.lines.push(match.lineIndex);
    });
    if (activeMatch) {
      const entry = map.get(activeMatch.blockIndex);
      if (entry) entry.activeLine = activeMatch.lineIndex;
    }
    return map;
  }, [matches, activeMatch, debouncedQuery]);

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
    setSearchValue("");
    setDebouncedQuery("");
    setActiveMatchIndex(0);
  }, []);

  const jumpMatch = useCallback(
    (delta) => {
      if (!matches.length) return;
      setActiveMatchIndex((prev) => {
        const current = Math.min(prev, matches.length - 1);
        return (current + delta + matches.length) % matches.length;
      });
    },
    [matches.length],
  );

  // Dynamic Right Icons (max 4 icons)
  const rightIcons = useMemo(() => {
    const icons = [];
    const hasMeaningLangIcon = hasMeanings && meaningLanguages.length > 1;
    const hasTranslateIcon = languages && languages.length > 1;

    const hideThemeForThreeIcons =
      hasMeanings && hasMeaningLangIcon && hasTranslateIcon;

    if (showDarkSwitch && !hideThemeForThreeIcons) {
      icons.push({
        icon: darkmode ? (
          <MdOutlineLightMode size={26} />
        ) : (
          <MdOutlineDarkMode size={26} />
        ),
        onPress: toggleDarkMode,
      });
    }

    if (hasMeanings) {
      icons.push({
        icon: showMeanings ? <MdBook size={24} /> : <MdOutlineBook size={24} />,
        onPress: () => setShowMeanings((prev) => !prev),
      });

      if (hasMeaningLangIcon) {
        icons.push({
          icon: <MdSubtitles size={24} />,
          onPress: () => setShowMeaningLanguageModal(true),
        });
      }
    }

    if (hasTranslateIcon) {
      icons.push({
        icon: <MdTranslate size={24} />,
        onPress: () => setShowLanguageModal(true),
      });
    }

    icons.push({
      icon: <MdSearch size={24} />,
      onPress: () => setSearchOpen(true),
    });

    return icons.slice(0, 4);
  }, [
    showDarkSwitch,
    darkmode,
    toggleDarkMode,
    hasMeanings,
    showMeanings,
    meaningLanguages,
    languages,
  ]);

  const searchHeaderIcons = useMemo(
    () => [
      {
        icon: <MdKeyboardArrowUp size={26} />,
        onPress: () => jumpMatch(-1),
      },
      {
        icon: <MdKeyboardArrowDown size={26} />,
        onPress: () => jumpMatch(1),
      },
      { icon: <MdClose size={26} />, onPress: closeSearch },
    ],
    [jumpMatch, closeSearch],
  );

  const renderItem = (contentItem, index) => {
    const contentType = contentItem.type || "paragraph";
    const fontFamily = getFontForLanguage(
      readerData?.fonts,
      currentLanguage,
      contentType,
    );
    const highlight = highlightByBlock.get(index);

    if (contentType === "paragraph") {
      return (
        <ReaderParagraph
          key={index}
          item={contentItem}
          globalAudio={readerData?.audio}
          fontFamily={fontFamily}
          font={font}
          currentLanguage={currentLanguage}
          showMeanings={showMeanings}
          meaningLanguage={meaningLanguage}
          fonts={readerData?.fonts}
          highlight={highlight}
          blockIndex={index}
        />
      );
    }

    if (contentType === "subheading") {
      return (
        <ReaderSubheading
          key={index}
          item={contentItem}
          title={contentItem.title}
          fontFamily={fontFamily}
          font={font}
          highlight={highlight}
          blockIndex={index}
        />
      );
    }

    return null;
  };

  const topAudioUrl = useMemo(() => {
    const rootUrl =
      extractAudioUrl(readerData?.audio) ||
      extractAudioUrl(readerData?.audioUrl) ||
      extractAudioUrl(readerData?.audio_url) ||
      extractAudioUrl(item?.audioUrl) ||
      extractAudioUrl(item?.audio);

    if (rootUrl) return rootUrl;

    if (Array.isArray(readerData?.content)) {
      for (const contentItem of readerData.content) {
        const pUrl =
          extractAudioUrl(contentItem?.audio) ||
          extractAudioUrl(contentItem?.audioUrl);
        if (pUrl) return pUrl;
      }
    }
    return null;
  }, [readerData, item]);

  const matchCount = !debouncedQuery
    ? ""
    : matches.length
      ? `${safeActiveMatchIndex + 1}/${matches.length}`
      : "0";

  return (
    <>
      <AppBar
        title={displayTitle || item?.title}
        rightIcons={searchOpen ? searchHeaderIcons : rightIcons}
        onBackPress={searchOpen ? closeSearch : undefined}
        titleNode={
          searchOpen ? (
            <div className="reader-search-header">
              <SearchBar
                placeholder="Search in English"
                value={searchValue}
                onChangeText={setSearchValue}
                onClear={() => setSearchValue("")}
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    jumpMatch(1);
                  }
                }}
                style={{ flex: 1, margin: 0 }}
              />
              {matchCount ? (
                <span className="reader-search-count">{matchCount}</span>
              ) : null}
            </div>
          ) : undefined
        }
        slider={true}
        audioPlayer={
          <ReaderAudioButton
            audioUrl={topAudioUrl}
            isTopPlayer={true}
            title={item?.title}
            displayTitle={displayTitle}
          />
        }
      />

      <div className="app-content-slider">
        {searchOpen && debouncedQuery.trim() && matches.length === 0 && (
          <div className="reader-no-matches">No matches found</div>
        )}
        <div ref={contentRef} className="reader-content">
          {readerData?.content?.length ? (
            readerData.content.map(renderItem)
          ) : (
            <NoDataCard title="No content available" />
          )}
        </div>
      </div>

      {/* Language Modal */}
      <BottomSheetModal
        title="Choose Language"
        visible={showLanguageModal}
        closeModal={() => setShowLanguageModal(false)}
      >
        {languages?.map((language) => (
          <IconList
            key={language}
            title={LANGUAGE_MAPPER[language] || language.toUpperCase()}
            subtitle={`Switch to ${LANGUAGE_MAPPER[language] || language}`}
            leftIcon={<MdTranslate size={22} />}
            rightContent={
              currentLanguage === language ? (
                <MdCheckCircle size={22} color="var(--primary)" />
              ) : null
            }
            onPress={() => {
              setCurrentLanguage(language);
              setShowLanguageModal(false);
            }}
          />
        ))}
      </BottomSheetModal>

      {/* Meaning Language Modal */}
      <BottomSheetModal
        title="Choose Meaning Language"
        visible={showMeaningLanguageModal}
        closeModal={() => setShowMeaningLanguageModal(false)}
      >
        {meaningLanguages?.map((lang) => (
          <IconList
            key={lang}
            title={LANGUAGE_MAPPER[lang] || lang.toUpperCase()}
            subtitle={`Display meanings in ${LANGUAGE_MAPPER[lang] || lang}`}
            leftIcon={<MdSubtitles size={22} />}
            rightContent={
              (meaningLanguage || currentLanguage) === lang ? (
                <MdCheckCircle size={22} color="var(--primary)" />
              ) : null
            }
            onPress={() => handleSelectMeaningLanguage(lang)}
          />
        ))}
      </BottomSheetModal>
    </>
  );
};

export default ReaderScreen;

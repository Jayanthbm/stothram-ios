import { useNavigate } from "react-router-dom";
import "./AppBar.css";

import { FiArrowLeft } from "react-icons/fi";
import { useContext } from "react";
import { ThemeContext } from "../context/themeContext";
import MaterialSlider from "./MaterialSlider";
import { containsNonEnglish } from "../utils/commonUtils.jsx";
const ICON_SIZE = 24;

export default function AppBar({
  showBack = true,
  title = "Stothram",
  titleNode,
  rightIcons = [],
  onBackPress,
  slider = false,
  audioPlayer = null,
}) {
  const navigate = useNavigate();
  const { font, updateFont } = useContext(ThemeContext);

  const handleBackPress = () => {
    if (onBackPress) {
      onBackPress();
      return;
    }
    navigate(-1);
  };

  const safeRightIcons = Array.isArray(rightIcons) ? rightIcons : [];

  return (
    <>
      <div className="appbar-wrapper">
      {/* ===== TOP BAR ===== */}
      <div className="appbar">
        {/* LEFT */}
        <div className="appbar__side">
          {showBack ? (
            <button
              className="appbar__icon-btn"
              onClick={handleBackPress}
              aria-label="Go back"
            >
              <span className="appbar__icon">
                <FiArrowLeft size={ICON_SIZE} />
              </span>
            </button>
          ) : (
            <div className="appbar__icon-btn" />
          )}
        </div>

        {/* TITLE */}
        <div
          className={`appbar__title-container ${
            titleNode ? "appbar__title-container--node" : ""
          }`}
        >
          {titleNode || (
            <div
              className="appbar__title"
              title={title}
              style={{
                fontFamily: containsNonEnglish(title) ? "NPB" : "NotoSans",
              }}
            >
              {title}
            </div>
          )}
        </div>

        {/* RIGHT */}
        <div className="appbar__right">
          {safeRightIcons.map((item, index) => (
            <button
              key={index}
              className="appbar__icon-btn"
              onClick={item.onPress}
              aria-label="App bar action"
            >
              <span className="appbar__icon">{item.icon}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ===== SLIDER ROW ===== */}
      {slider && (
        <div className="appbar-slider">
          <MaterialSlider
            value={font}
            onValueChange={updateFont}
            min={15}
            max={30}
            step={1}
          />
        </div>
      )}

        {/* ===== AUDIO PLAYER ROW ===== */}
        {audioPlayer && (
          <div className="appbar-audio-player">{audioPlayer}</div>
        )}
      </div>
      <div
        className={`appbar-spacer ${slider ? "appbar-spacer--slider" : ""}`}
        aria-hidden="true"
      />
    </>
  );
}

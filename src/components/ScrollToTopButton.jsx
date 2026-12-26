import { MdArrowCircleUp } from "react-icons/md";
import "./ScrollToTopButton.css";

const ICON_SIZE = 36;

export default function ScrollToTopButton({
  visible = true,
  onPress,
  align = "center",
}) {
  return (
    <button
      type="button"
      className={`scroll-to-top scroll-to-top--${align} ${
        visible ? "scroll-to-top--visible" : ""
      }`}
      onClick={onPress}
      disabled={!visible}
      aria-label="Scroll to top"
      tabIndex={visible ? 0 : -1}
    >
      <MdArrowCircleUp size={ICON_SIZE} />
    </button>
  );
}

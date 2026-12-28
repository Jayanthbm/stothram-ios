import React, { memo } from "react";
import Card from "./Card.jsx";

const ReaderSubheading = memo(
  ({ item, title, fontFamily, font, highlight, blockIndex }) => {
    const displayTitle = title || item?.title || "";
    const isHighlighted = highlight?.lines?.includes(0);
    const isActiveHighlight = isHighlighted && highlight?.activeLine === 0;

    return (
      <Card
        style={{
          backgroundColor: isHighlighted
            ? isActiveHighlight
              ? "var(--warning-container)"
              : "var(--primary-container)"
            : "var(--surface-variant)",
          padding: "6px",
          margin: "8px 0",
        }}
        disableRipple
      >
        <div
          data-block={blockIndex}
          data-line={0}
          style={{
            textAlign: "center",
            fontSize: `${parseInt(font || 16) + 2}px`,
            fontWeight: 500,
            fontFamily: fontFamily || undefined,
          }}
        >
          {displayTitle
            .replace(/\u093a/g, "\u0951")
            .replace(/([\u0c80-\u0cff\u0951\u0952\u1cda]):/g, "$1\u0c83")}
        </div>
      </Card>
    );
  },
);

export default ReaderSubheading;

import NoDataCard from "./NoDataCard.jsx";
import "./ContentStatus.css";

export default function ContentStatus({ state }) {
  if (state.loading) {
    return (
      <div
        className="content-status content-status--loading"
        role="status"
        aria-label="Loading"
      >
        <span className="content-status__spinner" />
      </div>
    );
  }
  if (!state.data) {
    return (
      <NoDataCard
        title={
          state.offline
            ? "Offline. No saved content available."
            : "Unable to load content."
        }
        actionLabel="Retry"
        onActionPress={state.retry}
      />
    );
  }
  if (!state.offline && !state.stale) return null;
  return (
    <div className="content-status">
      {state.offline
        ? "Offline · Showing saved content"
        : "Could not refresh · Showing saved content"}
    </div>
  );
}

import { useContext, useEffect } from "react";
import "./App.css";
import Navigation from "./Navigation.jsx";
import { ThemeContext } from "./context/themeContext.jsx";
import { initCacheThresholds } from "./utils/dataUtils.jsx";
function App() {
  const { darkmode } = useContext(ThemeContext);

  useEffect(() => {
    initCacheThresholds();
  }, []);

  useEffect(() => {
    if (darkmode) {
      document.body.classList.add("dark-mode");
    } else {
      document.body.classList.remove("dark-mode");
    }
  }, [darkmode]);

  return (
    <div className={"app"}>
      <Navigation />
    </div>
  );
}

export default App;

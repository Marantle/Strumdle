import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import "./index.css";
import App from "./App.tsx";
import ArchiveRoute from "./ArchiveRoute.tsx";
import type { DailyChallenge, SongListEntry } from "./types.ts";
import { ChallengeContext } from "./context/ChallengeContext.tsx";
import dailyData from "./data/today.json";
import songListData from "./data/songList.json";
import archiveData from "./data/archive.json";

const todayChallenge = dailyData as DailyChallenge;
const songList = songListData as SongListEntry[];
const archive = archiveData as Record<string, DailyChallenge>;
const latestChallengeNumber = todayChallenge.challengeNumber;

// Today's puzzle is baked into the bundle, so a new day is a new build. A phone
// resumes the installed app without loading anything, so look for a new build
// every time the app comes back to the front. The worker uses skipWaiting and
// clientsClaim, so a new one takes over at once; reload then to run the new
// build. The very first install also fires controllerchange, skip that one.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js").then((registration) => {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") registration.update();
    });
  });
  let hadController = navigator.serviceWorker.controller !== null;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (hadController) location.reload();
    hadController = true;
  });
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <ChallengeContext.Provider value={{ challenge: todayChallenge, songList, latestChallengeNumber }}>
              <App key="today" />
            </ChallengeContext.Provider>
          }
        />
        <Route
          path="/:challengeNumber"
          element={<ArchiveRoute archive={archive} songList={songList} latestChallengeNumber={latestChallengeNumber} />}
        />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);

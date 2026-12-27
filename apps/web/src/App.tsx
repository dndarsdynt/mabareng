import { lazy, Suspense, useEffect, useState } from "react";
import { ChooseRoleScreen } from "./screens/ChooseRoleScreen";
import { LandingScreen } from "./screens/LandingScreen";
import { LaptopLobbyScreen } from "./screens/LaptopLobbyScreen";
import { MobileJoinScreen } from "./screens/MobileJoinScreen";
import { MobileLobbyScreen } from "./screens/MobileLobbyScreen";
import { MobileProfileScreen } from "./screens/MobileProfileScreen";

const CookingPreviewScreen = import.meta.env.DEV
  ? lazy(() =>
      import("./screens/CookingPreviewScreen").then((m) => ({
        default: m.CookingPreviewScreen,
      }))
    )
  : null;

const HarvestPreviewScreen = import.meta.env.DEV
  ? lazy(() =>
      import("./screens/HarvestPreviewScreen").then((m) => ({
        default: m.HarvestPreviewScreen,
      }))
    )
  : null;

const LaptopResultScreen = import.meta.env.DEV
  ? lazy(() =>
      import("./screens/LaptopResultScreen").then((m) => ({
        default: m.LaptopResultScreen,
      }))
    )
  : null;

function parseRoute(pathname: string) {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 0) return { page: "landing" as const };
  if (import.meta.env.DEV && parts[0] === "preview" && parts[1] === "dapur-santai") {
    return { page: "preview_cooking" as const };
  }
  if (import.meta.env.DEV && parts[0] === "preview" && parts[1] === "rebut-panen") {
    return { page: "preview_harvest" as const };
  }
  if (import.meta.env.DEV && parts[0] === "preview" && parts[1] === "result") {
    return { page: "preview_result" as const };
  }
  if (parts[0] === "start") return { page: "start" as const };
  if (parts[0] === "room" && parts[1]) return { page: "room" as const, code: parts[1].toUpperCase() };
  if (parts[0] === "join" && parts[1]) return { page: "profile" as const, code: parts[1].toUpperCase() };
  if (parts[0] === "join") return { page: "join" as const };
  if (parts[0] === "play" && parts[1]) return { page: "play" as const, code: parts[1].toUpperCase() };
  return { page: "landing" as const };
}

export function App() {
  const [pathname, setPathname] = useState(window.location.pathname);
  const [takenAvatars, setTakenAvatars] = useState<string[]>([]);
  const [flashNotice, setFlashNotice] = useState<string | null>(null);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigate = (to: string, notice?: string) => {
    setFlashNotice(notice ?? null);
    if (window.location.pathname !== to) {
      window.history.pushState({}, "", to);
    }
    setPathname(to);
  };

  const route = parseRoute(pathname);

  if (route.page === "landing") {
    return (
      <>
        {flashNotice && (
          <div style={{ maxWidth: 1240, width: "100%", margin: "12px auto 0", padding: "0 24px" }}>
            <div className="alert-notice" role="status">{flashNotice}</div>
          </div>
        )}
        <LandingScreen
          onStart={() => navigate("/start")}
          onGoHome={() => navigate("/")}
        />
      </>
    );
  }

  if (route.page === "preview_cooking") {
    return CookingPreviewScreen ? (
      <Suspense fallback={null}>
        <CookingPreviewScreen onExit={() => navigate("/")} />
      </Suspense>
    ) : null;
  }

  if (route.page === "preview_harvest") {
    return HarvestPreviewScreen ? (
      <Suspense fallback={null}>
        <HarvestPreviewScreen onExit={() => navigate("/")} />
      </Suspense>
    ) : null;
  }

  if (route.page === "preview_result") {
    return LaptopResultScreen ? (
      <Suspense fallback={null}>
        <LaptopResultScreen
          snapshot={{
            code: "HGGH",
            status: "results",
            hostPlayerId: "p1",
            screenConnected: true,
            selectedGameId: "dapur-santai",
            catalogIndex: 0,
            participantIds: ["p1", "p2", "p3"],
            countdownSeconds: null,
            pauseReason: null,
            reconnectDeadlineAt: null,
            controllerTestActive: false,
            players: [
              { id: "p1", nickname: "Dinda", avatarId: "avatar_1", role: "host", connected: true, joinedAt: 1 },
              { id: "p2", nickname: "Salsa", avatarId: "avatar_2", role: "player", connected: true, joinedAt: 2 },
              { id: "p3", nickname: "Raka", avatarId: "avatar_3", role: "player", connected: true, joinedAt: 3 },
            ],
            mutedMainAudio: false,
            sessionScores: { p1: 2065, p2: 2065, p3: 1420 },
            lastResult: {
              gameId: "dapur-santai",
              mode: "cooperative",
              score: 830,
              summaryText: "6 pesanan diantar (3 bintang)!",
              completedAt: Date.now(),
            },
          }}
        />
      </Suspense>
    ) : null;
  }

  if (route.page === "start") {
    return (
      <ChooseRoleScreen
        onGoHome={() => navigate("/")}
        onRoomCreated={(code) => navigate(`/room/${code}`)}
        onGoJoin={() => navigate("/join")}
      />
    );
  }

  if (route.page === "room") {
    return (
      <LaptopLobbyScreen
        code={route.code}
        onGoHome={(notice) => navigate("/", notice)}
      />
    );
  }

  if (route.page === "join") {
    return (
      <MobileJoinScreen
        initialNotice={flashNotice}
        onBack={() => navigate("/start")}
        onRoomVerified={(code, taken) => {
          setTakenAvatars(taken);
          navigate(`/join/${code}`);
        }}
      />
    );
  }

  if (route.page === "profile") {
    return (
      <MobileProfileScreen
        code={route.code}
        initialTakenAvatarIds={takenAvatars}
        onBack={() => navigate("/join")}
        onJoined={() => navigate(`/play/${route.code}`)}
      />
    );
  }

  return (
    <MobileLobbyScreen
      code={route.code}
      onExit={(notice) => navigate("/join", notice)}
    />
  );
}

// src/features/game/GameArea.jsx
import { useState, useEffect } from "react";
import { MAX_ATTEMPTS, ATTEMPT_DURATIONS } from "@constants/game";
import { useAudio } from "@hooks/useAudio";
import { SearchBar } from "./SearchBar";
import {
  getDailyIndex,
  normalizeTitle,
  calculatePoints,
} from "@utils/gameLogic";
import { searchSongs, getTopSongs } from "@services/musicApi";
import { submitScore, getDailyLeaderboard } from "@services/leaderboardApi";
import { saveGameState, loadGameState } from "@utils/storage";
import {
  Play,
  Square,
  Plus,
  Volume2,
  VolumeX,
  CheckCircle2,
  XCircle,
  Trophy,
  Loader2,
  Share2,
  Flag,
  Activity,
} from "lucide-react";

const formatTime = (timeInSeconds) => {
  if (isNaN(timeInSeconds)) return "0:00";
  const m = Math.floor(timeInSeconds / 60);
  const s = Math.floor(timeInSeconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
};

// NUEVO: Sistema de Rangos
const getRankTitle = (status, points) => {
  if (status !== "won") return "Sordo 🙉";
  if (points === 100) return "Oído Absoluto 👑";
  if (points >= 60) return "Melómano 🎧";
  if (points >= 20) return "Remador 🚣‍♂️";
  return "De milagro 🥵";
};

export const GameArea = () => {
  const [dailySong, setDailySong] = useState(null);
  const savedState = loadGameState();

  const [currentAttempt, setCurrentAttempt] = useState(
    savedState?.currentAttempt || 0,
  );
  const [guesses, setGuesses] = useState(savedState?.guesses || []);
  const [gameStatus, setGameStatus] = useState(
    savedState?.gameStatus || "playing",
  );
  const [finalPoints, setFinalPoints] = useState(savedState?.finalPoints || 0);

  const [username, setUsername] = useState("");
  const [isScoreSubmitted, setIsScoreSubmitted] = useState(
    savedState?.isScoreSubmitted || false,
  );
  const [leaderboard, setLeaderboard] = useState([]);
  const [pointsLostAnim, setPointsLostAnim] = useState(null);

  const [submitErrorMsg, setSubmitErrorMsg] = useState("");
  const [shareCopied, setShareCopied] = useState(false);
  const [userStreak, setUserStreak] = useState(savedState?.userStreak || 0);

  const currentAllowedTime = ATTEMPT_DURATIONS[currentAttempt] || 30;
  const isGameOver = gameStatus !== "playing";

  const { isPlaying, togglePlay, currentTime, volume, setVolume } = useAudio(
    dailySong?.audioUrl || null,
    currentAllowedTime,
    isGameOver,
  );

  const attemptsArray = Array.from({ length: MAX_ATTEMPTS });

  useEffect(() => {
    saveGameState({
      currentAttempt,
      guesses,
      gameStatus,
      finalPoints,
      isScoreSubmitted,
      userStreak,
    });
  }, [
    currentAttempt,
    guesses,
    gameStatus,
    finalPoints,
    isScoreSubmitted,
    userStreak,
  ]);

  useEffect(() => {
    const fetchDailySong = async () => {
      const top50 = await getTopSongs();
      if (top50.length > 0) {
        const dailyIndex = getDailyIndex(top50.length);
        const results = await searchSongs(
          `${top50[dailyIndex].title} ${top50[dailyIndex].artist}`,
        );
        if (results.length > 0) setDailySong(results[0]);
      }
    };
    fetchDailySong();
  }, []);

  useEffect(() => {
    if (!isGameOver) return;
    const loadLeaderboard = async () => {
      const data = await getDailyLeaderboard();
      setLeaderboard(data);
    };
    loadLeaderboard();
  }, [gameStatus, isScoreSubmitted]);

  const handleGuess = (songOrSkip) => {
    if (isGameOver) return;
    const newGuesses = [...guesses, songOrSkip];
    setGuesses(newGuesses);

    if (
      songOrSkip &&
      normalizeTitle(songOrSkip.title) === normalizeTitle(dailySong.title)
    ) {
      setGameStatus("won");
      setFinalPoints(calculatePoints("won", currentAttempt));
    } else {
      if (currentAttempt + 1 >= MAX_ATTEMPTS) {
        setGameStatus("lost");
        setFinalPoints(0);
      } else {
        if (songOrSkip === null) {
          const pointsLost =
            calculatePoints("won", currentAttempt) -
            calculatePoints("won", currentAttempt + 1);
          setPointsLostAnim({ id: Date.now(), amount: pointsLost });
          setTimeout(() => setPointsLostAnim(null), 800);
        }
        setCurrentAttempt((prev) => prev + 1);
      }
    }
  };

  const handleSurrender = () => {
    if (isGameOver) return;
    const remainingSkips = Array(MAX_ATTEMPTS - guesses.length).fill(null);
    setGuesses([...guesses, ...remainingSkips]);
    setGameStatus("lost");
    setFinalPoints(0);
  };

  const handleScoreSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim()) return;
    setSubmitErrorMsg("");

    const result = await submitScore(username.trim(), finalPoints, gameStatus);

    if (result.success) {
      setIsScoreSubmitted(true);
      if (gameStatus === "won") setUserStreak(result.streak);
    } else {
      if (result.error === "username_taken")
        setSubmitErrorMsg("❌ Ese apodo ya pertenece a otro dispositivo.");
      else if (result.error === "already_played")
        setSubmitErrorMsg("❌ Ya registraste un puntaje hoy.");
      else setSubmitErrorMsg("❌ Error de conexión. Reintentá.");
    }
  };

  // NUEVO: Mensaje de WhatsApp actualizado con Título
  const handleShare = () => {
    let emojiGrid = "";
    attemptsArray.forEach((_, idx) => {
      const g = guesses[idx];
      if (g === undefined) emojiGrid += "⬛";
      else if (g === null) emojiGrid += "🟦";
      else if (normalizeTitle(g.title) === normalizeTitle(dailySong.title))
        emojiGrid += "🟩";
      else emojiGrid += "🟥";
    });

    const rank = getRankTitle(gameStatus, finalPoints);
    const shareText = `En Una Nota 🎵\nRango: ${rank}\nPuntaje: ${finalPoints} pts\nRacha: ${userStreak} 🔥\n\n${emojiGrid}\nhttps://en-una-nota.vercel.app`;

    navigator.clipboard.writeText(shareText);
    setShareCopied(true);
    setTimeout(() => setShareCopied(false), 2000);
  };

  if (!dailySong) {
    return (
      <div className="min-h-[100dvh] bg-gray-950 flex flex-col items-center justify-center text-white">
        <Loader2 className="h-12 w-12 text-green-500 animate-spin mb-4" />
        <p className="text-gray-400 font-medium tracking-widest uppercase animate-pulse">
          Cargando temazo...
        </p>
      </div>
    );
  }

  const displayLimit = isGameOver ? 30 : currentAllowedTime;
  const currentRank = getRankTitle(gameStatus, finalPoints);

  return (
    <div className="min-h-[100dvh] w-full bg-gray-950 flex flex-col justify-center items-center py-6 px-4 md:py-10 text-gray-100 overflow-x-hidden">
      <div className="w-full max-w-md sm:max-w-lg xl:max-w-xl flex flex-col gap-6 sm:gap-8 lg:bg-gray-900/30 lg:px-8 lg:py-10 lg:border lg:border-gray-800/50 lg:rounded-[2.5rem] lg:shadow-2xl">
        {/* HEADER */}
        <header className="text-center animate-fade-in shrink-0">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-600 mb-2 drop-shadow-lg transition-transform hover:scale-105 duration-300">
            En Una Nota 🎵
          </h1>
          <p className="text-gray-400 text-sm md:text-base">
            Adiviná el temazo argentino del día
          </p>
        </header>

        {/* ZONA CENTRAL */}
        <div className="flex-1 flex flex-col justify-center w-full mb-6">
          {isGameOver ? (
            /* PANTALLA FIN DE JUEGO */
            <div className="bg-gray-800/80 border border-gray-700/50 rounded-2xl p-5 shadow-2xl animate-fade-in w-full backdrop-blur-sm">
              <div className="text-center mb-5">
                {gameStatus === "won" ? (
                  <>
                    <h2 className="text-3xl font-black text-green-400 mb-1 animate-bounce flex justify-center items-center gap-2">
                      <Trophy className="h-8 w-8" /> ¡La rompiste!
                    </h2>
                    <p className="text-gray-300">
                      Rango:{" "}
                      <span className="font-bold text-yellow-400">
                        {currentRank}
                      </span>
                    </p>
                    <p className="text-gray-300 mt-1">
                      Sumaste{" "}
                      <span className="font-bold text-white bg-green-600/30 px-2 py-1 rounded">
                        {finalPoints} pts
                      </span>
                    </p>
                  </>
                ) : (
                  <>
                    <h2 className="text-2xl font-bold text-red-500 mb-1 flex justify-center items-center gap-2">
                      <XCircle className="h-7 w-7" /> Terminó el juego
                    </h2>
                    <p className="text-gray-300">
                      Rango:{" "}
                      <span className="font-bold text-gray-500">
                        {currentRank}
                      </span>
                    </p>
                  </>
                )}
                <p className="text-gray-400 mt-3 border-t border-gray-700/50 pt-3">
                  Era{" "}
                  <strong className="text-white">
                    {dailySong.title} - {dailySong.artist}
                  </strong>
                </p>

                {/* BOTÓN COMPARTIR */}
                <button
                  onClick={handleShare}
                  className="mt-4 bg-blue-600 hover:bg-blue-500 text-white font-bold py-2.5 px-6 rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2 mx-auto text-sm shadow-lg shadow-blue-600/20"
                >
                  <Share2 className="h-4 w-4" />
                  {shareCopied
                    ? "¡Copiado al portapapeles!"
                    : "Compartir con los pibes"}
                </button>
              </div>

              {!isScoreSubmitted ? (
                <form
                  onSubmit={handleScoreSubmit}
                  className="flex flex-col sm:flex-row gap-2 mb-4 animate-fade-in"
                >
                  <input
                    type="text"
                    placeholder="Tu Apodo"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    maxLength={12}
                    className="flex-1 bg-gray-900 border border-gray-600 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-green-500 text-sm"
                  />
                  <button
                    type="submit"
                    className="bg-green-600 hover:bg-green-500 text-white font-bold py-2.5 px-5 rounded-lg transition-all active:scale-95 text-sm shadow-md"
                  >
                    Subir Score
                  </button>
                </form>
              ) : (
                <div className="bg-green-900/30 border border-green-800 rounded-lg p-3 text-center mb-4 text-green-400 font-bold text-sm flex items-center justify-center gap-2 animate-fade-in">
                  <CheckCircle2 className="h-4 w-4" /> Puntaje guardado con
                  éxito
                </div>
              )}

              {submitErrorMsg && (
                <p className="text-xs text-red-400 text-center font-semibold mb-4 animate-pulse">
                  {submitErrorMsg}
                </p>
              )}

              {/* LEADERBOARD */}
              <div className="bg-gray-900 rounded-xl p-3 border border-gray-800 max-h-48 overflow-y-auto custom-scrollbar">
                <h3 className="text-center font-bold text-gray-400 mb-3 tracking-widest text-[10px] uppercase sticky top-0 bg-gray-900 py-1 z-10">
                  🏆 Ranking de Hoy
                </h3>
                <ul className="space-y-1.5">
                  {leaderboard.map((player, idx) => (
                    <li
                      key={idx}
                      className="flex justify-between items-center bg-gray-800 px-3 py-2 rounded-lg border border-gray-700/30 text-sm"
                    >
                      <span className="font-medium text-gray-200 flex items-center gap-2">
                        <span
                          className={`font-black w-5 text-center ${idx === 0 ? "text-yellow-400" : idx === 1 ? "text-gray-300" : idx === 2 ? "text-amber-600" : "text-gray-500"}`}
                        >
                          #{idx + 1}
                        </span>
                        {player.username}
                        {player.streak > 0 && (
                          <span className="text-xs bg-orange-500/10 text-orange-400 px-1.5 py-0.5 rounded-full font-bold flex items-center gap-0.5">
                            {player.streak}🔥
                          </span>
                        )}
                      </span>
                      <span className="font-bold text-green-400">
                        {player.points} pts
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            /* CAJITAS DE INTENTOS */
            <div className="flex flex-col gap-2 w-full">
              {attemptsArray.map((_, index) => {
                const guess = guesses[index];
                const isWinningGuess =
                  guess &&
                  normalizeTitle(guess.title) ===
                    normalizeTitle(dailySong.title);
                let boxClasses =
                  "w-full border rounded-xl p-3 text-left transition-all duration-500 flex items-center min-h-[52px]";

                if (index === currentAttempt)
                  boxClasses +=
                    " border-green-500/50 bg-gray-800 shadow-lg ring-1 ring-green-500/30 scale-[1.02] z-10";
                else if (isWinningGuess)
                  boxClasses +=
                    " border-green-500 bg-green-900/30 text-green-400";
                else if (guess !== undefined)
                  boxClasses +=
                    " border-gray-700/60 bg-gray-800/40 text-gray-400 opacity-75";
                else
                  boxClasses +=
                    " border-gray-800 bg-transparent text-gray-600 border-dashed";

                return (
                  <div key={index} className={boxClasses}>
                    <span className="truncate w-full text-sm font-medium flex items-center gap-2">
                      {guess === null ? (
                        <>
                          <Plus className="h-4 w-4 text-gray-500 shrink-0" />{" "}
                          <span className="text-gray-500">+1s agregado</span>
                        </>
                      ) : guess ? (
                        <>
                          {isWinningGuess ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0" />
                          ) : (
                            <XCircle className="h-4 w-4 shrink-0" />
                          )}{" "}
                          <span className="truncate">
                            {guess.title} - {guess.artist}
                          </span>
                        </>
                      ) : (
                        `Intento ${index + 1}`
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* REPRODUCTOR MASTER */}
        <div className="w-full space-y-5 pt-4 border-t border-gray-800/50 shrink-0">
          <div className="flex items-center justify-between px-2 text-gray-400 text-xs sm:text-sm font-mono mb-2">
            {/* Volumen */}
            <div className="flex items-center gap-2 w-24 group">
              {volume === 0 ? (
                <VolumeX className="h-4 w-4 shrink-0" />
              ) : (
                <Volume2 className="h-4 w-4 shrink-0" />
              )}
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={volume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-green-500"
              />
            </div>

            {/* RELOJ Y BARRITAS */}
            <div className="flex items-center gap-3">
              {/* Barritas animadas */}
              {isPlaying && (
                <div className="flex items-center gap-0.5 h-4 mb-0.5">
                  <div className="w-1 bg-green-500 rounded-full animate-sound-wave"></div>
                  <div className="w-1 bg-green-500 rounded-full animate-sound-wave delay-150"></div>
                  <div className="w-1 bg-green-500 rounded-full animate-sound-wave delay-300"></div>
                  <div className="w-1 bg-green-500 rounded-full animate-sound-wave delay-75"></div>
                </div>
              )}

              <div className="tracking-widest bg-gray-900 px-3 py-1.5 rounded-lg border border-gray-800 shadow-inner font-medium">
                <span className="text-gray-100">{formatTime(currentTime)}</span>{" "}
                / {formatTime(displayLimit)}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center gap-6 relative z-10">
            {pointsLostAnim && (
              <div
                key={pointsLostAnim.id}
                className="absolute -top-6 right-[20%] text-red-500 font-black text-xl drop-shadow-md animate-float-up pointer-events-none z-50"
              >
                -{pointsLostAnim.amount} pts
              </div>
            )}

            {!isGameOver && (
              <button
                onClick={handleSurrender}
                title="Rendirse"
                className="flex items-center justify-center w-14 h-14 rounded-full bg-gray-900 border border-gray-800 hover:border-red-500/50 hover:text-red-400 text-gray-500 transition-all active:scale-95 shadow-lg shrink-0"
              >
                <Flag className="h-5 w-5" />
              </button>
            )}

            <button
              onClick={togglePlay}
              className={`w-20 h-20 flex items-center justify-center rounded-full transition-all duration-300 active:scale-95 shadow-2xl shrink-0
                ${isPlaying ? "bg-gray-800 border border-green-500/50 text-green-500 shadow-green-500/10" : "bg-green-500 hover:bg-green-400 text-gray-950 shadow-green-500/20"}`}
            >
              {isPlaying ? (
                <Square className="h-8 w-8 fill-current" />
              ) : (
                <Play className="h-10 w-10 fill-current ml-2" />
              )}
            </button>

            {!isGameOver && currentAttempt < MAX_ATTEMPTS - 1 && (
              <button
                onClick={() => handleGuess(null)}
                title="Pedir más tiempo"
                className="group flex flex-col items-center justify-center w-14 h-14 rounded-full bg-gray-900 border border-gray-700 hover:bg-gray-700 hover:border-gray-500 transition-all active:scale-95 shadow-lg shrink-0"
              >
                <div className="flex items-center text-gray-400 group-hover:text-green-400 transition-colors">
                  <Plus className="h-4 w-4 mr-0.5" />
                  <span className="text-lg font-black">1s</span>
                </div>
              </button>
            )}
          </div>

          {!isGameOver && (
            <div className="animate-fade-in w-full pb-2">
              <SearchBar onGuess={handleGuess} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

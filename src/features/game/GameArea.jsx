// src/features/game/GameArea.jsx
import { useState, useEffect } from 'react';
import { MAX_ATTEMPTS, ATTEMPT_DURATIONS } from '@constants/game';
import { useAudio } from '@hooks/useAudio';
import { SearchBar } from './SearchBar';
import { getDailyIndex, normalizeTitle, calculatePoints } from '@utils/gameLogic';
import { searchSongs, getTopSongs } from '@services/musicApi';
import { submitScore, getDailyLeaderboard } from '@services/leaderboardApi';
import { saveGameState, loadGameState } from '@utils/storage';

export const GameArea = () => {
  const [dailySong, setDailySong] = useState(null); 
  const savedState = loadGameState();
  
  const [currentAttempt, setCurrentAttempt] = useState(savedState?.currentAttempt || 0); 
  const [guesses, setGuesses] = useState(savedState?.guesses || []); 
  const [gameStatus, setGameStatus] = useState(savedState?.gameStatus || 'playing'); 
  const [finalPoints, setFinalPoints] = useState(savedState?.finalPoints || 0);
  
  const [username, setUsername] = useState('');
  const [isScoreSubmitted, setIsScoreSubmitted] = useState(savedState?.isScoreSubmitted || false);
  const [leaderboard, setLeaderboard] = useState([]);

  const currentAllowedTime = ATTEMPT_DURATIONS[currentAttempt];
  const { isPlaying, togglePlay } = useAudio(dailySong?.audioUrl || null, currentAllowedTime);
  const attemptsArray = Array.from({ length: MAX_ATTEMPTS });

  useEffect(() => {
    saveGameState({ currentAttempt, guesses, gameStatus, finalPoints, isScoreSubmitted });
  }, [currentAttempt, guesses, gameStatus, finalPoints, isScoreSubmitted]);

  useEffect(() => {
    const fetchDailySong = async () => {
      const top50 = await getTopSongs();
      if (top50.length > 0) {
        const dailyIndex = getDailyIndex(top50.length);
        const results = await searchSongs(`${top50[dailyIndex].title} ${top50[dailyIndex].artist}`);
        if (results.length > 0) setDailySong(results[0]); 
      }
    };
    fetchDailySong();
  }, []);

  useEffect(() => {
    if (gameStatus !== 'playing') {
      const loadLeaderboard = async () => {
        const data = await getDailyLeaderboard();
        setLeaderboard(data);
      };
      loadLeaderboard();
    }
  }, [gameStatus, isScoreSubmitted]);

  const handleGuess = (songOrSkip) => {
    if (gameStatus !== 'playing') return;
    const newGuesses = [...guesses, songOrSkip];
    setGuesses(newGuesses);

    if (songOrSkip && normalizeTitle(songOrSkip.title) === normalizeTitle(dailySong.title)) {
      setGameStatus('won');
      setFinalPoints(calculatePoints('won', currentAttempt));
    } else {
      if (currentAttempt + 1 >= MAX_ATTEMPTS) {
        setGameStatus('lost');
        setFinalPoints(0);
      } else {
        setCurrentAttempt(prev => prev + 1);
      }
    }
  };

  const handleScoreSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim()) return;
    const success = await submitScore(username, finalPoints);
    if (success) setIsScoreSubmitted(true);
  };

  const handleResetGame = () => {
    setCurrentAttempt(0); setGuesses([]); setGameStatus('playing');
    setIsScoreSubmitted(false); setFinalPoints(0);
    localStorage.removeItem('enUnaNota_gameState'); 
  };

  // Pantalla de carga pulida
  if (!dailySong) {
    return (
      <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center text-white">
        <span className="text-5xl mb-4 animate-bounce">🎵</span>
        <p className="text-gray-400 font-medium tracking-widest uppercase animate-pulse">Cargando temazo...</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-xl mx-auto pt-8 pb-20 px-4 flex flex-col min-h-[90vh] text-gray-100">
      
      {/* HEADER */}
      <header className="mb-8 text-center">
        <h1 className="text-4xl md:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-600 mb-2 drop-shadow-lg">
          En Una Nota 🎵
        </h1>
        <p className="text-gray-400 text-sm md:text-base">Adiviná el temazo argentino del día</p>
      </header>

      {/* PANTALLA FIN DE JUEGO & LEADERBOARD */}
      {gameStatus !== 'playing' && (
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-6 mb-8 shadow-2xl animate-fade-in">
          <div className="text-center mb-6">
            {gameStatus === 'won' ? (
              <>
                <h2 className="text-2xl md:text-3xl font-bold text-green-400 mb-2">¡La rompiste!</h2>
                <p className="text-gray-300">Sumaste <span className="font-bold text-white">{finalPoints} puntos</span>. Era <strong>{dailySong.title}</strong></p>
              </>
            ) : (
              <>
                <h2 className="text-2xl md:text-3xl font-bold text-red-500 mb-2">¡Casi! Perdiste.</h2>
                <p className="text-gray-300">El temazo de hoy era <strong>{dailySong.title}</strong></p>
              </>
            )}
          </div>

          {!isScoreSubmitted ? (
            <form onSubmit={handleScoreSubmit} className="flex flex-col sm:flex-row gap-3 mb-6">
              <input 
                type="text" 
                placeholder="Tu Apodo para el ranking" 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="flex-1 bg-gray-900 border border-gray-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-green-500 transition-colors"
              />
              <button type="submit" className="bg-green-600 hover:bg-green-500 text-white font-bold py-3 px-6 rounded-lg transition-colors active:scale-95 shadow-md">
                Guardar
              </button>
            </form>
          ) : (
            <div className="bg-green-900/30 border border-green-800 rounded-lg p-3 text-center mb-6 text-green-400 font-medium">
              ¡Puntaje registrado en la tabla!
            </div>
          )}

          <div className="bg-gray-900 rounded-xl p-4 border border-gray-800">
            <h3 className="text-center font-bold text-gray-400 mb-4 tracking-widest text-xs uppercase">🏆 Top 10 de Hoy</h3>
            <ul className="space-y-2">
              {leaderboard.length === 0 ? (
                <li className="text-center text-gray-500 text-sm">Nadie jugó hoy todavía. ¡Sé el primero!</li>
              ) : (
                leaderboard.map((player, idx) => (
                  <li key={idx} className="flex justify-between items-center bg-gray-800/80 p-3 rounded-lg border border-gray-700/50">
                    <span className="font-medium text-gray-200 flex items-center gap-2">
                      <span className={`text-sm w-5 text-center ${idx === 0 ? 'text-yellow-400' : idx === 1 ? 'text-gray-300' : idx === 2 ? 'text-amber-600' : 'text-gray-500'}`}>
                        #{idx + 1}
                      </span> 
                      {player.username}
                    </span>
                    <span className="font-bold text-green-400">{player.points} pts</span>
                  </li>
                ))
              )}
            </ul>
          </div>
        </div>
      )}

      {/* CAJITAS DE INTENTOS */}
      <div className="flex flex-col gap-2 mb-8">
        {attemptsArray.map((_, index) => {
          const guess = guesses[index];
          const isWinningGuess = guess && normalizeTitle(guess.title) === normalizeTitle(dailySong.title);
          
          let boxClasses = "w-full border rounded-lg p-3 sm:p-4 text-left transition-all duration-300 flex items-center min-h-[56px] md:min-h-[64px]";
          
          if (index === currentAttempt && gameStatus === 'playing') {
            boxClasses += " border-gray-400 bg-gray-800 shadow-inner ring-1 ring-gray-400"; // Intento actual
          } else if (isWinningGuess) {
            boxClasses += " border-green-500 bg-green-900/20"; // Ganador
          } else if (guess !== undefined) {
            boxClasses += " border-gray-700 bg-gray-800/50 text-gray-400"; // Ya jugado
          } else {
            boxClasses += " border-gray-800 bg-transparent text-gray-600 border-dashed"; // Futuros
          }

          return (
            <div key={index} className={boxClasses}>
              <span className="truncate w-full text-sm sm:text-base font-medium">
                {guess === null ? "⏭️ Salteado" : 
                 guess ? `${isWinningGuess ? '✅' : '❌'} ${guess.title} - ${guess.artist}` : 
                 `Intento ${index + 1} (${ATTEMPT_DURATIONS[index]}s)`}
              </span>
            </div>
          );
        })}
      </div>

      {/* CONTROLES DE JUEGO */}
      <div className="mt-auto space-y-4">
        
        {/* REPRODUCTOR */}
        <button 
          onClick={togglePlay} 
          className={`w-full py-4 md:py-5 text-xl font-bold rounded-xl transition-all active:scale-95 shadow-lg flex justify-center items-center gap-3
            ${isPlaying 
              ? 'bg-red-500 hover:bg-red-600 text-white shadow-red-500/20' 
              : 'bg-green-600 hover:bg-green-500 text-white shadow-green-600/20'}`}
        >
          {isPlaying ? '⏹️ PAUSAR AUDIO' : '▶️ REPRODUCIR'}
        </button>

        {/* BUSCADOR */}
        {gameStatus === 'playing' ? (
          <div className="flex flex-col gap-3 pt-4">
            {/* El SearchBar todavía necesita sus propias clases de Tailwind */}
            <SearchBar onGuess={handleGuess} />
            
            <button 
              onClick={() => handleGuess(null)} 
              className="w-full text-gray-400 font-medium py-3 hover:text-white transition-colors text-sm uppercase tracking-wide"
            >
              No la sé, saltear intento
            </button>
          </div>
        ) : (
          <button 
            onClick={handleResetGame} 
            className="w-full bg-gray-800 border border-gray-700 hover:bg-gray-700 text-gray-300 font-medium py-4 rounded-xl transition-colors mt-6 flex items-center justify-center gap-2"
          >
            🔄 Reset (Modo Prueba)
          </button>
        )}
      </div>
    </div>
  );
};
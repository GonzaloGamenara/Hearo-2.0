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
  
  // 1. INICIALIZAMOS LOS ESTADOS LEYENDO EL STORAGE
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

  // 2. EFECTO PARA GUARDAR LA PARTIDA CADA VEZ QUE ALGO CAMBIA
  useEffect(() => {
    saveGameState({
      currentAttempt,
      guesses,
      gameStatus,
      finalPoints,
      isScoreSubmitted
    });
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
    setGuesses(newGuesses); // Esto ahora dispara el useEffect que guarda en localStorage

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
    if (success) {
      setIsScoreSubmitted(true);
    }
  };

  // Botón de debug. En un juego real esto se saca, pero nos sirve para probar.
  const handleResetGame = () => {
    setCurrentAttempt(0);
    setGuesses([]);
    setGameStatus('playing');
    setIsScoreSubmitted(false);
    setFinalPoints(0);
    localStorage.removeItem('enUnaNota_gameState'); // Limpiamos la memoria
  };

  if (!dailySong) return <div style={{ textAlign: 'center', marginTop: '50px' }}>Cargando temazo...</div>;

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto', textAlign: 'center', paddingBottom: '50px' }}>
      <h1>En Una Nota 🎵</h1>
      
      {gameStatus !== 'playing' && (
        <div style={{ background: '#f9f9f9', padding: '20px', borderRadius: '10px', margin: '20px 0', border: '1px solid #ddd' }}>
          {gameStatus === 'won' ? (
            <h2 style={{ color: 'green' }}>¡Ganaste! Sumás {finalPoints} puntos. Era {dailySong.title}</h2>
          ) : (
            <h2 style={{ color: 'red' }}>Perdiste. Era {dailySong.title}</h2>
          )}

          {!isScoreSubmitted ? (
            <form onSubmit={handleScoreSubmit} style={{ margin: '20px 0' }}>
              <input 
                type="text" 
                placeholder="Tu Nombre/Apodo" 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                style={{ padding: '10px', marginRight: '10px' }}
              />
              <button type="submit" style={{ padding: '10px 20px', cursor: 'pointer' }}>Guardar Puntaje</button>
            </form>
          ) : (
            <p style={{ color: 'blue', fontWeight: 'bold' }}>¡Puntaje registrado!</p>
          )}

          <h3>🏆 Tabla del Día</h3>
          <ul style={{ listStyle: 'none', padding: 0, maxWidth: '300px', margin: '0 auto' }}>
            {leaderboard.map((player, idx) => (
              <li key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #eee' }}>
                <span>{idx + 1}. {player.username}</span>
                <strong>{player.points} pts</strong>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', margin: '20px 0' }}>
        {attemptsArray.map((_, index) => {
          const guess = guesses[index];
          const isWinningGuess = guess && normalizeTitle(guess.title) === normalizeTitle(dailySong.title);
          return (
            <div key={index} style={{ border: `1px solid ${isWinningGuess ? '#4CAF50' : '#ccc'}`, padding: '10px', backgroundColor: index === currentAttempt ? '#f0f0f0' : 'transparent', textAlign: 'left' }}>
              {guess === null ? "⏭️ Salteado" : guess ? `${isWinningGuess ? '✅' : '❌'} ${guess.title} - ${guess.artist}` : `Intento ${index + 1} (${ATTEMPT_DURATIONS[index]}s)`}
            </div>
          );
        })}
      </div>

      <div style={{ margin: '30px 0' }}>
        <button onClick={togglePlay} style={{ padding: '15px 30px', fontSize: '1.2rem', cursor: 'pointer', backgroundColor: isPlaying ? '#ff4444' : '#4CAF50', color: 'white', border: 'none', borderRadius: '8px' }}>
          {isPlaying ? '⏹️ PAUSA' : '▶️ PLAY'}
        </button>
      </div>

      {gameStatus === 'playing' ? (
        <>
          <SearchBar onGuess={handleGuess} />
          <div style={{ marginTop: '20px' }}>
            <button onClick={() => handleGuess(null)} style={{ padding: '10px 20px', cursor: 'pointer' }}>No sé, saltear intento</button>
          </div>
        </>
      ) : (
        <div style={{ marginTop: '30px' }}>
          <button onClick={handleResetGame} style={{ padding: '10px 20px', cursor: 'pointer', backgroundColor: '#333', color: 'white', border: 'none', borderRadius: '5px' }}>
            🔄 Volver a jugar (Modo Prueba)
          </button>
        </div>
      )}
    </div>
  );
};
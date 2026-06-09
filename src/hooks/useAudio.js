// src/hooks/useAudio.js
import { useState, useEffect, useRef } from 'react';

export const useAudio = (audioUrl, maxDuration, isGameOver = false) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0); // Nuevo: Tiempo real
  const [volume, setVolume] = useState(0.5); // Nuevo: Volumen inicial al 50%
  const audioRef = useRef(null);

  // 1. Cargar el audio
  useEffect(() => {
    if (audioUrl) {
      audioRef.current = new Audio(audioUrl);
      audioRef.current.volume = volume;
    }
    
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [audioUrl]);

  // 2. Escuchar cambios de volumen y aplicarlos
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  // 3. Controlar tiempos y cortes
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime); // Actualizamos el estado para la UI
      
      // Si el juego terminó, el límite son 30s. Si no, es el tiempo actual permitido.
      const currentLimit = isGameOver ? 30 : maxDuration;
      
      if (audio.currentTime >= currentLimit) {
        audio.pause();
        audio.currentTime = 0;
        setIsPlaying(false);
      }
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [maxDuration, audioUrl, isGameOver]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
    } else {
      audio.currentTime = 0;
      audio.play().catch(error => console.error("Error reproduciendo:", error));
    }
    setIsPlaying(!isPlaying);
  };

  return { isPlaying, togglePlay, currentTime, volume, setVolume };
};
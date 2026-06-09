// src/hooks/useAudio.js
import { useState, useEffect, useRef } from 'react';

export const useAudio = (audioUrl, maxDuration) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef(null);

  // Efecto 1: Cargar el audio cuando recibimos la URL
  useEffect(() => {
    if (audioUrl) {
      audioRef.current = new Audio(audioUrl);
    }
    
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [audioUrl]);

  // Efecto 2: Controlar los tiempos. 
  // ACA ESTABA EL ERROR: Faltaba audioUrl en el array de dependencias final.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => {
      if (audio.currentTime >= maxDuration) {
        audio.pause();
        audio.currentTime = 0;
        setIsPlaying(false);
      }
    };

    const handleEnded = () => {
      setIsPlaying(false);
      audio.currentTime = 0;
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [maxDuration, audioUrl]); // <- ¡La clave está acá! 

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

  return { isPlaying, togglePlay };
};
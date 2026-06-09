// src/utils/gameLogic.js

// Seteamos la "Fecha Cero" del juego
const LAUNCH_DATE = new Date(2026, 5, 8); // 8 de Junio de 2026 (Meses en JS arrancan en 0)

// Esta función ahora recibe la cantidad de canciones disponibles
export const getDailyIndex = (arrayLength) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const launch = new Date(LAUNCH_DATE);
  launch.setHours(0, 0, 0, 0);

  const diffTime = Math.abs(today - launch);
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  // Con el módulo (%), si pasamos el día 50, vuelve al índice 0
  return diffDays % arrayLength;
};

export const normalizeTitle = (title) => {
  if (!title) return '';
  
  return title
    .toLowerCase() // 1. Todo a minúsculas
    .split('-')[0] // 2. Corta en el primer guion (ej: "Titulo - Remastered" -> "titulo ")
    .replace(/\(.*?\)/g, '') // 3. Elimina todo lo que esté entre paréntesis
    .replace(/\[.*?\]/g, '') // 4. Elimina todo lo que esté entre corchetes
    .trim(); // 5. Borra los espacios en blanco sobrantes al principio o al final
};

export const calculatePoints = (status, attempt) => {
  if (status !== 'won') return 0;

  // Sistema de puntos decreciente según el intento (0 a 5)
  const pointsTable = {
    0: 100, // Intento 1 (1s)
    1: 80,  // Intento 2 (2s)
    2: 60,  // Intento 3 (4s)
    3: 40,  // Intento 4 (7s)
    4: 20,  // Intento 5 (11s)
    5: 10   // Intento 6 (16s)
  };

  return pointsTable[attempt] || 0;
};